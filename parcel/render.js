import {wgWrapping,glWrapping} from './wrapping.js?v=street60'
import {wgStreet,streetFragment} from '../ui/surface.js?v=street60'
import {streetMaps,uploadGPU,uploadGL,names,uniforms as mapSlots} from '../ui/street-maps.js?v=street60'
import {checkPacking} from './packing.js?v=core61'
// One transformation for the light pass, the camera and the WebGL fallback.
const motion=`
 if(id==4.){ p.x+=fx.z; }
 if(id<9. && id!= -2.){
  if(box.z<.001){p.y= -60.;}
  else {p.y=(p.y+.67)*box.z-.67;}
 }
 if(id==15.){
  p.y+=box.x*10.;
  if(box.x>.995){p.y= -60.;}
 }
 if(id>=11. && id<=14.){
  let s=1.-2.*step(.5,modulo(id+1.,2.));
  let c=cos(box.y*1.80);
  let a=sin(box.y*1.80);
  let y=p.y+.57;
  if(id<13.){
   let z=p.z-s*4.5;
   p.z=s*4.5+z*c+y*a*s;
   p.y=y*c-z*a*s-.57;
  }else{
   let x=p.x-s*6.4;
   p.x=s*6.4+x*c+y*a*s;
   p.y=y*c-x*a*s-.57;
  }
  p.y-=smoothstep(.67,1.,box.y)*3.;
  if(box.y>.995){p.y= -60.;}
 }
 if(id>=20.){
  if(id==23.){p.y-=(1.-meal.z)*3.2;}
  else{p.y-=(1.-box.w)*2.;
   if(id==21.){p.y+=(1.-meal.x)*1.17;if(meal.x<.01){p.y= -60.;}}
   if(id==22.){p.y+=(1.-meal.y)*1.17;if(meal.y<.01){p.y= -60.;}}
  }
 }
`
function native(source){
 return source.replaceAll('modulo(id+1.,2.)','((id+1.)%2.)')
}
function legacy(source){
 return source.replaceAll('modulo','mod').replaceAll('cam.','').replaceAll('vec3f','vec3').replaceAll('vec2f','vec2')
 .replace('let eye','vec3 eye').replace('let uv','vec2 uv').replaceAll('let ','float ')
}
// The same building geometry, camera, material ids and animation clock feed both renderers.
const wgsl=`
struct Cam { h:vec4f, v:vec4f, d:vec4f, centre:vec4f, fx:vec4f, box:vec4f, meal:vec4f }
@group(0) @binding(0) var<uniform> cam: Cam;
@group(0) @binding(1) var shadow: texture_depth_2d;
@group(0) @binding(2) var compare: sampler_comparison;
struct Input { @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) id:vec2f }
struct Out { @builtin(position) p:vec4f, @location(0) n:vec3f, @location(1) col:vec3f, @location(2) world:vec3f, @location(3) @interpolate(flat) id:vec2f, @location(4) localP:vec3f }
const sun=vec3f(-.49,.81,.32);
fn light(p:vec3f)->vec4f{
 let d=normalize(sun);
 let h=normalize(cross(vec3f(0.,1.,0.),d));
 return vec4f(dot(p,h)/9.,dot(p,cross(d,h))/9.,.5-dot(p,d)/23.,1.);
}
fn shift(a:Input)->vec3f{
 var p=a.p;
 let id=a.id.x;let box=cam.box;let meal=cam.meal;let fx=cam.fx;
 ${native(motion)}
 return p;
}
@vertex fn depth(a:Input)->@builtin(position) vec4f{
 if(a.id.y>2.5&&a.id.y<4.){return vec4f(2.,2.,2.,1.);}
 return light(shift(a));
}
@vertex fn vs(a:Input)->Out{
 var t=shift(a);
 if(a.id.y>2.5&&a.id.y<4.){
  let f=fract(a.id.y);
  let k=cam.fx.x*(.78+.62*f)+f*38.;
  let l=fract(k*.082);
  t+=vec3f(sin(k)*.49+sin(k*.44)*.49,0.,cos(k)*.42);
  t.y=.24+(1.-l)*5.4;
  if(l<.06||l>.99||cam.box.w>.01){t.y = -60.;}
 }
 let q=t-cam.centre.xyz;
 let p=vec4f(dot(cam.h.xyz,q)*cam.h.w,dot(cam.v.xyz,q)*cam.v.w,.5-dot(cam.d.xyz,q)/36.,1.);
 var n=a.n;
 if(a.id.x>=11. && a.id.x<=14.){
   let direction=select(-1.,1.,a.id.x==11.||a.id.x==13.);
   let c=cos(cam.box.y*1.80);let s=sin(cam.box.y*1.80)*direction;
   if(a.id.x<13.){n=vec3f(n.x,n.y*c-n.z*s,n.z*c+n.y*s);}
   else{n=vec3f(n.x*c+n.y*s,n.y*c-n.x*s,n.z);}
 }
 return Out(p,n,a.c,t,a.id,a.p);
}
fn glow(p:vec3f,at:vec3f)->f32{
 let d=p-at; return 1./(1.+dot(d,d)*2.8);
}
${wgStreet}
${wgWrapping}
@fragment fn color(a:Out)->@location(0) vec4f{
 let mip=log2(max(1.,length(fwidth(a.world))*149.));
 if(a.id.y>22.5){return vec4f(panorama(a.world,cam.fx.y,0.),1.);}
 var n=normalize(a.n);
 if(dot(n,cam.d.xyz)<0.){n = -n;}
 let s=light(a.world+n*.013);
 let uv=vec2f(s.x*.5+.5,.5-s.y*.5);
 var lit=0.;
 for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){
   lit+=textureSampleCompareLevel(shadow,compare,uv+vec2f(f32(i),f32(j))*.00092,s.z-.0008);
 }}
 let diffuse=max(0.,dot(n,normalize(sun)));
 let ambient=vec3f(.714,.746,.791)+.058*n.y+.025*n.z;
 let contribution=ambient+vec3f(.402,.328,.224)*lit/9.*(diffuse+.128);
 let edge=pow(1.-clamp(dot(n,cam.d.xyz),0.,1.),4.)*.053;
 let ao=smoothstep(-.39,.53,a.world.y);
 let day=a.col*contribution*mix(.88,1.,ao)+edge;
 let p=a.world;
 let lamps=glow(p,vec3f(-4.,1.9,.54))+glow(p,vec3f(-1.3,1.9,.54))+glow(p,vec3f(-2.7,4.4,-1.4))
  +glow(p,vec3f(2.,1.77,-1.))+glow(p,vec3f(4.3,1.8,.33))
  +glow(p,vec3f(-5.9,2.27,1.27))+glow(p,vec3f(3.34,2.27,1.27))
  +glow(p,vec3f(2.3+cam.fx.z,.33,2.69));
 var night=day*vec3f(.36,.43,.65)+vec3f(.012,.039,.094)+lamps*vec3f(1.15,.51,.113)*(.3+a.col);
 let dusk=cam.fx.y;
 var rgb=mix(day,night,dusk);
 if(a.id.y>.5&&a.id.y<1.5){rgb=mix(a.col,vec3f(1.,.64,.17)+a.col*.29,dusk);}
 if(a.id.y>1.5&&a.id.y<2.5){rgb=mix(rgb,vec3f(.98,.56,.19)+a.col*.21,dusk*.91);}
 if(a.id.y>=8.){rgb=street(a.id.y,p,n,a.col,day,cam.d.xyz+(cam.centre.xyz-p)*cam.d.w,cam.fx.z,dusk,select(0.,1.,a.id.x==4.),mip);}
 if(abs(a.id.x-cam.fx.w)<.3){rgb+=vec3f(.045,.023,.006);}
 let tag=a.id.y;
 if(tag>=4. && tag<8.){rgb=wrapSurface(tag,a.localP,rgb,cam.d.xyz,n,mip-1.); }
 return vec4f(rgb,1.);
}`
function extent(w,h){
 const ratio=Math.min(2.25,devicePixelRatio,Math.sqrt(1190000/(w*h)))
 return [Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio))]
}
export async function webgpu(canvas,mesh,lost,onPacking,actorBytes=0,drawRanges){
 const adapter=await navigator.gpu?.requestAdapter()
 if(!adapter)return null
 const device=await adapter.requestDevice()
 const maps=streetMaps([...names,'detail'])
 if(onPacking)checkPacking(device).then(onPacking).catch(error=>console.warn('Packing compute',error))
 const format=navigator.gpu.getPreferredCanvasFormat()
 const code=device.createShaderModule({code:wgsl})
 const buffers=[{arrayStride:44,attributes:[0,1,2,3].map(k=>({offset:k*12,shaderLocation:k,format:k===3?'float32x2':'float32x3'}))}]
 const depthStencil={format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}
 const [sun,main]=await Promise.all([
  device.createRenderPipelineAsync({layout:'auto',vertex:{module:code,entryPoint:'depth',buffers},depthStencil}),
  device.createRenderPipelineAsync({layout:'auto',vertex:{module:code,entryPoint:'vs',buffers},fragment:{module:code,entryPoint:'color',targets:[{format}]},multisample:{count:4},depthStencil})])
 const context=canvas.getContext('webgpu')
 context.configure({device,format,alphaMode:'premultiplied'})
 device.lost.then(lost)
 device.addEventListener('uncapturederror',lost,{once:true})
 const vb=device.createBuffer({size:mesh.byteLength+actorBytes,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
 device.queue.writeBuffer(vb,0,mesh)
 const buf=device.createBuffer({size:112,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const av=device.createTexture({size:[1024,1024],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView()
 const sampler=device.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
 const bind=(pipe,resources)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:resources.map((resource,binding)=>({binding,resource}))})
 const a=bind(sun,[{buffer:buf}]),b=bind(main,[{buffer:buf},av,sampler,...await uploadGPU(device,await maps)])
 const depth=view=>({view,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1})
 let count=mesh.length/11
 function draw(encoder,colors,z,pipe,group){
  const p=encoder.beginRenderPass({colorAttachments:colors,depthStencilAttachment:depth(z)})
  p.setPipeline(pipe);p.setBindGroup(0,group);p.setVertexBuffer(0,vb);drawRanges((first,n)=>p.draw(n,1,first),count);p.end()
 }
 let z,color,previous,flight
 return (w,h,m,actor)=>{
  if(flight)return false
  const size=extent(w,h)
  if(!z||canvas.width!==size[0]||canvas.height!==size[1]){
   z?.destroy();color?.destroy()
   canvas.width=size[0];canvas.height=size[1]
   const tex=format=>device.createTexture({size,format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT})
   z=tex('depth24plus');color=tex(format)
  }
  device.queue.writeBuffer(buf,0,m)
  if(actor){
   device.queue.writeBuffer(vb,mesh.byteLength,actor)
   count=(mesh.length+actor.length)/11
  }
  const e=device.createCommandEncoder()
  const stamp=[m[18],...m.subarray(20),count].join()
  if(actor?.length||stamp!==previous){draw(e,[],av,sun,a);previous=stamp}
  draw(e,[{view:color.createView(),resolveTarget:context.getCurrentTexture().createView(),
      loadOp:'clear',storeOp:'discard',clearValue:[0,0,0,0]}],z.createView(),main,b)
  device.queue.submit([e.finish()])
  flight=true;device.queue.onSubmittedWorkDone().then(()=>{flight=false},lost)
  return true
 }
}
export async function webgl(canvas,mesh,lost,actorBytes=0,drawRanges){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)return null
 canvas.addEventListener('webglcontextlost',lost,{once:true})
 const program=gl.createProgram()
 function compile(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n uniform vec4 h,v,d,centre,fx,box,meal;\n'+src)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 compile(gl.VERTEX_SHADER,`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 col;
 layout(location=3) in vec2 id;
 out vec3 rgb,world,faceN,pigment,baseDay;
 flat out vec2 streetId;
 out vec3 localP;
 void main(){
  localP=pos;
  vec3 p=pos;
  ${legacy(motion).replace(/\bid\b/g,'id.x')}
  if(id.y>2.5&&id.y<4.){
   float f=fract(id.y),k=fx.x*(.78+.62*f)+f*38.,l=fract(k*.082);
   p+=vec3(sin(k)*.49+sin(k*.44)*.49,0.,cos(k)*.42);
   p.y=.24+(1.-l)*5.4;
   if(l<.06||l>.99||box.w>.01)p.y=-60.;
  }
  vec3 q=p-centre.xyz;
  gl_Position=vec4(dot(h.xyz,q)*h.w,dot(v.xyz,q)*v.w,-dot(d.xyz,q)/18.,1.);
  vec3 n=dot(normal,d.xyz)<0.?-normal:normal;
  float light=max(dot(n,vec3(-.49,.81,.32)),0.);
  vec3 day=col*(vec3(.77,.775,.82)+n.y*.062+vec3(.365,.319,.24)*light);
  vec3 night=day*vec3(.43,.48,.66)+vec3(.038,.04,.08);
  if(id.y>.5&&id.y<2.5)night=vec3(1.,.56,.16)+col*.24;
  world=p;faceN=n;pigment=col;baseDay=day;streetId=id;
  rgb=mix(day,night,fx.y);
  float tag=id.y;

  if(id.x==fx.w)rgb+=vec3(.06,.034,.01);
 }`)
 compile(gl.FRAGMENT_SHADER,streetFragment(glWrapping,'if(streetId.y>=4.&&streetId.y<8.)c=wrapSurface(streetId.y,localP,rgb,d.xyz,normalize(faceN),mip-1.);'))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 uploadGL(gl,program,await streetMaps([...names,'detail']),[...mapSlots,'detailMap'])
 const uniforms=['h','v','d','centre','fx','box','meal'].map(k=>gl.getUniformLocation(program,k))
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 if(actorBytes){
  gl.bufferData(gl.ARRAY_BUFFER,mesh.byteLength+actorBytes,gl.DYNAMIC_DRAW)
  gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh)
 }else gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
 for(let i=0;i<4;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?2:3,gl.FLOAT,false,44,i*12)
 }
 return (w,h,m,actor)=>{
  const [x,y]=extent(w,h)
  if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y}
  gl.viewport(0,0,x,y);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  uniforms.forEach((u,i)=>gl.uniform4fv(u,m.subarray(i*4,i*4+4)))
  if(actor)gl.bufferSubData(gl.ARRAY_BUFFER,mesh.byteLength,actor)
  drawRanges((first,n)=>gl.drawArrays(gl.TRIANGLES,first,n),(mesh.length+(actor?.length||0))/11)
  return true
 }
}
