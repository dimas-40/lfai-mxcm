// Instanced camera-facing light sprites in a perspective volume above the cobblestones.
const shader=`
struct Scene { size:vec2f, time:f32, party:f32, pointer:vec2f, pulse:f32, _pad:f32 }
@group(0) @binding(0) var<uniform> sc:Scene;
struct Out { @builtin(position) clip:vec4f, @location(0) uv:vec2f, @location(1) color:vec3f, @location(2) gain:f32 }
fn rnd(k:f32)->f32{return fract(sin(k*348.3+0.711)*4532.142);}
@vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Out{
 let corner=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1),vec2f(-1,1));
 let n=f32(id)+1.1; let t=sc.time;
 let energy=sc.party;
 let depth=1.25+rnd(n)*5.4;
 let phase=rnd(n*4.8)*6.28;
 let k=fract(rnd(n*3.1)+t*(.018+.027*rnd(n*2.5)));
 var center=vec2f(rnd(n*2.1)*1.72+.24,k*1.14-.07);
 center+=vec2f(sin(phase+t*.84),cos(phase+t*.64))*.14/depth;
 let delta=center-sc.pointer;
 center+=delta*exp(-38.*dot(delta,delta))*sc.pulse*.96;
 let spark=select(0.,1.,id>=80u);
 if(spark>.5){
  let p=fract(t*.57+rnd(n*7.));
  center=vec2f(.71,.44)+vec2f(cos(phase),sin(phase))*(p*.5+.03);
 }
 let uv=corner[v]; let r=(14.+13.*sin(phase)*sin(phase))*sc.size.y/(490.*depth);
 let aspect=vec2f(1.,-1.);
 var out:Out;
 out.clip=vec4f((center*2.-1.)*aspect*depth+2.*uv*r*depth/sc.size,.1,depth);
 out.uv=uv;
 out.color=mix(vec3f(1.,.59,.18),vec3f(.72,.63,1.),energy*rnd(n*8.2));
 out.gain=smoothstep(0.,.14,k)*smoothstep(0.,.1,1.-k)*(.39+.31*sin(phase+t*1.68))*(1.-spark+spark*energy);
 return out;
}
@fragment fn fs(p:Out)->@location(0) vec4f{
 let d=dot(p.uv,p.uv);
 let lum=(exp(-d*7.)*.31+exp(-d*78.)*1.75)*p.gain;
 return vec4f(p.color*lum,lum);
}`
export async function illuminate(canvas,status){
 const stage=canvas.parentElement
 let render,raf=0,prev=0,t=0,play=false,party=false,x=0,y=0,glow=0
 stage.addEventListener('pointermove',e=>{
  const r=stage.getBoundingClientRect()
  x=(e.clientX-r.left)/r.width;y=(e.clientY-r.top)/r.height;glow=1
 },{passive:true})
 function size(){
  const d=Math.min(devicePixelRatio,1.45)
  canvas.width=Math.max(1,Math.round(stage.clientWidth*d))
  canvas.height=Math.max(1,Math.round(stage.clientHeight*d))
 }
 function fallback(){
  status('기본 무대')
  render=null;cancelAnimationFrame(raf)
  canvas.hidden=true
 }
 try{
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'low-power'})
  if(!adapter)throw Error('Adapter unavailable')
  const gpu=await adapter.requestDevice()
  const context=canvas.getContext('webgpu')
  const format=navigator.gpu.getPreferredCanvasFormat()
  const program=gpu.createShaderModule({code:shader})
  const blend={srcFactor:'one',dstFactor:'one',operation:'add'}
  const pipeline=await gpu.createRenderPipelineAsync({layout:'auto',
   vertex:{module:program,entryPoint:'vs'},
   fragment:{module:program,entryPoint:'fs',targets:[{format,blend:{color:blend,alpha:blend}}]}})
  const uniform=gpu.createBuffer({size:32,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.UNIFORM})
  const scene=gpu.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniform}}]})
  context.configure({device:gpu,format,alphaMode:'premultiplied'})
  gpu.lost.then(fallback)
  render=()=>{
   const cmd=gpu.createCommandEncoder()
   gpu.queue.writeBuffer(uniform,0,new Float32Array([canvas.width,canvas.height,t,party?1:0,x,y,glow,0]))
   const pass=cmd.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,scene);pass.draw(6,party?168:80)
   pass.end();gpu.queue.submit([cmd.finish()])
  }
  status('WebGPU')
 }catch{fallback()}
 function tick(now){
  raf=0
  if(!play||!render)return
  if(now-prev>=32){
   const elapsed=Math.min(.09,(now-prev)*.001)
   t+=elapsed;glow=Math.max(0,glow-elapsed*1.35);prev=now
   render()
  }
  raf=requestAnimationFrame(tick)
 }
 if(render)new ResizeObserver(()=>{size();render?.()}).observe(stage)
 return {
  play(value){play=value;if(!play){cancelAnimationFrame(raf);raf=0}else if(!raf&&render)raf=requestAnimationFrame(tick)},
  concert(value){party=value}
 }
}
