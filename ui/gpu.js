import {village} from './village.js'
import {webgpu,webgl} from './render.js'
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a))
// yaw, pitch, magnification, orbit centre in metres
const home=[.425,.495,.993,0,1.71,0]
const views=[
 [.205,.32,2.17,-3.63,2.28,-.15],
 [-.235,.365,2.05,-1.27,2.25,-.26],
 [.319,.56,1.86,1.84,2.28,-1.5],
 [.72,.44,2.04,4.03,1.98,-.54],
 [.43,.295,2.45,1.87,1.23,2.54]
]
const anchors=[[-4.21,3.56,.38],[-1.05,3.66,-.48],[2.18,4.59,-1.97],[4.56,3.75,-.73],[.03,2.12,2.69]]
// Orthographic ray/triangle intersection in view space, including the moving van.
function pick(mesh,m,x,y){
 const a=m[0],b=m[2],c=m[4],d=m[5],e=m[6]
 let near=-Infinity,result=-1
 for(let j=0;j<mesh.length;j+=33){
  const id=mesh[j+9]
  if(mesh[j+10]>2.5)continue
  const tx=mesh[j]-m[12]+(id===4?m[18]:0),ty=mesh[j+1]-m[13],tz=mesh[j+2]-m[14]
  const ax=a*tx+b*tz,ay=c*tx+d*ty+e*tz
  const bx=mesh[j+11]-mesh[j],by=mesh[j+12]-mesh[j+1],bz=mesh[j+13]-mesh[j+2]
  const cx=mesh[j+22]-mesh[j],cy=mesh[j+23]-mesh[j+1],cz=mesh[j+24]-mesh[j+2]
  const u=a*bx+b*bz,v=c*bx+d*by+e*bz,s=a*cx+b*cz,t=c*cx+d*cy+e*cz
  const det=u*t-s*v
  if(Math.abs(det)<1e-8)continue
  const l=((x-ax)*t-(y-ay)*s)/det,r=((y-ay)*u-(x-ax)*v)/det
  if(l<0||r<0||l+r>1)continue
  const depth=(tx+l*bx+r*cx)*m[8]+(ty+l*by+r*cy)*m[9]+(tz+l*bz+r*cz)*m[10]
  if(depth>near){near=depth;result=id}
 }
 return result
}
export async function mount(scene,pins,focus,stop=()=>{}){
 const find=key=>document.querySelector('[data-'+key+']')
 const canvas=scene.querySelector('canvas'),motor=find('spin')
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let pose=home.slice(),spin=!reduce.matches,view=-1,clock=0,phase=0,truck=0,night=0,dusk=false
 let render,raf=0,last=0,visible=true,transition,matrix,unit=1,gesture,lost=false
 const mesh=village()
 const request=()=>{if(!raf&&visible&&!document.hidden&&!document.querySelector('dialog[open]'))raf=requestAnimationFrame(frame)}
 const spinLabel=()=>{
  motor.textContent=spin?'Ⅱ':'▷'
  motor.setAttribute('aria-label',spin?'움직임 멈춤':'움직임 재생')
  motor.title=motor.getAttribute('aria-label')
 }
 function frame(ms){
  raf=0
  if(!visible||document.hidden||document.querySelector('dialog[open]'))return
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dt=Math.min((ms-last)/1000,.05)
  last=ms
  if(render&&spin){clock+=dt;if(view<0)phase+=dt}
  if(transition){
   const t=clamp((ms-transition.start)/950,0,1)
   pose=transition.from.map((v,i)=>v+(transition.to[i]-v)*(t*t*(3-2*t)))
   if(t===1)transition=null
  }
  const toward=(v,dest,rate)=>reduce.matches?dest:v+clamp(dest-v,-dt*rate,dt*rate)
  night=toward(night,Number(dusk),1.35)
  truck=toward(truck,view===4?1.87:0,1.5)
  const angle=pose[0]+Math.sin(phase*.48)*.176
  const c=Math.cos(angle),s=Math.sin(angle),u=Math.sin(pose[1]),v=Math.cos(pose[1])
  unit=Math.min(w/15.6,h/11.45)*pose[2]
  const m=new Float32Array([c,0,-s,unit*2/w,-s*u,v,-c*u,unit*2/h,s*v,u,c*v,0,...pose.slice(3),0,clock,night,truck,view<0?-9:view])
  if(render){
   try{if(!render(w,h,m)){request();return}}
   catch(err){fallback(err);return}
  }
  matrix=m
  scene.dispatchEvent(new CustomEvent("projection",{detail:{angle,clock,night,view}}))
  pins.forEach((pin,i)=>{
   const [a,b,d]=anchors[i],x=a-m[12]+(i===4?truck:0),y=b-m[13],z=d-m[14]
   const px=w/2+unit*(c*x-s*z),py=h/2-unit*(v*y-u*(s*x+c*z))
   pin.style.transform=`translate3d(${px}px,${py}px,0) translate(-50%,-74%)`
   pin.hidden=px<13||px>w-13||py<15||py>h-12||(view!==-1&&i!==view&&pose[2]>1.26)
  })
  if(render&&(spin||transition||night!==Number(dusk)||truck!==(view===4?1.87:0)))request()
 }
 function go(i,animate=true){
  view=i
  const to=(i===-1?home:views[i]).slice()
  const from=pose.slice()
  from[0]+=Math.sin(phase*.48)*.176
  phase=0
  from[0]=to[0]+Math.atan2(Math.sin(from[0]-to[0]),Math.cos(from[0]-to[0]))
  if(render&&animate&&!reduce.matches)transition={from,to,start:performance.now()}
  else{transition=null;pose=render?to:home.slice()}
  request()
 }
 function fallback(err){
  if(lost)return
  if(err)console.warn('Render failed',err.error?.message||err.message||err)
  render=null;lost=true;spin=false;dusk=false;night=0
  scene.classList.remove('ready')
  scene.dataset.compute='unavailable'
  find('light').hidden=true
  scene.closest('.hero')?.classList.remove('night')
  find('engine').textContent='시장 모형'
  go(-1,false)
 }
 function manual(){
  stop()
  pose[0]+=Math.sin(phase*.48)*.176;phase=0
  transition=null;spin=false;spinLabel();request()
 }
 function zoom(k){manual();pose[2]=clamp(pose[2]*k,.71,3.4);request()}
 function reset(){stop();go(-1)}
 function toggle(){
  dusk=!dusk
  scene.closest('.hero')?.classList.toggle('night',dusk)
  if(find('light')){
   find('light').setAttribute('aria-pressed',String(dusk))
   find('light').querySelector('use').setAttribute('href',dusk?'#sun':'#moon')
   find('light').querySelector('span').textContent=dusk?'낮 풍경':'야시장'
  }
  request()
 }
 pins.forEach((b,i)=>b.onclick=()=>focus(i))
 new ResizeObserver(request).observe(canvas)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()}).observe(scene)
 document.addEventListener('visibilitychange',request)
 document.addEventListener('close',request,true)
 scene.addEventListener('resume',request)
 scene.addEventListener('frame-stage',e=>go(e.detail))
 scene.addEventListener('overview',reset)
 reduce.addEventListener('change',()=>{spin=!reduce.matches;spinLabel();request()})
 request()
 try{render=await webgpu(canvas,mesh,fallback,counts=>{
  scene.dataset.compute='passed'
  scene.dispatchEvent(new CustomEvent('packing',{detail:counts}))
 })}catch(e){console.warn('WebGPU',e);render=null}
 if(!render&&!lost){try{render=webgl(canvas,mesh,fallback);if(render)find('engine').textContent='WebGL 2'}catch(e){console.warn('WebGL',e);render=null}}
 else if(render)find('engine').textContent='WebGPU 3D'
 if(lost||!render){fallback();return}
 scene.classList.add('ready')
 go(view,false);spinLabel()
 motor.onclick=()=>{spin=!spin;spinLabel();request()}
 find('reset').onclick=reset
 if(find('light'))find('light').onclick=toggle
 for(const b of document.querySelectorAll('[data-zoom]'))b.onclick=()=>zoom(Number(b.dataset.zoom))
 const touches=new Map()
 const dist=()=>{const [a,b]=touches.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(touches.size===1)gesture={x:e.clientX,y:e.clientY,drag:false}
  else if(touches.size===2){manual();gesture={distance:dist(),zoom:pose[2],drag:true}}
 }
 canvas.onpointermove=e=>{
  if(!gesture||!touches.has(e.pointerId))return
  const x=e.clientX,y=e.clientY,prev=touches.get(e.pointerId)
  touches.set(e.pointerId,{x,y})
  if(touches.size===2){
   pose[2]=clamp(gesture.zoom*dist()/gesture.distance,.71,3.4);request();return
  }
  if(touches.size!==1||gesture.distance)return
  if(!gesture.drag&&Math.hypot(x-gesture.x,y-gesture.y)>4){manual();gesture.drag=true}
  if(gesture.drag){
   pose[0]-=(x-prev.x)*.008;pose[1]=clamp(pose[1]+(y-prev.y)*.005,.17,1.24)
   request()
  }
 }
 function release(e){
  if(!touches.delete(e.pointerId))return
  if(!touches.size&&gesture&&!gesture.drag&&matrix&&e.type==='pointerup'){
    const rect=canvas.getBoundingClientRect()
    const id=pick(mesh,matrix,(e.clientX-rect.left-rect.width/2)/unit,(rect.top+rect.height/2-e.clientY)/unit)
    if(id>=0)focus(id)
    else reset()
  }
  if(!touches.size)gesture=null
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey)return
  e.preventDefault();zoom(Math.exp(-e.deltaY*.002))
 },{passive:false})
 canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return
  e.preventDefault();manual()
  if(e.key==='Home')return reset()
  if(e.key==='+'||e.key==='=')zoom(1.12)
  if(e.key==='-')zoom(.89)
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')pose[0]+=e.key==='ArrowLeft'?.16:-.16
  if(e.key==='ArrowDown'||e.key==='ArrowUp')pose[1]=clamp(pose[1]+(e.key==='ArrowDown'?-.1:.1),.17,1.24)
 }
 request()
}
