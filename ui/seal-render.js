// Compact loader for our ComfyUI export. Uncompressed FLOAT VEC3 + unsigned short indices.
function mesh(file){
 const head=new DataView(file)
 if(head.getUint32(0,true)!==0x46546c67||head.getUint32(4,true)!==2)throw Error('Expected GLB 2')
 const bytes=head.getUint32(12,true),start=28+bytes
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,bytes)))
 const read=j=>{
  const a=g.accessors[j],b=g.bufferViews[a.bufferView],offset=start+(a.byteOffset||0)+(b.byteOffset||0)
  if(a.componentType===5126&&a.type==='VEC3')return new Float32Array(file,offset,a.count*3)
  if(a.componentType===5123&&a.type==='SCALAR')return new Uint16Array(file,offset,a.count)
  throw Error('Unsupported seal layout')
 }
 const vertices=[],indices=[]
 for(const node of g.nodes){
  const id=Number(node.name.split('_')[1])
  for(const part of g.meshes[node.mesh].primitives){
   const pos=read(part.attributes.POSITION),norm=read(part.attributes.NORMAL)
   const corners=read(part.indices),indicesByVertex=new Map()
   const {min,max}=g.accessors[part.attributes.POSITION]
   // Separate the wheels, flashes, roof and the main body along distinct 3D paths.
   const dx=(min[0]+max[0])*.26,dy=(min[1]+max[1])*.25
   const dz=id===16?-.39:([6,8].includes(id)?.88:id===31?.35:id%3*.26)
   for(const k of corners){
    if(!indicesByVertex.has(k)){
     const a=k*3
     indicesByVertex.set(k,vertices.length/10)
     vertices.push(pos[a],pos[a+1],pos[a+2],norm[a],norm[a+1],norm[a+2],dx,dy,dz,part.material)
    }
    indices.push(indicesByVertex.get(k))
   }
  }
 }
 return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices)}
}

// Orthogonal studio lights are baked by ComfyUI into a 2×2 atlas of material spheres.
// Sample by the rotated surface normal, not the projected position of each fragment.
const wgsl=`
struct View { a:vec4f, b:vec4f, c:vec4f, effects:vec4f }
@group(0) @binding(0) var<uniform> view:View;
@group(0) @binding(1) var studio:texture_2d<f32>;
@group(0) @binding(2) var samp:sampler;
struct V { @builtin(position) clip:vec4f, @location(0) normal:vec3f, @location(1) p:vec3f, @location(2) mat:f32 }
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) m:vec4f)->V{
 let rotation=mat3x3f(view.a.xyz,view.b.xyz,view.c.xyz);
 let q=rotation*(p+m.xyz*view.b.w);
 let w=1.0-q.z*.11;
 return V(vec4f(q.xy*view.a.w,w*.5-q.z*.12,w),rotation*n,q,m.w);
}
@fragment fn fs(i:V)->@location(0) vec4f{
 let n=normalize(i.normal);
 let v=normalize(n+vec3f(-i.p.xy*.074+view.effects.xy,0.0));
 let base=vec2f(fract(i.mat*.5+.01)-.01,floor((i.mat+.1)*.5)*.5);
 let uv=base+vec2f(.25)+vec2f(v.x,-v.y)*.247;
 var col=textureSample(studio,samp,uv).rgb;
 let sweep=1.0-smoothstep(0.0,.21,abs(i.p.x-.48*i.p.y-view.c.w));
 let edge=pow(1.0-clamp(abs(n.z),0.,1.),3.0);
 col=col+vec3f(1,.79,.44)*(.165*sweep+.09*edge);
 col*=.94+.055*i.p.y+.04*i.p.z;
 return vec4f(col,1);
}`
async function hardware(canvas,model,image,lose){
 const adapter=await navigator.gpu?.requestAdapter()
 if(!adapter)return
 const device=await adapter.requestDevice()
 const format=navigator.gpu.getPreferredCanvasFormat()
 const module=device.createShaderModule({code:wgsl})
 const pipe=await device.createRenderPipelineAsync({layout:'auto',
  vertex:{module,entryPoint:'vs',buffers:[{arrayStride:40,attributes:[
   {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'},
   {shaderLocation:2,offset:24,format:'float32x4'}]}]},
  fragment:{module,entryPoint:'fs',targets:[{format}]},multisample:{count:4},
  depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}})
 const context=canvas.getContext('webgpu')
 context.configure({device,format,alphaMode:'premultiplied'})
 device.lost.then(lose)
 const buffer=(usage,data)=>{
  const b=device.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST})
  device.queue.writeBuffer(b,0,data)
  return b
 }
 const vb=buffer(GPUBufferUsage.VERTEX,model.vertices),ib=buffer(GPUBufferUsage.INDEX,model.indices)
 const view=buffer(GPUBufferUsage.UNIFORM,new Float32Array(16))
 const dims=[image.width,image.height]
 const studio=device.createTexture({size:dims,format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
 device.queue.copyExternalImageToTexture({source:image},{texture:studio},dims)
 const sampler=device.createSampler({minFilter:'linear',magFilter:'linear'})
 const entries=[{buffer:view},studio.createView(),sampler].map((resource,binding)=>({binding,resource}))
 const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries})
 let color,z,flight=false
 const target=(s,format)=>device.createTexture({size:[s,s],format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT})
 return {engine:'WebGPU',draw(size,params){
  if(flight)return false
  if(!color||canvas.width!==size){
   color?.destroy();z?.destroy();canvas.width=canvas.height=size
   color=target(size,format);z=target(size,'depth24plus')
  }
  device.queue.writeBuffer(view,0,params)
  const encoder=device.createCommandEncoder()
  const pass=encoder.beginRenderPass({colorAttachments:[{view:color.createView(),resolveTarget:context.getCurrentTexture().createView(),
   loadOp:'clear',storeOp:'discard',clearValue:[0,0,0,0]}],depthStencilAttachment:{view:z.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}})
  pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.setVertexBuffer(0,vb);pass.setIndexBuffer(ib,'uint32')
  pass.drawIndexed(model.indices.length);pass.end();device.queue.submit([encoder.finish()])
  flight=true;device.queue.onSubmittedWorkDone().then(()=>{flight=false},lose)
  return true
 }}
}

