// A projective surface for the existing night-market artwork. Distance is
// estimated from the arcade's vanishing point, with a separate floor plane.
const shader = `
struct Lens { scale:vec2f, offset:vec2f, eye:vec2f, time:f32, gain:f32 }
@group(0) @binding(0) var<uniform> view:Lens;
@group(0) @binding(1) var tex:texture_2d<f32>;
@group(0) @binding(2) var samp:sampler;
struct Vertex { @builtin(position) position:vec4f, @location(0) uv:vec2f }
@vertex fn project(@builtin(vertex_index) n:u32)->Vertex {
 let cell=n/6u;
 let corner=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(1,1),vec2f(1,1),vec2f(0,1),vec2f(0,0));
 let uv=(vec2f(f32(cell%112u),f32(cell/112u))+corner[n%6u])/vec2f(112.,68.);
 let delta=uv-vec2f(.752,.591);
 let walls=max(-delta.x*1.7,delta.x*4.1);
 let floorDist=max(0.,delta.y*2.39);
 let near=max(floorDist,walls)*smoothstep(.18,.52,uv.y);
 let roof=smoothstep(.76,.95,uv.x)*(1.-smoothstep(.1,.38,uv.y));
 let z=1./(.19+min(1.,max(near,roof)));
 let xy=(uv-view.offset)*view.scale*vec2f(2.,-2.)+vec2f(-1.,1.);
 let pos=xy*z+view.eye*(1.-.31*z);
 return Vertex(vec4f(pos,z*.5,z),uv);
}
@fragment fn light(v:Vertex)->@location(0) vec4f{
 let uv=v.uv;
 let t=view.time;
 let pavement=smoothstep(.62,.92,uv.y)*(1.-smoothstep(.06,.26,abs(uv.x-.687)));
 let ripple=.00065*sin(uv.y*423.+2.*t)*pavement*view.gain;
 let c=textureSample(tex,samp,uv+vec2f(ripple,0.)).rgb;
 let fire=smoothstep(.64,.98,c.r)*(1.-c.b);
 let flicker=sin(t*1.9+uv.x*24.)*.05+sin(t*2.8+uv.x*11.)*.024;
 let glow=vec3f(1.,.63,.22)*fire*(.084+view.gain*flicker);
 return vec4f(c+glow,1.);
}`
async function projector(canvas){
 if(!navigator.gpu || navigator.connection?.saveData)return
 const adapter=await navigator.gpu.requestAdapter({powerPreference:'low-power'})
 if(!adapter)return
 const device=await adapter.requestDevice()
 const image=new Image()
 image.src=new URL('market-night.webp',import.meta.url).href
 await image.decode()
 const bitmap=await createImageBitmap(image)
 const texture=device.createTexture({size:[bitmap.width,bitmap.height],format:'rgba8unorm',
  usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
 device.queue.copyExternalImageToTexture({source:bitmap},{texture},[bitmap.width,bitmap.height]);bitmap.close()
 const module=device.createShaderModule({code:shader}),format=navigator.gpu.getPreferredCanvasFormat()
 const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'project'},
   fragment:{module,entryPoint:'light',targets:[{format}]},primitive:{topology:'triangle-list'}})
 const buffer=device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
  {binding:0,resource:{buffer}},{binding:1,resource:texture.createView()},
  {binding:2,resource:device.createSampler({magFilter:'linear',minFilter:'linear'})}]})
 const ctx=canvas.getContext('webgpu')
 ctx.configure({device,format,alphaMode:'opaque'})
 const params=new Float32Array(8)
 let available=true
 device.lost.then(()=>{available=false;canvas.hidden=true;canvas.dataset.engine='fallback'})
 return (w,h,x,y,t,move)=>{
  if(!available)return
  const scale=Math.min(devicePixelRatio,1.6,1810/w)
  const W=Math.round(w*scale),H=Math.round(h*scale)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const ratio=w/h*941/1672, sx=Math.max(1,1/ratio)*1.05, sy=Math.max(1,ratio)*1.05
  params.set([sx,sy,(1-1/sx)*.749,(1-1/sy)*.42,x,y,t,+move])
  device.queue.writeBuffer(buffer,0,params)
  const cmd=device.createCommandEncoder()
  const pass=cmd.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',clearValue:[.08,.045,.03,1],storeOp:'store'}]})
  pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(112*68*6);pass.end()
  device.queue.submit([cmd.finish()])
  canvas.dataset.engine='webgpu'
 }
}
export function alley(stage){
 const switcher=document.querySelector('#sceneChange'), canvas=stage.querySelector('#arcade'), town=stage.querySelector('#district')
 let draw,model,loading=false,active=false,walking=false,shot,raf=0,t=0,prev=0,px=0,py=0,x=0,y=0
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function request(){
  if(draw&&!raf&&!walking&&!stage.dataset.room&&!document.hidden)raf=requestAnimationFrame(frame)
 }
 function frame(ms){
  raf=0
  if(walking||stage.dataset.room||document.hidden)return
  if(active&&ms-prev<40){request();return}
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  if(active)t+=Math.min(.08,(ms-prev)*.001)
  prev=ms;x+=(px-x)*.115;y+=(py-y)*.115
  draw(w,h,x+.012*Math.sin(.41*t),y+.007*Math.sin(.29*t),t,active)
  if(active)request()
 }
 function play(value){
  active=value
  model?.play(walking&&active)
  request()
 }
 function aim(e){
  if(!active||walking||reduce.matches)return
  const r=stage.getBoundingClientRect()
  px=(.5-(e.clientX-r.left)/r.width)*.042
  py=((e.clientY-r.top)/r.height-.5)*.032
 }
 stage.addEventListener('pointermove',aim,{passive:true})
 stage.addEventListener('pointerleave',()=>{px=0;py=0})
 new ResizeObserver(request).observe(stage)
 new MutationObserver(request).observe(stage,{attributes:true,attributeFilter:['data-room']})
 function select(value){
  walking=value;stage.classList.toggle('village',walking)
  switcher.setAttribute('aria-pressed',String(walking))
  switcher.querySelector('span').textContent=value?'야시장으로':'3D 거리'
  play(active)
 }
 switcher.onclick=async()=>{
  if(loading)return
  if(model){select(!walking);return}
  loading=true;switcher.setAttribute('aria-busy','true')
  switcher.querySelector('span').textContent='불러오는 중'
  try{
   const {district}=await import('./district.js?v=mx29')
   model=await district(town)
   if(!model)throw Error('GPU unavailable')
   model.shot(shot);select(true)
  }catch{
   switcher.querySelector('span').textContent='거리 다시 열기'
   switcher.title='3D 거리를 불러오지 못했습니다. 다시 시도해 주세요.'
  }finally{switcher.removeAttribute('aria-busy');loading=false}
 }
 projector(canvas).then(render=>{draw=render;request()}).catch(()=>{canvas.hidden=true})
 return {play,shot(name){shot=name;model?.shot(name)}}
}
