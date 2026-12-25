import {portionMesh} from '../commerce/portions.js?v=ep67'
// ComfyUI mesh output. One GPU pipeline and vertex buffer per unique shape.
import {wgProduct,glProduct} from './product-surface.js?v=street60'
import {streetMaps,uploadGPU,uploadGL} from './street-maps.js?v=street60'
const {sin,cos,max,min,PI}=Math
const objects=new Map(),geometries=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
let pipeline,frameId=0,canvasGL,gl,program,uniform,auto=true
export const models=['rice','mandu','soup']
export const modelTag=(name,label='')=>'<canvas class="model" data-model="'+name+'" width="240" height="240" aria-label="'+label+'"></canvas>'
const clamp=(k,a,b)=>min(b,max(a,k))
const kinds=[...models,'tour','parcel','studio']
let glMaps
const code=`
${wgProduct}
struct View { r:vec4f, u:vec4f, f:vec4f }
@group(0) @binding(0) var<uniform> view:View;
struct Output { @builtin(position) pos:vec4f,@location(0) n:vec4f,@location(1) c:vec4f,@location(2) p:vec3f }
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec4f,@location(2) c:vec4f)->Output{
 let mat=mat3x3f(view.r.xyz,view.u.xyz,view.f.xyz);
 let v=p*mat;
 let w=1.-v.z*.14;
 return Output(vec4f(v.x*view.r.w,v.y*view.u.w,(.5-.3*v.z)*w,w),vec4f(n.xyz*mat,n.w),c,p);
}
// The grain follows each object. Fade the tiniest detail on thumbnail canvases.
@fragment fn fs(o:Output)->@location(0) vec4f{
 let p=o.p;
 let m=o.c.w;
 let ao=select(1.,o.n.w,o.n.w>.01);
 let wet=smoothstep(.49,.92,m);
 let gel=smoothstep(.89,.935,m);
 let food=1.-smoothstep(.31,.55,m);
 let grain=sin(p*vec3f(157.,198.,188.)+p.zxy*113.+sin(p.yzx*93.));
 let detail=1.-smoothstep(.004,.024,length(fwidth(p)));
 let pores=grain.x*grain.y*grain.z*detail;
 let waves=sin(p*vec3f(28.,41.,47.)+sin(p.zxy*32.)*1.6);
 let relief=(grain*detail+waves*.63)*(.006+.017*food+.029*gel);
 var n=normalize(o.n.xyz);
 if(n.z<0.){n=-n;}
 n=normalize(n+relief);
 let l=normalize(vec3f(-.55,.78,.53));
 let edge=pow(1.-abs(n.z),3.);
 let key=max(0.,dot(l,n));
 let speckle=.081*food*pores+.012*waves.x*waves.y;
 let bounce=vec3f(.46,.43,.40)+vec3f(.95,.91,.82)*(.75*key+.135*n.y);
 let diffuse=o.c.rgb*(bounce+speckle+vec3f(.077,.114,.151)*max(0.,n.x)+.096*edge);
 // A window, a large warm reflector and a soft overhead edge light.
 let spot=pow(max(0.,dot(n,normalize(vec3f(-.4,.42,.83)))),26.+m*107.);
 let strip=pow(max(0.,dot(n,normalize(vec3f(.44,.76,.45)))),18.+m*26.);
 let bounceBack=pow(max(0.,dot(n,normalize(vec3f(-.08,.85,.49)))),64.);
 let lit=vec3f(1.,.948,.803)*(spot*(.09+.84*m*m)+strip*(.086+.41*m)+bounceBack*gel*.42);
 let reflected=vec3f(.61,.81,.98)*edge*(.08+.18*wet);
 let mip=clamp(log2(max(1.,length(fwidth(p))*188.)),0.,4.);
 let albedo=finishSurface(diffuse,p,m,view.f.w,mip,mat3x3f(view.r.xyz,view.u.xyz,view.f.xyz)*n);
 let rgb=albedo+(lit+reflected)*ao*ao;
 return vec4f(rgb-max(vec3f(0.),rgb-.9)*.31,1.);
}`
async function device(){
 if(!navigator.gpu)return null
 const a=await navigator.gpu.requestAdapter()
 if(!a)return null
 const d=await a.requestDevice(),format=navigator.gpu.getPreferredCanvasFormat()
 const maps=streetMaps(['detail','dishes'])
 const module=d.createShaderModule({code})
 const shader=await d.createRenderPipelineAsync({layout:'auto',
  vertex:{module,entryPoint:'vs',buffers:[{arrayStride:20,attributes:['float32x3','snorm8x4','unorm8x4'].map((format,i)=>({shaderLocation:i,offset:[0,12,16][i],format}))}]},
  fragment:{module,entryPoint:'fs',targets:[{format}]},
  depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'},multisample:{count:4}})
 const [sampler,layers,dishes]=await uploadGPU(d,await maps)
 const buffer=(data,usage)=>{
  const b=d.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST})
  d.queue.writeBuffer(b,0,data);return b
 }
 d.lost.then(()=>{pipeline=null;geometries.clear();for(const state of objects.values()){state.release?.();state.draw=null;state.el.dataset.engine='중단'} })
 return (el,mesh)=>{
  if(!mesh.gpu)mesh.gpu=[buffer(mesh.pos,GPUBufferUsage.VERTEX),buffer(mesh.indices,GPUBufferUsage.INDEX)]
  const [vb,ib]=mesh.gpu
  const context=el.getContext('webgpu')
  context.configure({device:d,format,alphaMode:'premultiplied'})
  const view=buffer(new Float32Array(12),GPUBufferUsage.UNIFORM)
  const bg=d.createBindGroup({layout:shader.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:view}},{binding:1,resource:sampler},{binding:2,resource:layers},{binding:3,resource:dishes}]})
  let z,ms
  const target=format=>d.createTexture({size:[el.width,el.height],format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT})
  return {mode:'WebGPU',release(){z?.destroy();ms?.destroy();view.destroy();context.unconfigure()},
   draw(w,h,m){
    if(!z||el.width!==w||el.height!==h){
     el.width=w;el.height=h;z?.destroy();ms?.destroy();z=target('depth24plus');ms=target(format)
    }
    d.queue.writeBuffer(view,0,m)
    const e=d.createCommandEncoder()
    const pass=e.beginRenderPass({colorAttachments:[{view:ms.createView(),resolveTarget:context.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'discard'}],
     depthStencilAttachment:{view:z.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    pass.setPipeline(shader);pass.setBindGroup(0,bg);pass.setVertexBuffer(0,vb);pass.setIndexBuffer(ib,'uint32')
    pass.drawIndexed(mesh.indices.length);pass.end();d.queue.submit([e.finish()])
   }}
 }
}
function sharedGL(el,mesh,maps){
 if(!canvasGL){
  canvasGL=document.createElement('canvas')
  gl=canvasGL.getContext('webgl2',{alpha:true,antialias:true})
  if(gl){
   program=gl.createProgram()
   function shader(k,s){
    const m=gl.createShader(k)
    gl.shaderSource(m,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(m);gl.attachShader(program,m)
   }
   shader(gl.VERTEX_SHADER,`layout(location=0) in vec3 p;layout(location=1) in vec4 normal;layout(location=2) in vec4 paint;
    uniform vec4 camera[3];out vec4 n;out vec4 c;out vec3 pos;
    void main(){mat3 m=mat3(camera[0].xyz,camera[1].xyz,camera[2].xyz);vec3 v=p*m;n=vec4(normal.xyz*m,normal.w);c=paint;pos=p;
    gl_Position=vec4(v.xy*vec2(camera[0].w,camera[1].w),-v.z*.36,1.-v.z*.14);}`)
   shader(gl.FRAGMENT_SHADER,`${glProduct}
in vec4 n;in vec4 c;in vec3 pos;out vec4 pix;
    void main(){
     float m=c.w,ao=n.w>.01?n.w:1.;
     float wet=smoothstep(.49,.92,m),gel=smoothstep(.89,.935,m),food=1.-smoothstep(.31,.55,m);
     vec3 grain=sin(pos*vec3(157.,198.,188.)+pos.zxy*113.+sin(pos.yzx*93.));
     float detail=1.-smoothstep(.004,.024,length(fwidth(pos)));
     float pores=grain.x*grain.y*grain.z*detail;
     vec3 waves=sin(pos*vec3(28.,41.,47.)+sin(pos.zxy*32.)*1.6);
     vec3 N=normalize(n.xyz);if(N.z<0.)N=-N;
     N=normalize(N+(grain*detail+waves*.63)*(.006+.017*food+.029*gel));
     float edge=pow(1.-abs(N.z),3.);
     float key=max(0.,dot(normalize(vec3(-.55,.78,.53)),N));
     float speckle=.081*food*pores+.012*waves.x*waves.y;
     vec3 bounce=vec3(.46,.43,.40)+vec3(.95,.91,.82)*(.75*key+.135*N.y);
     vec3 diffuse=c.rgb*(bounce+speckle+vec3(.077,.114,.151)*max(0.,N.x)+.096*edge);
     float spot=pow(max(0.,dot(N,normalize(vec3(-.4,.42,.83)))),26.+m*107.);
     float strip=pow(max(0.,dot(N,normalize(vec3(.44,.76,.45)))),18.+m*26.);
     float bounceBack=pow(max(0.,dot(N,normalize(vec3(-.08,.85,.49)))),64.);
     vec3 lit=vec3(1.,.948,.803)*(spot*(.09+.84*m*m)+strip*(.086+.41*m)+bounceBack*gel*.42);
     vec3 reflected=vec3(.61,.81,.98)*edge*(.08+.18*wet);
     float mip=clamp(log2(max(1.,length(fwidth(pos))*188.)),0.,4.);
     vec3 albedo=finishSurface(diffuse,pos,m,camera[2].w,mip,mat3(camera[0].xyz,camera[1].xyz,camera[2].xyz)*N);
     vec3 rgb=albedo+(lit+reflected)*ao*ao;
     pix=vec4(rgb-max(vec3(0.),rgb-.9)*.31,1.);}`)
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
   uploadGL(gl,program,maps,['detailMap','dishMap'])
   uniform=gl.getUniformLocation(program,'camera[0]')
  }
 }
 const ctx=el.getContext('2d')
 if(!gl)return software(ctx,el,mesh)
 if(!mesh.vao){
  mesh.vao=gl.createVertexArray();gl.bindVertexArray(mesh.vao)
  for(const [target,values] of [[gl.ARRAY_BUFFER,mesh.pos],[gl.ELEMENT_ARRAY_BUFFER,mesh.indices]]){
   gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,values,gl.STATIC_DRAW)
  }
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,i?4:3,[gl.FLOAT,gl.BYTE,gl.UNSIGNED_BYTE][i],!!i,20,[0,12,16][i])
  }
 }
 return {mode:'WebGL 2',draw(w,h,m){
  if(canvasGL.width<w||canvasGL.height<h){canvasGL.width=max(w,canvasGL.width);canvasGL.height=max(h,canvasGL.height)}
  gl.bindVertexArray(mesh.vao);gl.viewport(0,0,w,h)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4fv(uniform,m);gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_INT,0)
  if(el.width!==w||el.height!==h){el.width=w;el.height=h}
  ctx.clearRect(0,0,w,h);ctx.drawImage(canvasGL,0,canvasGL.height-h,w,h,0,0,w,h)
 }}
}
// CPU triangles use the same positions, colours and depth order on devices without a GPU.
function software(ctx,el,{pos,indices}){
 const p=new Float32Array(pos.buffer,8,pos.length/4),n=pos.length/20
 const verts=new Float32Array(n*3),faces=Array.from({length:indices.length/3},(_,i)=>i*3)
 return {mode:'CPU',draw(w,h,m){
  el.width=w;el.height=h
  for(let i=0;i<n;i++){
   const x=p[5*i],y=p[5*i+1],z=p[5*i+2]
   for(let j=0;j<3;j++)verts[i*3+j]=m[j*4]*x+m[j*4+1]*y+m[j*4+2]*z
  }
  faces.sort((a,b)=>verts[indices[a]*3+2]-verts[indices[b]*3+2])
  ctx.translate(w/2,h/2);ctx.scale(w*m[3]/2,-h*m[7]/2)
  for(const j of faces){
   const o=indices[j]*20
   const light=.91+.2*verts[indices[j]*3+2]
   ctx.fillStyle='rgb('+[16,17,18].map(k=>Math.floor(pos[o+k]*light)).join(',')+')'
   ctx.beginPath()
   for(let k=0;k<3;k++){
    const i=indices[j+k]*3,d=1-verts[i+2]*.14
    ctx.lineTo(verts[i]/d,verts[i+1]/d)
   }
   ctx.fill()
  }
 }}
}
export function modelPose(el){return objects.get(el)}
export function getMesh(id){
 if(!geometries.has(id))geometries.set(id,fetch(new URL('../studio/objects/'+id+'.mesh?v=street60',import.meta.url)).then(async r=>{
  if(!r.ok)throw Error('mesh '+r.status)
  const b=await r.arrayBuffer(),[n,i]=new Uint32Array(b,0,2)
  if(8+20*n+4*i!==b.byteLength)throw Error('mesh length')
  return {pos:new Uint8Array(b,8,n*20),indices:new Uint32Array(b,8+n*20,i)}
 }).catch(e=>{geometries.delete(id);throw e}))
 return geometries.get(id)
}
function tick(t){
 frameId=0
 if(document.hidden)return
 const dialog=document.querySelector('dialog[open]')
 let more=false
 for(const [el,v] of objects){
  if(!el.isConnected){v.release?.();observer.unobserve(el);resizer.unobserve(el);objects.delete(el);continue}
  if(el.parentElement?.dataset.shared)continue
  if((!v.visible&&!v.preload)||!v.draw||dialog&&!el.closest('[open]'))continue
  const moving=v.mode!=='CPU'&&auto&&!reduced.matches&&!v.drag&&!v.manual&&!v.preload
  if(!moving&&!v.dirty)continue
  more||=moving
  if(!v.dirty&&t-v.t<65)continue
  v.t=t;v.dirty=false;v.preload=false
  const W=el.clientWidth,H=el.clientHeight
  if(!W||!H)continue
  const scale=min(2,devicePixelRatio||1,850/max(W,H)),w=max(1,Math.round(W*scale)),h=max(1,Math.round(H*scale))
  const a=v.a+(moving?.23*sin(t*.00083+v.phase):0),b=v.b
  const c=cos(a),s=sin(a),u=sin(b),q=cos(b),k=v.zoom*min(w,h)
  v.draw(w,h,new Float32Array([c,0,-s,k/w,-s*u,q,-c*u,k/h,s*q,u,c*q,v.kind]))
  if(el.dataset.pieces&&!el.hasAttribute('data-rendered'))el.dataset.rendered=''
  v.onFrame?.(el)
 }
 if(more)request()
}
function request(){if(!frameId)frameId=requestAnimationFrame(tick)}
const observer=new IntersectionObserver(entries=>{
 for(const {target:el,isIntersecting} of entries){
  const v=objects.get(el)
  if(!v)continue
  v.visible=isIntersecting;v.dirty=true
  if(isIntersecting&&!v.draw&&!v.loading)load(el,v)
 }
 request()
})
const resizer=new ResizeObserver(entries=>{for(const {target} of entries){const v=objects.get(target);if(v)v.dirty=true}request()})
async function load(el,v){
 v.loading=true
 try{
  const [source,gpu]=await Promise.all([getMesh(v.id),pipeline??=device().catch(e=>{console.warn(e);return null})])
  if(objects.get(el)!==v||!el.isConnected)return
  const maps=gpu?null:await (glMaps??=streetMaps(['detail','dishes']))
  if(objects.get(el)!==v||!el.isConnected)return
  const mesh=v.id==='mandu'&&el.dataset.pieces?portionMesh(source,Number(el.dataset.pieces)):source
  const renderer=gpu?gpu(el,mesh):sharedGL(el,mesh,maps)
  Object.assign(v,renderer);v.dirty=true
  el.dataset.engine=v.mode;request()
 }catch(error){el.dataset.engine='unavailable';console.warn('3D model',v.id,error)}
 finally{v.loading=false}
}
export function afterDraw(el,fn){const v=objects.get(el);if(v)v.onFrame=fn}
export function pointModel(el,a,b,play=false){
 const v=objects.get(el)
 if(v){v.a=a;v.b=b;v.manual=!play;v.dirty=true;request()}
}
export function mountModels(root=document){
 for(const el of root.querySelectorAll('canvas[data-model]')){
  const old=objects.get(el),id=el.dataset.model
  if(old?.id===id)continue
  if(old){old.release?.();observer.unobserve(el);resizer.unobserve(el)}
  const food=models.includes(id)
  const v={el,id,kind:kinds.indexOf(id)+1,a:food?-.14:id==='studio'?.42:-.36,b:food?.79:.27,zoom:food?.94:1.05,phase:id.length*.97,t:0,fixed:el.id==='porcelain'}
  objects.set(el,v);observer.observe(el);resizer.observe(el)
  if(el.closest('#products,#doorways')&&!navigator.connection?.saveData){v.preload=true;load(el,v)}
  if(v.fixed)continue
  let dragged=false
  el.onpointerdown=e=>{
   if(e.button!==0)return
   dragged=false;v.drag=[e.clientX,e.clientY,v.a,v.b];el.setPointerCapture(e.pointerId)
  }
  el.onpointermove=e=>{
   if(!v.drag)return
   const [x,y,a,b]=v.drag,dx=e.clientX-x,dy=e.clientY-y
   if(Math.abs(dx)+Math.abs(dy)<6&&!dragged)return
   if(!dragged)el.dispatchEvent(new CustomEvent('model-turn',{bubbles:true,detail:id}))
   dragged=true;v.a=a+dx*.025;v.b=clamp(b+dy*.02,-1.5,1.5)
   v.manual=true;v.dirty=true;request()
  }
  el.onlostpointercapture=()=>{v.drag=null;request()}
  el.addEventListener('click',e=>{if(dragged&&e.detail){dragged=false;e.preventDefault();e.stopPropagation()}},true)
  el.ondblclick=e=>{v.manual=false;v.a=-.18;v.dirty=true;request()}
 }
 request()
}
export function playObjects(value){auto=value;request()}
document.addEventListener('visibilitychange',request)
document.addEventListener('close',request,true)
new MutationObserver(request).observe(document.body,{subtree:true,attributeFilter:['open']})