function compatible(canvas,model,image,lose){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)throw Error('No 3D context')
 const program=gl.createProgram()
 function shader(type,code){
  const s=gl.createShader(type)
  gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code)
  gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 m;
 uniform vec4 view[4];out vec3 q;out vec3 normal;out float mat;
 void main(){
  mat3 rot=mat3(view[0].xyz,view[1].xyz,view[2].xyz);
  q=rot*(p+m.xyz*view[1].w);normal=rot*n;mat=m.w;
  float w=1.-q.z*.11;
  gl_Position=vec4(q.xy*view[0].w,-q.z*.24,w);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 uniform vec4 view[4];uniform sampler2D studio;
 in vec3 q;in vec3 normal;in float mat;out vec4 result;
 void main(){
  vec3 n=normalize(normal),v=normalize(n+vec3(-q.xy*.074+view[3].xy,0.));
  vec2 base=vec2(fract(mat*.5+.01)-.01,floor((mat+.1)*.5)*.5);
  vec3 col=texture(studio,base+.25+vec2(v.x,-v.y)*.247).rgb;
  float sweep=1.-smoothstep(0.,.21,abs(q.x-.48*q.y-view[2].w));
  float edge=pow(1.-abs(n.z),3.);
  col+=vec3(1.,.79,.44)*(.165*sweep+.09*edge);
  result=vec4(col*(.94+.055*q.y+.04*q.z),1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 for(const [target,data] of [[gl.ARRAY_BUFFER,model.vertices],[gl.ELEMENT_ARRAY_BUFFER,model.indices]]){
  gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW)
 }
 for(let j=0;j<3;j++){
  gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j===2?4:3,gl.FLOAT,false,40,j*12)
 }
 const view=gl.getUniformLocation(program,'view[0]')
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.enable(gl.DEPTH_TEST)
 canvas.addEventListener('webglcontextlost',lose)
 return {engine:'WebGL 2',draw(size,params){
  if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size
  gl.viewport(0,0,size,size);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4fv(view,params);gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_INT,0)
  return true
 }}
}

export async function renderSeal(canvas,onLoss){
 async function load(name){
  const res=await fetch(new URL('../assets/mxcm/'+name,import.meta.url))
  if(!res.ok)throw Error('Seal asset '+res.status)
  return res
 }
 const [model,image]=await Promise.all([load('mxcm-seal.glb').then(r=>r.arrayBuffer()).then(mesh),
  load('mxcm-studio.png').then(r=>r.blob()).then(b=>createImageBitmap(b))])
 try{
  const gpu=await hardware(canvas,model,image,onLoss).catch(e=>console.warn('WebGPU',e))
  return gpu||compatible(canvas,model,image,onLoss)
 }finally{image.close()}
}
