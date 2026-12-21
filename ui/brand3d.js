import {renderSeal} from './seal-render.js?v=street60'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
export function mountSeal(el){
 let inside=false,render,requested=false,raf=0,phase=0,last=0,yaw=-.28,pitch=-.14,spin=false,drag,manual=false,moved=false
 const isFinal=el.id==='endSeal'
 const params=new Float32Array(16)
 function request(){
  if(!raf&&inside&&!document.hidden&&render&&!document.querySelector('dialog[open]'))raf=requestAnimationFrame(draw)
 }
 function draw(t){
  raf=0
  if(!inside||document.hidden||document.querySelector('dialog[open]'))return
  const moving=!manual&&!reduce.matches&&!document.body.classList.contains('paused')&&!document.body.classList.contains('still')
  if((moving||spin)&&t-last<33){request();return}
  const dt=Math.min(.075,(t-last)/1000);last=t
  if(moving)phase+=dt
  if(spin){
   const u=Math.min(1,(t-spin)/1200)
   yaw=el.startAngle+Math.PI*2*u*u*(3-2*u)
   if(u===1)spin=false
  }
  const travel=Math.min(1,Math.max(0,phase%9-5)/2.2)
  const a=yaw+.55*Math.sin(phase*1.5)+Math.PI*2*travel*travel*(3-2*travel),b=pitch+.16*Math.sin(phase*1.1)
  const c=Math.cos(a),s=Math.sin(a),j=Math.cos(b),k=Math.sin(b)
  const factor=.55
  params.set([c,0,-s,factor,s*k,j,c*k,0,s*j,-k,c*j,phase%4*2-3,0,0,0,0])
  const x=(isFinal?23:4)*Math.sin(phase*1.42)
  el.style.transform='translate3d('+x+'px,'+Math.cos(phase*1.42)*(isFinal?5:1)+'px,0)'
  const done=render.draw(Math.max(80,Math.min(580,Math.round(el.clientWidth*Math.max(1.6,devicePixelRatio)))),params)
  if(moving||spin||!done)request()
 }
 async function init(){
  if(requested)return
  requested=true
  try{
   render=await renderSeal(el,()=>{render=null;el.dataset.engine='lost'})
   el.dataset.engine=render.engine;request()
  }catch{el.dataset.engine='unavailable'}
 }
 new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;if(inside){init();request()}}).observe(el)
 new ResizeObserver(request).observe(el)
 new MutationObserver(request).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','class']})
 document.addEventListener('visibilitychange',request)
 el.onpointerdown=e=>{
  el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];moved=false;spin=false
 }
 el.onpointermove=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  if(Math.abs(dx)+Math.abs(dy)<4)return
  moved=manual=true;yaw=drag[2]+dx*.031;pitch=Math.max(-1.3,Math.min(1.3,drag[3]+dy*.023));request()
 }
 el.onlostpointercapture=()=>{drag=null}
 el.onclick=e=>{
  e.preventDefault();e.stopPropagation()
  if(moved&&e.detail){moved=false;return}
  manual=false
  if(reduce.matches)yaw+=.64
  else{el.startAngle=yaw;spin=performance.now()}
  request()
 }
 el.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();manual=true;yaw+=e.key==='ArrowLeft'?-.3:.3;request()}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();el.click()}
 }
}
