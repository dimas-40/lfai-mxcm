// Geometry is measured against the 310-unit framing of the three food photographs.
// The visible porcelain, food and foot are separate surfaces, depth tested in one pass.
const profiles=[
 {file:'rice',centre:[154,149,138,116],color:[.94,.837,.69],depth:.40},
 {file:'dumplings',centre:[149,155,136,117],color:[.45,.58,.414],depth:.24},
 {file:'soup',centre:[147,139,118,100],color:[.24,.145,.095],depth:.54}
]
export const textureFor=i=>'assets/'+profiles[i].file+'.webp'
export function geometry(i){
 const {centre:[cx,cy,rx,ry],depth}=profiles[i],vertices=[],indices=[]
 const rad=Math.asin(ry/rx),sn=Math.sin(rad),cs=Math.cos(rad)
 const surface=(rings,sectors,point)=>{
  const offset=vertices.length/6
  for(let j=0;j<=rings;j++)for(let k=0;k<=sectors;k++){
   const a=k/sectors*Math.PI*2
   vertices.push(...point(j/rings,Math.cos(a),Math.sin(a),j))
   if(j&&k){
    const n=offset+j*(sectors+1)+k,prev=n-sectors-1
    indices.push(prev-1,prev,n,n,n-1,prev-1)
   }
  }
 }
 // Reproject source texels from the reference view, preserving each crease at rest.
 const point=(u,v,lift)=>{
  const x=(u-cx)/rx,z=(v-cy)/ry
  return [x,lift*sn,z+lift*cs,u/310,v/310,0]
 }
 surface(48,144,(r,a,b)=>point(cx+rx*r*a,cy+ry*r*b,-.072*(1-r**5)))
 const rim=[[1,0],[1.007,-.018],[1.003,-.038],[.994,-.047],[.98,-.075],[.965,-.12],[.90,-depth*.67],[.81,-depth*.86],[.67,-depth],[.47,-depth-.03],[.46,-depth-.077],[.42,-depth-.077],[.42,-depth-.043],[0,-depth-.043]]
 surface(rim.length-1,144,(_,a,b,j)=>{
  const [r,h]=rim[j];return [r*a,h,r*b,0,0,j===2||j===10?2:1]
 })
 function mound(u,v,w,h,e,twist=0,profile=1){
  const c=Math.cos(twist),s=Math.sin(twist)
  surface(18,56,(t,a,b)=>{
   const x=w*t*a,y=h*t*b
   const lift=e*Math.pow(Math.max(0,1-t*t),.68)*(1+.038*Math.sin(12*Math.atan2(b,a))*t)*profile
   return point(u+x*c-y*s,v+x*s+y*c,lift-.069)
  })
 }
 if(i===1){
  for(const [x,y,w,h,angle] of [[145,94,40,34,.13],[83,137,45,37,.3],[214,136,46,39,-.28],[107,199,44,38,.29],[194,199,44,38,-.23]])mound(x,y,w,h,.247,angle)
 }else if(i===0){
  for(const [x,y,w,a] of [[85,117,39,-.79],[120,102,36,-.58],[175,89,33,.48],[234,144,51,1.26],[207,129,35,-1],[188,179,54,.7],[122,166,33,.18],[99,193,33,.45],[130,222,49,-.08],[162,198,34,-.24],[75,161,24,-.2]])mound(x,y,w,13,.105,a)
  mound(145,126,36,30,.162)
 }else{
  mound(152,156,61,48,.124)
  mound(170,96,34,25,.092,.59)
  mound(83,169,30,24,.082)
  mound(144,134,37,32,.196)
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),rad,base:profiles[i].color}
}

