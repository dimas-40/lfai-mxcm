import {village} from './village.js'

const wgsl=`
struct Cam { h: vec4f, v: vec4f, d: vec4f }
@group(0) @binding(0) var<uniform> cam: Cam;
@group(0) @binding(1) var shadow: texture_depth_2d;
@group(0) @binding(2) var compare: sampler_comparison;
struct Input { @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f }
struct Out { @builtin(position) p:vec4f, @location(0) n:vec3f, @location(1) col:vec3f, @location(2) world:vec3f }
const sun=vec3f(-.49,.81,.32);
fn light(p:vec3f)->vec4f{
 let d=normalize(sun);
 let h=normalize(cross(vec3f(0.,1.,0.),d));
 return vec4f(dot(p,h)/9.,dot(p,cross(d,h))/9.,.5-dot(p,d)/23.,1.);
}
@vertex fn depth(a:Input)->@builtin(position) vec4f{return light(a.p);}
@vertex fn vs(a:Input)->Out{
 let q=a.p-vec3f(0.,1.42,0.);
 let p=vec4f(dot(cam.h.xyz,q)*cam.h.w,dot(cam.v.xyz,q)*cam.v.w,.5-dot(cam.d.xyz,q)/30.,1.);
 return Out(p,a.n,a.c,a.p);
}
@fragment fn color(a:Out,@builtin(front_facing) front:bool)->@location(0) vec4f{
 var n=normalize(a.n);
 if(dot(n,cam.d.xyz)<0.){n = -n;}
 let s=light(a.world+n*.013);
 let uv=vec2f(s.x*.5+.5,.5-s.y*.5);
 var lit=0.;
 for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){
   lit+=textureSampleCompareLevel(shadow,compare,uv+vec2f(f32(i),f32(j))*.00059,s.z-.0008);
 }}
 let diffuse=max(0.,dot(n,normalize(sun)));
 let ambient=vec3f(.738,.754,.80)+.061*n.y+.023*n.z;
 let contribution=ambient+vec3f(.333,.304,.235)*lit/9.*(diffuse+.136);
 let edge=pow(1.-clamp(dot(n,cam.d.xyz),0.,1.),4.)*.044;
 let ao=smoothstep(-.39,.53,a.world.y);
 let rgb=a.col*contribution*mix(.91,1.,ao)+edge;
 return vec4f(rgb,1.);
}`
const anchors=[[-3.94,3.45,.58],[-1.04,3.79,-1.2],[2.04,4.23,-2.22],[4.71,3.32,-.6],[.43,1.89,2.6]]
export async function mount(scene,pins,focus){
  const canvas=scene.querySelector('canvas'),motor=scene.querySelector('[data-spin]')
  let engine=false,device,context,render,request=0,last=0,drag,onscreen=true,phase=0,lost=false
  let yaw=.485,pitch=.53,zoom=1,spin=!matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
  const repaint=()=>{if(!request&&onscreen&&!document.hidden&&!document.querySelector('dialog[open]'))request=requestAnimationFrame(frame)}
  function frame(ms){
    request=0
    if(!onscreen||document.hidden||document.querySelector('dialog[open]'))return
    if(spin&&engine){
      phase+=Math.min(.04,(ms-last)/1000)
      repaint()
    }
    last=ms
    const a=yaw+Math.sin(phase*.53)*.14,c=Math.cos(a),s=Math.sin(a),u=Math.sin(pitch),v=Math.cos(pitch)
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const scale=Math.min(w/15.6,h/11.45)*zoom
    const hrow=[c,0,-s,scale*2/w],vrow=[-s*u,v,-c*u,scale*2/h],eye=[s*v,u,c*v,1]
    if(engine){try{render(w,h,new Float32Array([...hrow,...vrow,...eye]))}catch{fallback();return}}
    anchors.forEach(([x,y,z],i)=>{
      const px=w/2+scale*(c*x-s*z),py=h/2-scale*((y-1.42)*v-(x*s+c*z)*u)
      const b=pins[i]
      b.style.transform=`translate3d(${px}px,${py}px,0) translate(-50%,-85%)`
      b.hidden=px<16||px>w-16||py<23||py>h-12
    })
  }
  const spinLabel=()=>{motor.textContent=spin?'Ⅱ':'▷';motor.setAttribute('aria-label',spin?'회전 멈춤':'자동 회전');motor.title=motor.ariaLabel}
  function reset(){yaw=.485;pitch=.53;zoom=1;phase=0;repaint()}
  function fallback(){
    engine=false;lost=true;spin=false;scene.classList.remove('ready')
    scene.querySelector('[data-engine]').textContent='입체 모형'
    reset()
  }
  new ResizeObserver(repaint).observe(canvas)
  new IntersectionObserver(([v])=>{onscreen=v.isIntersecting;repaint()}).observe(scene)
  document.addEventListener('visibilitychange',repaint)
  document.addEventListener('close',repaint,true)
  scene.addEventListener('resume',repaint)
  pins.forEach((pin,i)=>pin.onclick=()=>focus(i))
  repaint()
  try{
    const adapter=await navigator.gpu?.requestAdapter()
    if(!adapter)throw Error('gpu')
    device=await adapter.requestDevice()
    device.lost.then(fallback)
    device.addEventListener('uncapturederror',fallback)
    context=canvas.getContext('webgpu')
    const format=navigator.gpu.getPreferredCanvasFormat()
    context.configure({device,format,alphaMode:'premultiplied'})
    const code=device.createShaderModule({code:wgsl})
    const mesh=village()
    const vb=device.createBuffer({size:mesh.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(vb,0,mesh)
    const buf=device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
    const buffers=[{arrayStride:36,attributes:[0,1,2].map(k=>({offset:k*12,shaderLocation:k,format:'float32x3'}))}]
    const depthStencil={format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}
    const atlas=device.createTexture({size:[1536,1536],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
    const av=atlas.createView()
    const [sun,main]=await Promise.all([
      device.createRenderPipelineAsync({layout:'auto',vertex:{module:code,entryPoint:'depth',buffers},depthStencil}),
      device.createRenderPipelineAsync({layout:'auto',vertex:{module:code,entryPoint:'vs',buffers},
       fragment:{module:code,entryPoint:'color',targets:[{format}]},multisample:{count:4},depthStencil})])
    const depth=view=>({view,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1})
    const enc=device.createCommandEncoder()
    const pass=enc.beginRenderPass({colorAttachments:[],depthStencilAttachment:depth(av)})
    pass.setPipeline(sun);pass.setVertexBuffer(0,vb);pass.draw(mesh.length/9);pass.end()
    device.queue.submit([enc.finish()])
    const sampler=device.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})
    const group=device.createBindGroup({layout:main.getBindGroupLayout(0),
      entries:[{buffer:buf},av,sampler].map((resource,binding)=>({binding,resource}))})
    let color,z,busy=false
    render=(w,h,matrix)=>{
      if(busy){repaint();return}
      const ratio=Math.min(2.2,devicePixelRatio,Math.sqrt(2000000/(w*h)))
      const size=[Math.round(w*ratio),Math.round(h*ratio)]
      if(!z||canvas.width!==size[0]||canvas.height!==size[1]){
        z?.destroy();color?.destroy()
        canvas.width=size[0];canvas.height=size[1]
        const tex=format=>device.createTexture({size,format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT})
        z=tex('depth24plus');color=tex(format)
      }
      device.queue.writeBuffer(buf,0,matrix)
      const e=device.createCommandEncoder(),p=e.beginRenderPass({
        colorAttachments:[{view:color.createView(),resolveTarget:context.getCurrentTexture().createView(),
          loadOp:'clear',storeOp:'discard',clearValue:[0,0,0,0]}],depthStencilAttachment:depth(z.createView())})
      p.setPipeline(main);p.setBindGroup(0,group);p.setVertexBuffer(0,vb);p.draw(mesh.length/9);p.end()
      device.queue.submit([e.finish()])
      busy=true
      device.queue.onSubmittedWorkDone().then(()=>{busy=false},fallback)
    }
    if(lost)return
    engine=true;scene.classList.add('ready')
    scene.querySelector('[data-engine]').textContent='WebGPU 3D'
    spinLabel()
    motor.onclick=()=>{spin=!spin;spinLabel();repaint()}
    scene.querySelector('[data-reset]').onclick=reset
    for(const b of scene.querySelectorAll('[data-zoom]'))b.onclick=()=>{
      zoom=clamp(zoom+Number(b.dataset.zoom),.73,1.38);repaint()
    }
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];yaw+=Math.sin(phase*.53)*.14;phase=0;spin=false;spinLabel()}
    canvas.onpointermove=e=>{
      if(!drag)return
      yaw-=(e.clientX-drag[0])*.008;pitch=clamp(pitch+(e.clientY-drag[1])*.005,.235,1.17)
      drag=[e.clientX,e.clientY];repaint()
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null}
    repaint()
  }catch(error){fallback()}
}
