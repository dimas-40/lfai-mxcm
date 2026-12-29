import {village} from '../ui/village.js?v=street60'
import {webgpu,webgl} from '../ui/render.js?v=street60'
export async function district(canvas){
 const geo=village(true)
 let render,enabled=true,active=true,raf=0,clock=0,previous=0,yaw=.19,target=.19,tilt=.145,start
 const scene=canvas.parentNode
 const angles={street:[.19,.145,1],host:[-.44,.24,1.17],product:[.31,.43,1.27],
  pair:[.07,.31,1.11],close:[-.17,.24,1.02],wide:[-.24,.29,.94],side:[.57,.18,1.08],floor:[-.49,.48,1.03]}
 let targetTilt=tilt,zoom=1,magnify=1
 const lost=()=>{render=null;canvas.hidden=true}
 try{render=await webgpu(canvas,geo,lost);if(render)canvas.dataset.engine='webgpu'}catch(e){console.warn(e)}
 if(!render)try{render=await webgl(canvas,geo,lost);if(render)canvas.dataset.engine='webgl2'}catch(e){console.warn(e)}
 if(!render)return
 function request(){if(render&&active&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 function tick(t){
  raf=0
  if(!render||!active||document.hidden||scene.dataset.room)return
  if(enabled&&t-previous<(scene.dataset.program==='sale'?80:48)){request();return}
  if(enabled)clock+=Math.min(.08,(t-previous)/1000)
  previous=t
  yaw+=(target-yaw)*.11
  tilt+=(targetTilt-tilt)*.11
  zoom+=(magnify-zoom)*.11
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const a=yaw+Math.sin(clock*.25)*.16,c=Math.cos(a),s=Math.sin(a),b=tilt+.025*Math.cos(clock*.28),u=Math.sin(b),v=Math.cos(b)
  const unit=zoom*Math.max(w/13.15,h/5.87)
  const m=new Float32Array([c,0,-s,2*unit/w,-s*u,v,-c*u,2*unit/h,s*v,u,c*v,.058,-.16,Math.min(2.23,h/unit*.5-1.05),0,0,clock,.46,Math.sin(clock*.32)*1.73,-9])
  if(!render(w,h,m)||enabled||Math.abs(yaw-target)>.001)request()
 }
 new MutationObserver(request).observe(scene,{attributes:true,attributeFilter:['data-room']})
 new ResizeObserver(request).observe(canvas)
 new IntersectionObserver(([e])=>{active=e.isIntersecting;request()}).observe(canvas)
 document.addEventListener('visibilitychange',request)
 scene.addEventListener('pointerdown',e=>{if(!scene.classList.contains("village")||scene.dataset.room||e.target.closest('button,a,select,label,#airSale'))return;start=[e.clientX,e.clientY,target,tilt];scene.setPointerCapture(e.pointerId)})
 scene.addEventListener('lostpointercapture',()=>{start=null})
 scene.addEventListener('pointermove',e=>{
  if(!start)return
  target=start[2]-(e.clientX-start[0])*.009;targetTilt=Math.min(.86,Math.max(.08,start[3]+(e.clientY-start[1])*.004));request()
 })
 return {play(v){enabled=v;request()},shot(name){
  if(!angles[name]||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  ;[target,targetTilt,magnify]=angles[name]
  request()
 }}
}
