import {stage} from './stage.js?v=street60'
import {players} from './players.js?v=routes1'
import {webgl,webgpu} from './render.js?v=street60'

const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const still=matchMedia('(prefers-reduced-motion: reduce)')
// yaw, pitch, centre xyz, frame width and height, twilight, truck displacement,
// lid, panels, market lift, table, popup shop, actor.
const gift=[.54,.49,0,2.87,0,16.6,15.2,0,0,0,0,0,0,0,0]
const town=[.39,.495,0,1.92,0,16.05,12.6,.54,.2,1,1,1,0,0,0]
const kitchen=[.024,1.04,0,.76,2.97,4.73,3.25,.03,12,1,1,1,1,0,0]
const delivery=[.46,.32,.52,1.4,1.89,10.7,7.2,.63,-.48,1,1,1,0,0,0]
const popup=[.29,.26,2.3,1.38,2.65,6.4,4.2,.11,12,1,1,1,0,1,1]
const door=[-.16,.26,1.48,1.28,2.96,6.9,4.65,.44,2.34,1,1,1,0,0,1]
const empty=new Float32Array(0)
export async function direct(canvas,notify){
 const {geo,marketCount,boxCount,sealCount,parcelCount,servingCount}=await stage()
 const cast=players(),end=geo.length/11
 let pose=gift.slice(),from=pose,target=pose,start=0,duration=0,shot='gift',actor='parksy',route='delivery'
 let age=0,last=0,pack=[0,0],raf=0,active=true,az=0,el=0
 let off=false,paused=still.matches,filmStart
 const ranges=(draw,count)=>{
  if(pose[11]>.001)draw(0,marketCount)
  if(pose[10]<.995){
   draw(marketCount,parcelCount)
   draw(marketCount+boxCount,sealCount)
  }
  if(pose[12]>0)draw(marketCount+parcelCount,servingCount)
  if(pose[13]>0)draw(marketCount+parcelCount+servingCount,boxCount-parcelCount-servingCount)
  if(count>end)draw(end,count-end)
 }
 const fail=()=>{active=false;notify('engine','정지 화면')}
 let draw
 try{draw=await webgpu(canvas,geo,fail,counts=>notify('packs',counts[1]),cast.capacity,ranges)}
 catch(e){console.warn('WebGPU',e)}
 const engine=draw?'WebGPU':'WebGL 2'
 if(!draw)draw=await webgl(canvas,geo,fail,cast.capacity,ranges)
 if(!draw)throw Error('No live renderer')
 notify('engine',engine)
 function request(){
  if(!raf&&active&&!document.hidden&&!off)raf=requestAnimationFrame(frame)
 }
 const at=()=>performance.now()
 function frame(ms){
  raf=0
  if(!active||off||document.hidden)return
  const dt=clamp((ms-last)/1000,0,.1)
  last=ms
  if(!paused&&!still.matches)age+=dt
  let k=duration?clamp((ms-start)/duration):1
  pose=mix(from,target,ease(k))
  if(shot==='town'&&from[9]===0){
   pose=mix(gift,town,ease((k-.20)/.8))
   pose[9]=ease(k/.52)
   pose[10]=ease((k-.2)/.5)
   pose[11]=ease((k-.48)/.5)
  }
  let sing=0
  if(shot==='film'){
   const t=filmStart
   const close=[.08,.21,0,1.14,2.73,2.92,3.45,.32,11,1,1,1,0,0,1]
   if(t<2.5){
    pose=mix([.46,.46,0,1.66,1.5,10.8,8.1,.5,5,1,1,1,0,0,1],close,still.matches?1:ease(t/2))
    sing=1
   }else if(t<5){
    pose=kitchen.slice()
    pose[0]=still.matches?0:(t-3.7)*.21
    pose[5]=3.65
   }else{
    pose=(route==='popup'?popup:door).slice()
    pose[0]+=still.matches?0:.20*Math.sin(t*1.6)
    pose[5]=4.5
   }
  }
  const [yaw,pitch,x,y,z,w,h,night,truck,lid,sides,market,food,shop,person]=pose
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  const a=yaw+az+(!paused&&shot!=='film'?.081*Math.sin(age*.63):0),b=clamp(pitch+el,.12,1.42)
  const c=Math.cos(a),s=Math.sin(a),u=Math.sin(b),v=Math.cos(b),unit=Math.min(width/w,height/h)
  const state=new Float32Array([c,0,-s,unit*2/width,-s*u,v,-c*u,unit*2/height,s*v,u,c*v,0,
   x,y+(shot==='gift'?.08*Math.sin(age*1.22):0),z,0,age,night,truck,-9,lid,sides,market,food,
   ...pack.map(t=>t?ease((ms-t)/400):0),shop,0])
  let player=empty
  if(person>.02&&actor!=='parksy'){
   const beat=age*5.5,holding=sing===0
   player=cast.frame(actor,{time:age+.35,x:sing?0:shop>.5?1.03:-.27,z:sing?2.72:3.29,turn:a+.1,
    walk:0,stride:0,sing,taste:0,shop:holding?.82:0,jaw:sing*Math.max(0,Math.sin(beat*2)),beat,holding:false})
   if(person<1)for(let i=1;i<player.length;i+=11)player[i]-=2.4*(1-person)
  }
  let done
  try{done=draw(width,height,state,player)}

  catch(e){console.warn(e);fail();return}
  if(done)canvas.dispatchEvent(new CustomEvent('sky-rotation',{detail:[a,b]}))
  if(!paused||k<1||pack.some(t=>t&&ms-t<440)||!done)request()
 }
 function scene(next,opts={}){
  if(opts.route)route=opts.route
  if(opts.actor)actor=opts.actor
  from=pose.slice();shot=next;az=el=0
  start=at();filmStart=0
  target=({gift,town,kitchen,delivery,popup,door,film:town})[next]
  duration=still.matches||opts.instant?0:next==='town'&&from[9]===0?2050:840
  if(next==='gift'||next==='town')pack=[0,0]
  if(next==='film')pack=[-1000,-1000]
  request()
 }
 let drag=null
 canvas.onpointerdown=e=>{
  if(e.button!==0||shot==='film'||off)return
  drag={x:e.clientX,y:e.clientY,az,el}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  az=drag.az+(e.clientX-drag.x)*.008
  el=clamp(drag.el+(e.clientY-drag.y)*.005,-.41,.67)
  request()
 }
 canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)notify('tap',shot)
  drag=null
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){az+=e.key==='ArrowRight'?.2:-.2;request();e.preventDefault()}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();notify('tap',shot)}
 }
 document.addEventListener('visibilitychange',request)
 new ResizeObserver(request).observe(canvas)
 request()
 return {scene,seek(t){filmStart=t;request()},fill(index){pack[index]=still.matches?-1000:at();request()},pause(value){paused=value;request()},suspend(value){off=value;request()}}
}
