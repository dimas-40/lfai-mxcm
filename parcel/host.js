// One guest on the same origin. The visitor can continue if the showroom is offline.
const $=id=>document.getElementById(id)
const root='/lfai-webgl/stage/'
const idle='UAL_Idle_Loop'
const localStage=location.hostname==='dimas-40.github.io'
const texts=fetch('lines.json').then(r=>r.json()).catch(()=>({}))
const bank=new Map()
async function clip(id,ctx){
 if(!bank.has(id)){
  const response=await fetch('voice/'+id+'.mp3')
  if(!response.ok)throw Error('voice')
  const audio=await ctx.decodeAudioData(await response.arrayBuffer())
  const data=audio.getChannelData(0),fps=30,frames=[],level=[]
  const ko=Array.from((await texts)[id]||'').filter(c=>c>='가'&&c<='힣')
  // Time vowels against the audible portions of the rendered line, including its pauses.
  for(let i=0;i<Math.ceil(audio.duration*fps);i++){
   const a=Math.floor(i*audio.sampleRate/fps),b=Math.min(data.length,Math.floor((i+1)*audio.sampleRate/fps))
   let e=0
   for(let j=a;j<b;j++)e+=data[j]**2
   level.push(Math.min(1,Math.sqrt(e/(b-a))*6.4))
  }
  const voiced=level.filter(x=>x>.045).length
  let pos=0,smoothed=0
  for(const amp of level){
   const c=ko[Math.floor(pos*ko.length/Math.max(1,voiced))]
   const v=c?Math.floor((c.charCodeAt(0)-44032)/28)%21:-1
   const round=v>=8&&v<=17,wide=[1,5,20].includes(v)
   smoothed=.32*smoothed+.68*amp
   frames.push([smoothed*(wide?.20:.34),round?.3*smoothed:0,wide?.16*smoothed:0,wide?.16*smoothed:0])
   if(amp>.045)pos++
  }
  frames.push([0,0,0,0])
  bank.set(id,{audio,line:{fps,channels:['jawOpen','mouthFunnel','mouthStretch_L','mouthStretch_R'],frames}})
 }
 return bank.get(id)
}

export function presenter(){
 const node=$('guest'),sub=$('subtitle'),btn=$('mc')
 let frame,host,waiting,serial=0,cue='',ctx,source,raf,timer,paused=false,blocked=false,invited=false
 let moves=Promise.resolve(),at='gift'
 function offscreen(off){
  if(!host)return
  host.__suspendActor=off
  if(!off)host.dispatchEvent(new host.Event('actor-resume'))
 }
 function load(retried=false){
  if(!localStage||host||frame)return
  node.dataset.state='loading'
  frame=document.createElement('iframe')
  frame.title='쇼룸 디지털 배우'
  frame.tabIndex=-1
  frame.src=root+'?set=clear&embed=actor&suit=001&v=54'
  node.append(frame)
  const until=Date.now()+95000
  let watching,failed=false
  waiting=setInterval(async()=>{
   let w,status
   try{
    w=frame.contentWindow
    const doc=w.document
    status=doc.documentElement.dataset.actor
    if(doc!==watching){
     watching=doc
     w.addEventListener('stagefailure',()=>{failed=true},{once:true})
    }
   }catch{status='fallback'}
   if(failed||status==='fallback'||Date.now()>until){
    clearInterval(waiting);frame.remove();frame=null
    // A temporary asset failure must not reset the visitor's order or cause a reload loop.
    if(!retried&&Date.now()<until&&!navigator.connection?.saveData){
     node.dataset.state='retry'
     setTimeout(()=>{
      if(node.dataset.state!=='retry')return
      if(!blocked&&cue&&!paused)load(true)
      else node.dataset.state='idle'
     },1800)
    }else{
     node.dataset.state='offline'
     if(!source)btn.textContent='배우 다시 연결'
    }
    return
   }
   if(status!=='ready'||!w.__acting?.ready||w.__suit?.kit!=='001')return
   clearInterval(waiting)
   try{
    const r=await fetch(root+'guide/masks/studio.lfskin?v=53',{credentials:'omit',signal:AbortSignal.timeout(14000)})
    if(r.ok&&await w.__api.appearance.apply(await r.blob()))node.dataset.face='studio'
   }catch{/* The original showroom face is the fallback. */}
   if(w!==frame?.contentWindow)return
   // Match the child colour scheme so Chrome composites the transparent canvas.
   for(const element of [w.document.documentElement,w.document.body]){
    element.style.background='transparent'
    element.style.colorScheme='light'
   }
   host=w;node.dataset.state='ready'
   host.__api.bodyView('full');host.__api.zoom(1)
   offscreen(true)
   if(!blocked&&cue&&!source&&!paused)play()
   else if(source)enter(serial)
  },250)
 }
 function clear(){
  serial++;cancelAnimationFrame(raf);clearTimeout(timer)
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
  node.classList.remove('on')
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
   if(host.__motion?.id!==name)await host.__api.swapMotion(name)
   if(ticket===serial)node.dataset.move=name
  }).catch(()=>{})
  return moves
 }
 async function enter(ticket){
  if(!host||ticket!==serial||blocked)return
  const dance=cue==='dance'||at==='end',walk=!dance&&(at==='town'||at==='gift')
  const left=at==='choose'||at==='cast'
  offscreen(false)
  await move(paused?idle:dance?'salsa1':walk?'m_walk':idle,ticket)
  if(ticket!==serial)return
  const dest=dance?62:left?-12:92
  host.__api.yaw(walk&&!paused?-.87:0)
  frame.style.transform='translateX('+dest+'%)'
  node.classList.add('on')
  if(walk&&!paused){
   const a=frame.animate([{transform:'translateX(169%)'},{transform:frame.style.transform}],{duration:1420,easing:'ease-out'})
   await a.finished.catch(()=>{})
   if(ticket!==serial)return
   host.__api.yaw(0)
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
  const start=ctx.currentTime
  let synced=false
  const track=()=>{
   if(ticket!==serial||!source)return
   if(host&&!paused){
    if(!synced){host.__api.actLine(record.line);synced=true}
    host.__lipT=Math.max(0,ctx.currentTime-start)
   }
   raf=requestAnimationFrame(track)
  }
  audio.onended=()=>{
   if(ticket!==serial)return
   cancelAnimationFrame(raf);audio.disconnect();source=null
   if(host)host.__api.actLine(null)
   // A slow motion change must not hide the guest before the first pose.
   sub.hidden=true
   inside.then(()=>{if(ticket===serial)retire(ticket,at==='end'?6800:1300)})
  }
  audio.start();track()
 }
 function show(name,route,context,force=false){
  const id=name==='end'?route:name==='film'?'':name
  if(!force&&id===cue&&ctx===context)return
  at=name==='dance'?'end':name
  cue=id;ctx=context
  if(force||name==='town'||context)invited=true
  btn.textContent=at==='end'?'앙코르 댄스':localStage?'배우 부르기':'음성 안내'
  if(!invited||!id){clear();return}
  if(force||(!paused&&!['offline','retry'].includes(node.dataset.state)))load()
  if(ctx||!paused)play()
  else clear()
 }
 return {
  show,
  close(){clear();cue='';btn.textContent=at==='end'?'앙코르 댄스':'배우 부르기'},
  active:()=>!!source||node.classList.contains('on')||!sub.hidden,
  pause(value){paused=value;if(paused){clear();btn.textContent='음성 안내'}},
  suspend(value){
   blocked=value
   if(value){clear();btn.textContent=at==='end'?'앙코르 댄스':'배우 부르기'}
  }
 }
}
