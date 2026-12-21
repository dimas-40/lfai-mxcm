const id = key => document.getElementById(key)
const box=id('sealStage'),canvas=id('sealView'),stage=id('dimensional'),hero=id('scene')
const auto=id('sealSpin'),split=id('sealSplit'),fly=id('sealFly'),label=id('sealEngine')
const stop=id('sealStop'),flightBox=id('sealFlight')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const TAU=Math.PI*2
let yaw=-.38,tilt=-.16,zoom=1,explode=0,target=0,loop=!motion.matches
let renderer,loading=false,inSight=false,request=0,prev=0,travel=0,flying=false,phase=0
let velocity=0,lightX=0,lightY=0,lastDistance=0,size=0
const touches=new Map()
const params=new Float32Array(16)
const pins=id('markers').children
function resize(){
 const d=canvas.clientWidth
 size=Math.round(limit(d*Math.max(1.4,devicePixelRatio),160,1000))
 queue()
}
function sync(){
 auto.setAttribute('aria-pressed',String(loop))
 split.setAttribute('aria-pressed',String(!!target))
 id('sealPlus').disabled=zoom>=1.65
 id('sealMinus').disabled=zoom<=.66
}
function queue(){
 if(!request&&renderer&&!document.hidden&&(inSight||flying)&&!stage.hidden&&!document.querySelector('dialog[open]'))
  request=requestAnimationFrame(frame)
}
function pause(){
 loop=false;velocity=0;sync()
}
function homeRotation(){
 pause();yaw=-.38;tilt=-.16;zoom=1;lightX=lightY=0;phase=0
}
function home(){
 homeRotation();target=0
 if(motion.matches)explode=0
 sync();queue()
}
function focusZoom(k){
 zoom=limit(zoom*k,.66,1.65);sync();queue()
}
function flight(time){
 // The five projected anchors come from the market camera (including the moving delivery van).
 const u=limit(time/2.35,0,5),index=Math.min(4,Math.floor(u))
 const a=u-index,r=a*a*(3-2*a),scene=hero.getBoundingClientRect()
 function point(i){
  const pin=pins[i],rect=pin?.getBoundingClientRect()
  if(pin&&!pin.hidden&&rect.width>0)return [(rect.left+rect.width/2-scene.left)/scene.width,(rect.top-scene.top)/scene.height]
  return [[.18,.3],[.36,.38],[.57,.18],[.8,.36],[.58,.69]][i]
 }
 const from=point(index),to=point((index+1)%5)
 flightBox.style.left=limit((from[0]*(1-r)+to[0]*r)*100,11,89)+'%'
 flightBox.style.top=limit((from[1]*(1-r)+to[1]*r)*100-12-12*Math.sin(Math.PI*a),8,80)+'%'
 stop.querySelector('span').textContent=['메뉴 발굴','상품 기획','생산','판매','배송'][index]
}
function rotation(){
 // Dwell on the front, then make a complete turn. Preserve this angle when dragging.
 const u=limit((phase%12-8)/3,0,1)
 return .66*Math.sin(phase*Math.PI/6)+TAU*u*u*(3-2*u)
}
function frame(now){
 request=0
 if(!renderer||document.hidden||(!inSight&&!flying)||stage.hidden||document.querySelector('dialog[open]'))return
 const dt=limit((now-prev)/1000,0,.12);prev=now
 if(flying){
  travel+=dt
  if(travel>=11.75){land(false);return}
  flight(travel)
 }else{
  if(loop&&!touches.size)phase=(phase+dt)%12
  if(Math.abs(velocity)>.0001){yaw+=velocity*dt;velocity*=Math.exp(-6*dt)}
  explode+=(target-explode)*(1-Math.exp(-8*dt))
  if(Math.abs(explode-target)<.001)explode=target
 }
 const y=flying?.52*Math.sin(travel*2.7)+TAU*limit((travel-4)/1.5,0,1):yaw+rotation()
 const x=flying?-.14+Math.sin(travel*3)*.22:tilt+.09*Math.sin(phase*Math.PI/3)
 const z=flying?Math.sin(travel*2.67)*.29:0
 const a=Math.cos(y),b=Math.sin(y),c=Math.cos(x),d=Math.sin(x),e=Math.cos(z),f=Math.sin(z)
 const factor=flying?.52:zoom*.545/(1+.48*explode)
 const gleam=flying?(travel%2.4)*3-3:phase>0?(phase%8)*2.8-3:4
 params.set([a*e,a*f,-b,factor,b*d*e-c*f,b*d*f+c*e,a*d,flying?0:explode,
   b*c*e+d*f,b*c*f-d*e,a*c,gleam,lightX,lightY,0,0])
 const drawn=renderer.draw(size,params)
 if(flying||loop||Math.abs(velocity)>.0001||explode!==target||!drawn)queue()
}
function land(back){
 if(!flying)return
 flying=false;stage.append(canvas);stop.hidden=flightBox.hidden=true
 canvas.tabIndex=0;canvas.removeAttribute('aria-hidden')
 if(!back&&document.activeElement===stop)hero.querySelector('canvas').focus({preventScroll:true})
 if(back){location.hash='symbol';box.scrollIntoView({block:'center'});fly.focus({preventScroll:true})}
 resize()
}
function launch(){
 if(!renderer||flying)return
 if(id('business').hidden){
  location.hash='business'
  window.addEventListener('hashchange',()=>{if(!id('business').hidden)launch()},{once:true})
  return
 }
 touches.clear();pause()
 hero.querySelector('[data-reset]').click()
 travel=0;flying=true;stop.hidden=flightBox.hidden=false
 flightBox.append(canvas);canvas.tabIndex=-1;canvas.setAttribute('aria-hidden','true')
 hero.scrollIntoView({block:'center',behavior:'instant'})
 stop.focus({preventScroll:true});resize()
}
function unavailable(){
 renderer=null;land(false)
 box.classList.remove('live')
 label.textContent='3D 렌더 이미지'
}
async function init(){
 if(renderer||loading)return
 loading=true;label.textContent='3D 준비 중'
 try{
  const {renderSeal}=await import('./seal-render.js?v=street60')
  renderer=await renderSeal(canvas,unavailable)
  label.textContent=renderer.engine
  box.classList.add('live')
  resize()
 }catch(error){console.warn('Seal viewer',error);unavailable()}
}
new IntersectionObserver(([entry])=>{
 inSight=entry.isIntersecting
 if(inSight){init();queue()}
}).observe(box)
new ResizeObserver(resize).observe(canvas)
new MutationObserver(()=>{if(stage.hidden)land(false);else {resize();queue()}}).observe(stage,{attributes:true,attributeFilter:['hidden']})
new MutationObserver(queue).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']})
document.addEventListener('visibilitychange',queue)
window.addEventListener('hashchange',()=>land(false))
new IntersectionObserver(([e])=>{if(flying&&!e.isIntersecting)land(false)}).observe(hero)
document.addEventListener('keydown',e=>{if(flying&&e.key==='Escape')land(true)})
motion.addEventListener('change',()=>{if(motion.matches){pause();land(false)}})
auto.onclick=()=>{
 if(loop){pause();return}
 velocity=0;loop=true;sync();queue()
}
split.onclick=()=>{
 homeRotation();target=1-target
 if(motion.matches)explode=target
 sync();queue()
}
id('sealReset').onclick=home
id('sealPlus').onclick=()=>focusZoom(1.13)
id('sealMinus').onclick=()=>focusZoom(1/1.13)
fly.onclick=launch;stop.onclick=()=>land(true)
function distance(){
 const [p,q]=touches.values()
 return Math.hypot(p.x-q.x,p.y-q.y)
}
canvas.onpointerdown=e=>{
 if(flying||e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY,time:e.timeStamp})
 if(touches.size===2)lastDistance=distance()
 yaw+=rotation();tilt+=.09*Math.sin(phase*Math.PI/3);phase=0;pause()
}
canvas.onpointermove=e=>{
 if(flying)return
 const p=touches.get(e.pointerId)
 if(p){
  const dx=e.clientX-p.x,dy=e.clientY-p.y,ms=Math.max(10,e.timeStamp-p.time)
  Object.assign(p,{x:e.clientX,y:e.clientY,time:e.timeStamp})
  if(touches.size===2){
   const d=distance()
   if(lastDistance>5)focusZoom(d/lastDistance)
   lastDistance=d;velocity=0
  }else{
   const k=5/canvas.clientWidth
   yaw+=dx*k;tilt=limit(tilt+dy*k,-1.45,1.45)
   p.momentum=motion.matches?0:limit(dx*k*420/ms,-3.5,3.5)
  }
 }else if(e.pointerType==='mouse'){
  const r=canvas.getBoundingClientRect()
  lightX=(e.clientX-r.left)/r.width*.36-.18
  lightY=.16-(e.clientY-r.top)/r.height*.32
 }
 queue()
}
canvas.onpointerleave=()=>{lightX=lightY=0;queue()}
canvas.onlostpointercapture=e=>{
 const p=touches.get(e.pointerId)
 velocity=p&&touches.size===1&&e.timeStamp-p.time<80?p.momentum||0:0
 touches.delete(e.pointerId);queue()
}
canvas.ondblclick=home
canvas.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();auto.click();return}
 if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key)){
  e.preventDefault();pause()
  if(e.key==='Home')return home()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowRight'?.22:-.22
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')tilt=limit(tilt+(e.key==='ArrowDown'?.18:-.18),-1.45,1.45)
  else focusZoom(e.key==='-'?.9:1.11)
  queue()
 }
}
sync()
