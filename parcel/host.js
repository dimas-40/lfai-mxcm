import {speechClock} from './speech-clock.js?v=mic57'
import {lens,gestures} from '../studio/lens.js?v=mx53'
import {dialogue} from '../studio/dialogue.js?v=mic56'
import {playMove,shows} from '../studio/repertoire.js?v=mic56'
import {localStage,texts,clip,primeVoice,connect} from './showroom.js?v=mic56'
const $=id=>document.getElementById(id)
const idle='UAL_Idle_Loop'
export function presenter(){
 const node=$('guest'),sub=$('subtitle'),btn=$('mc')
 let frame,host,serial=0,cue='',ctx,source,stopClock,timer,paused=false,blocked=false,invited=false
 let moves=Promise.resolve(),at='gift',featured=false
 function offscreen(off){
  if(!host)return
  host.__suspendActor=off
  if(!off)host.dispatchEvent(new host.Event('actor-resume'))
 }
 const camera=lens(node)
 const hit=document.createElement('div')
 hit.className='guest-touch'
 node.append(hit)
 const noop=()=>{}
 gestures(hit,camera,{begin:noop,end:noop,movable:()=>false,resize:s=>s,home:noop,tap:noop,wake:noop})
 const load=connect(node,{
  canRetry:()=>!blocked&&cue&&!paused,
  offline(){if(!source)btn.textContent='배우 다시 연결'},
  ready(w,f){
   host=w;frame=f;camera.attach(w)
   dialogue(sub,frame,node,node)
   offscreen(true)
   if(featured)perform()
   else if(!blocked&&cue&&!source&&!paused)play()
   else if(source)enter(serial)
  }
 })
 function clear(){
  serial++;stopClock?.();stopClock=null;clearTimeout(timer)
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
  node.classList.remove('on')
  camera.reset()
  sub.hidden=true
  if(host){
   host.__api.actLine(null)
   frame.getAnimations().forEach(a=>a.cancel())
   offscreen(true)
  }
 }
 function move(name,ticket){
  moves=moves.then(async()=>{
   if(ticket!==serial||!host)return
   if(host.__motion?.id!==name)await playMove(host,name)
   if(ticket===serial)node.dataset.move=name
  }).catch(()=>{})
  return moves
 }
 async function enter(ticket){
  if(!host||ticket!==serial||blocked)return
  const dance=cue==='dance'||at==='end',walk=!dance&&(at==='town'||at==='gift')
  const left=at==='choose'||at==='cast'
  offscreen(false)
  await move(paused?idle:dance?shows[0].id:walk?'m_walk':idle,ticket)
  if(ticket!==serial)return
  const dest=dance?62:left?-12:92
  hit.style.left=27+dest*.54+'%'
  camera.direct(walk&&!paused?-.87:0)
  frame.style.transform='translateX('+dest+'%)'
  node.classList.add('on')
  if(walk&&!paused){
   const a=frame.animate([{transform:'translateX(169%)'},{transform:frame.style.transform}],{duration:1420,easing:'ease-out'})
   await a.finished.catch(()=>{})
   if(ticket!==serial)return
   camera.direct(0)
   await move(idle,ticket)
  }else if(dance&&!paused){
   frame.animate([{transform:'translateX(110%) scale(.7)'},{transform:frame.style.transform}],{duration:720,easing:'ease-out'})
  }
 }
 function retire(ticket,delay){
  clearTimeout(timer)
  timer=setTimeout(()=>{
   if(ticket!==serial)return
   clear()
   btn.textContent=at==='end'?'앙코르 댄스':'다시 안내 듣기'
  },delay)
 }
 async function play(){
  clear()
  if(!cue||blocked)return
  const ticket=serial,id=cue
  const title=(await texts)[id]
  if(ticket!==serial)return
  if(!host&&!ctx){if(frame)btn.textContent='배우 준비 중 · 음성 듣기';return}
  const inside=enter(ticket)
  sub.textContent=title||'';sub.hidden=!title
  btn.textContent=ctx?'안내 닫기':'목소리 듣기'
  if(!ctx){
   await inside
   if(ticket===serial)retire(ticket,at==='end'?6000:3650)
   return
  }
  let record
  try{record=await clip(id,ctx)}catch{
   if(ticket===serial)retire(ticket,4000)
   return
  }
  if(ticket!==serial)return
  const audio=source=ctx.createBufferSource()
  audio.buffer=record.audio
  audio.connect(ctx.destination)
  let synced=false
  const track=elapsed=>{
   if(ticket!==serial||!source)return
   if(host&&!paused){
    if(!synced){host.__api.actLine(record.line);synced=true}
    host.__lipT=elapsed
   }
  }
  audio.onended=()=>{
   if(ticket!==serial)return
   stopClock?.();stopClock=null;audio.disconnect();source=null
   if(host)host.__api.actLine(null)
   // A slow motion change must not hide the guest before the first pose.
   sub.hidden=true
   inside.then(()=>{if(ticket===serial)retire(ticket,at==='end'?6800:1300)})
  }
  audio.start();stopClock=speechClock(ctx,track)
 }
 // Keep a single showroom iframe alive across the transition into the ad.
 function perform(){
  const ticket=serial
  if(paused||blocked)return
  if(!host){
   if(localStage&&!['offline','retry'].includes(node.dataset.state))load()
   return
  }
  offscreen(false)
  frame.style.transform='none'
  hit.style.left='50%'
  camera.direct(0)
  move(shows[0].id,ticket).then(()=>{
   if(featured&&ticket===serial&&node.dataset.move===shows[0].id)node.classList.add('on')
  })
 }
 function feature(value){
  if(value===featured)return
  featured=value
  clear();cue=''
  node.classList.toggle('featured',value)
  if(value){
   if(!navigator.connection?.saveData&&!paused)load()
   perform()
  }
 }
 function show(name,route,context,force=false){
  const id=name==='end'?route:name==='film'?'':name
  if(!force&&id===cue&&ctx===context)return
  at=name==='dance'?'end':name
  cue=id;ctx=context
  if(force||name==='town'||context)invited=true
  btn.textContent=at==='end'?'앙코르 댄스':localStage?'배우 부르기':'음성 안내'
  if(!invited||!id){clear();return}
  if(!navigator.connection?.saveData)primeVoice(id).catch(()=>{})
  const next=({gift:'town',town:'kitchen',kitchen:'choose',choose:'cast'})[id]
  if(next&&ctx&&!navigator.connection?.saveData)clip(next,ctx).catch(()=>{})
  if(force||(!paused&&!['offline','retry'].includes(node.dataset.state)))load()
  if(ctx||!paused)play()
  else clear()
 }
 return {
  show,feature,
  preparing:()=>localStage&&featured&&node.dataset.state!=='offline'&&!node.classList.contains('on'),
  prime(){if(!paused&&!navigator.connection?.saveData&&!['retry','offline'].includes(node.dataset.state))load()},
  close(){clear();cue='';btn.textContent=at==='end'?'앙코르 댄스':'배우 부르기'},
  active:()=>!!source||node.classList.contains('on')||!sub.hidden,
  pause(value){paused=value;if(featured){if(paused)offscreen(true);else perform();return}if(paused){clear();btn.textContent='음성 안내'}},
  suspend(value){
   blocked=value
   if(featured){if(blocked)offscreen(true);else perform();return}
   if(value){clear();btn.textContent=at==='end'?'앙코르 댄스':'배우 부르기'}
  }
 }
}
