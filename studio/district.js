import {village} from '../ui/village.js'
import {webgpu,webgl} from '../ui/render.js'
export async function district(canvas){
 const geo=village()
 let render,enabled=true,active=true,raf=0,clock=0,previous=0,yaw=-.21,target=-.21,tilt=.30,start
 const scene=canvas.parentNode
 const lost=()=>{render=null;canvas.hidden=true}
 try{render=await webgpu(canvas,geo,lost)}catch{}
 if(!render)try{render=webgl(canvas,geo,lost)}catch{}
 if(!render)return
 function request(){if(render&&active&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 function tick(t){
  raf=0
  if(!render||!active||document.hidden)return
  if(enabled&&t-previous<48){request();return}
  if(enabled)clock+=Math.min(.08,(t-previous)/1000)
  previous=t
  yaw+=(target-yaw)*.16
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const a=yaw+Math.sin(clock*.25)*.16,c=Math.cos(a),s=Math.sin(a),b=tilt+.025*Math.cos(clock*.28),u=Math.sin(b),v=Math.cos(b)
  const unit=Math.max(w/13.5,h/6.45)
  const m=new Float32Array([c,0,-s,2*unit/w,-s*u,v,-c*u,2*unit/h,s*v,u,c*v,0,-1.4,2.2,0,0,clock,.9,Math.sin(clock*.43)*1.5,-9])
  if(!render(w,h,m)||enabled||Math.abs(yaw-target)>.001)request()
 }
 new ResizeObserver(request).observe(canvas)
 new IntersectionObserver(([e])=>{active=e.isIntersecting;request()}).observe(canvas)
 document.addEventListener('visibilitychange',request)
 scene.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;start=[e.clientX,e.clientY,target,tilt];scene.setPointerCapture(e.pointerId)})
 scene.addEventListener('lostpointercapture',()=>{start=null})
 scene.addEventListener('pointermove',e=>{
  if(!start)return
  target=start[2]-(e.clientX-start[0])*.009;tilt=Math.min(.86,Math.max(.08,start[3]+(e.clientY-start[1])*.004));request()
 })
 return {play(v){enabled=v;request()}}
}