const wgsl=`
struct Params { eye:vec4f, base:vec4f, light:vec4f }
@group(0) @binding(0) var<uniform> m:Params;
@group(0) @binding(1) var tex:texture_2d<f32>;
@group(0) @binding(2) var filt:sampler;
struct Out{@builtin(position) pos:vec4f,@location(0) uv:vec3f,@location(1) q:vec3f}
@vertex fn vs(@location(0) p:vec3f,@location(1) uv:vec3f)->Out{
 let a=m.eye.x*p.x-m.eye.y*p.z;
 let b=m.eye.y*p.x+m.eye.x*p.z;
 let t=vec3f(a,m.eye.z*p.y-m.eye.w*b,m.eye.w*p.y+m.eye.z*b);
 return Out(vec4f(t.xy*m.base.w,.5-t.z*.27,1.),uv,t);
}
@fragment fn fs(v:Out)->@location(0) vec4f{
 let n=normalize(cross(dpdy(v.q),dpdx(v.q)));
 let l=normalize(m.light.xyz);
 let spec=pow(max(0.,dot(reflect(-l,n),vec3f(0.,0.,1.))),36.);
 let photo=textureSample(tex,filt,v.uv.xy).rgb;
 let tone=select(m.base.rgb,vec3f(.74,.52,.235),v.uv.z>1.5);
 let body=tone*(.55+.57*max(0.,dot(n,l)))+spec*.22;
 let surface=photo*(.97+.09*dot(n,l))+.096*spec;
 return vec4f(select(surface,body,v.uv.z>.5),1.);
}`
async function gpu(canvas,lost){
 const adapter=await navigator.gpu?.requestAdapter()
 if(!adapter)return
 const device=await adapter.requestDevice()
 const format=navigator.gpu.getPreferredCanvasFormat(),module=device.createShaderModule({code:wgsl})
 const pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs',buffers:[{arrayStride:24,attributes:[0,1].map(i=>({offset:i*12,shaderLocation:i,format:'float32x3'}))}]},
  fragment:{module,entryPoint:'fs',targets:[{format}]},depthStencil:{depthWriteEnabled:true,depthCompare:'less',format:'depth24plus'},multisample:{count:4}})
 const context=canvas.getContext('webgpu')
 context.configure({device,format,alphaMode:'premultiplied'})
 device.lost.then(lost)
 const buf=(size,usage)=>device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST})
 const uniform=buf(48,GPUBufferUsage.UNIFORM)
 const sampler=device.createSampler({magFilter:'linear',minFilter:'linear'})
 let vbo,ibo,tex,count,z,color,group,pending=false
 return {
  load(img,mesh){
   ;[vbo,ibo,tex].forEach(b=>b?.destroy())
   vbo=buf(mesh.vertices.byteLength,GPUBufferUsage.VERTEX)
   ibo=buf(mesh.indices.byteLength,GPUBufferUsage.INDEX)
   device.queue.writeBuffer(vbo,0,mesh.vertices);device.queue.writeBuffer(ibo,0,mesh.indices)
   count=mesh.indices.length
   tex=device.createTexture({size:[img.naturalWidth,img.naturalHeight],format:'rgba8unorm',usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
   device.queue.copyExternalImageToTexture({source:img},{texture:tex},[img.naturalWidth,img.naturalHeight])
   group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{buffer:uniform},tex.createView(),sampler].map((resource,binding)=>({binding,resource}))})
  },
  paint(size,m){
   if(pending)return false
   if(canvas.width!==size||!z){
    z?.destroy();color?.destroy()
    canvas.width=canvas.height=size
    const target=format=>device.createTexture({size:[size,size],format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT})
    z=target('depth24plus');color=target(format)
   }
   device.queue.writeBuffer(uniform,0,m)
   const encoder=device.createCommandEncoder()
   const pass=encoder.beginRenderPass({colorAttachments:[{view:color.createView(),resolveTarget:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'discard',clearValue:[0,0,0,0]}],depthStencilAttachment:{view:z.createView(),depthLoadOp:'clear',depthStoreOp:'discard',depthClearValue:1}})
   pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.setVertexBuffer(0,vbo);pass.setIndexBuffer(ibo,'uint16')
   pass.drawIndexed(count);pass.end();device.queue.submit([encoder.finish()])
   pending=true
   device.queue.onSubmittedWorkDone().then(()=>{pending=false},lost)
  }
 }
}
function gl2(canvas,lost){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl)return
 canvas.addEventListener('webglcontextlost',lost,{once:true})
 const program=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,'#version 300 es\nprecision highp float;\nuniform vec4 eye,base,light;\n'+src)
  gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,`layout(location=0) in vec3 p;layout(location=1) in vec3 tex;out vec3 uv,q;
 void main(){
  float a=eye.x*p.x-eye.y*p.z,b=eye.y*p.x+eye.x*p.z;
  uv=tex;q=vec3(a,eye.z*p.y-eye.w*b,eye.w*p.y+eye.z*b);
  gl_Position=vec4(q.xy*base.w,-q.z*.54,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`in vec3 uv,q;out vec4 color;uniform sampler2D image;
 void main(){
  vec3 n=normalize(cross(dFdx(q),dFdy(q))),l=normalize(light.xyz);
  float spec=pow(max(0.,dot(reflect(-l,n),vec3(0.,0.,1.))),36.);
  vec3 tone=uv.z>1.5?vec3(.74,.52,.235):base.rgb;
  vec3 body=tone*(.55+.57*max(0.,dot(n,l)))+spec*.22;
  vec3 surface=texture(image,uv.xy).rgb*(.97+.09*dot(n,l))+.096*spec;
  color=vec4(uv.z>.5?body:surface,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const uniforms=['eye','base','light'].map(n=>gl.getUniformLocation(program,n))
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 let count
 return {
  load(img,mesh){
   count=mesh.indices.length
   gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
  },
  paint(size,m){
   if(canvas.width!==size)canvas.width=canvas.height=size
   gl.viewport(0,0,size,size)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   uniforms.forEach((u,i)=>gl.uniform4fv(u,m.subarray(i*4,i*4+4)))
   gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
  }
 }
}
export async function renderer(canvas,lost){
 let r
 try{r=await gpu(canvas,lost)}catch{}
 if(r)return {...r,engine:'WebGPU'}
 r=gl2(canvas,lost)
 return r?{...r,engine:'WebGL 2'}:null
}
