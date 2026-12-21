import {clip,connect,localStage,texts} from '../parcel/showroom.js?v=routes1'

const $=id=>document.getElementById(id)
const stageURL='/lfai-webgl/stage/showroom/performance/'
const speech={hello:'어서 오세요. 오늘의 장터를 소개합니다.',shop:'마음에 드는 음식을 장바구니에 담아 보세요.',greet:'반갑습니다. 저와 함께 시장 구경을 떠나 볼까요?'}
const motionFiles=new Map()
async function moveTo(w,name){
 let move=name
 if(['present','welcome','offer'].includes(name)){
  if(!motionFiles.has(name)){
   const response=await fetch(stageURL+name+'.glb',{credentials:'omit'})
   if(!response.ok)throw Error('motion')
   motionFiles.set(name,await response.blob())
  }
  move=new w.File([motionFiles.get(name)],name+'.glb',{type:'model/gltf-binary'})
 }
 await w.__api.swapMotion(move)
}

export function actorStage({toast,unpause,effects}){
 const node=$('frame'),actor=$('performer'),dance=$('dance'),talk=$('listen'),caption=$('caption')
 let host,turn=0,queue=Promise.resolve(),posed=false,paused=false,visible=true,mode='welcome',yaw=0
 let sound,source,bus,syncFrame,waiter,finish
 function awake(){
  if(!host)return
  const off=paused||!visible
  host.__suspendActor=off
  if(!off)host.dispatchEvent(new host.Event('actor-resume'))
  for(const anim of node.getAnimations())if(off)anim.pause();else anim.play()
 }
 const load=connect(node,{
  canRetry:()=>visible&&!paused,
  offline(){
   actor.classList.remove('ready')
   if(mode==='dance')toast('배우 연결이 지연돼 음악과 조명으로 진행합니다.')
  },
  ready(w){
   host=w
   awake()
   if(!paused&&visible)direct(turn)
  }
 })
 function direct(id){
  if(!host||!visible||paused)return
  node.getAnimations().forEach(a=>a.cancel())
  const current=()=>turn===id&&!paused&&visible
  queue=queue.then(async()=>{
   if(!current())return
   if(!posed&&mode==='welcome'){
    try{await moveTo(host,'m_run')}catch{}
    if(!current())return
    host.__api.yaw(-1.05);node.dataset.move='m_run'
    actor.classList.add('ready')
    const run=node.animate([{transform:'translateX(102%)'},{transform:'translateX(0)'}],{duration:1120,easing:'cubic-bezier(.24,.27,.63,1)'})
    await run.finished.catch(()=>{})
    if(!current())return
   }
   posed=true
   const name=({welcome:'present',hello:'welcome',shop:'offer',greet:'welcome',dance:'salsa1'})[mode]
   host.__api.yaw(yaw)
   try{
    await moveTo(host,name)
    node.dataset.move=name
   }catch{await moveTo(host,'UAL_Idle_Loop');node.dataset.move='idle'}
   if(current())actor.classList.add('ready')
  }).catch(()=>{actor.classList.remove('ready')})
 }
 function setMode(next){
  mode=next
  const playing=mode==='dance',speaking=!['dance','welcome'].includes(mode)
  dance.setAttribute('aria-pressed',String(playing))
  dance.querySelector('span').textContent=playing?'공연 정지':'댄스 공연'
  dance.title=playing?'공연 정지':'댄스 공연'
  talk.setAttribute('aria-pressed',String(speaking))
  talk.querySelector('span').textContent=speaking?'안내 정지':'안내 듣기'
  talk.querySelector('use').setAttribute('href',speaking?'#i-stop':'#i-talk')
  $('stage').classList.toggle('speaking',speaking)
  effects(playing)
  direct(turn)
 }
 function quiet(){
  turn++
  clearTimeout(finish);cancelAnimationFrame(syncFrame)
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
  if(waiter){waiter();waiter=null}
  bus?.disconnect();bus=null
  host?.__api.actLine(null)
  node.getAnimations().forEach(a=>a.cancel())
  caption.hidden=true
 }
 function reset(){
  quiet()
  yaw=0
  setMode('welcome')
 }
 function start(){
  quiet()
  unpause()
  if(node.dataset.state!=='retry')load()
  if(window.AudioContext){
   sound??=new AudioContext()
   sound.resume().catch(()=>{})
   bus=sound.createGain();bus.connect(sound.destination)
  }
  return turn
 }
 async function say(id,key){
  const script=speech[key]||(await texts)[key]
  if(id!==turn)return
  caption.textContent=script||'';caption.hidden=!script
  let record
  if(sound)try{record=await clip(key,sound,script,speech[key]?new URL(key+'.mp3',import.meta.url):null)}catch{}
  if(id!==turn)return
  if(record){
   const audio=source=sound.createBufferSource()
   audio.buffer=record.audio;audio.connect(bus)
   const from=sound.currentTime
   let attached=false
   const draw=()=>{
    if(id!==turn)return
    if(host){
     if(!attached){host.__api.actLine(record.line);attached=true}
     host.__lipT=sound.currentTime-from
    }
    syncFrame=requestAnimationFrame(draw)
   }
   audio.start()
   draw()
   await new Promise(end=>{waiter=end;audio.onended=end})
   if(id!==turn)return
   source=null;audio.disconnect();host?.__api.actLine(null);cancelAnimationFrame(syncFrame)
  }else await new Promise(end=>{waiter=end;finish=setTimeout(end,3100)})
  if(id===turn){waiter=null;caption.hidden=true}
 }
 // A short original syncopated phrase. Muting disconnects its gain, including queued notes.
 function music(){
  if(!sound||!bus)return
  const start=sound.currentTime+.05
  function strike(n,when,dur,level,type){
   const t=start+when,osc=sound.createOscillator(),gain=sound.createGain()
   osc.type=type;osc.frequency.value=220*2**(n/12)
   gain.gain.setValueAtTime(.00001,t)
   gain.gain.exponentialRampToValueAtTime(level,t+.012)
   gain.gain.exponentialRampToValueAtTime(.00001,t+dur)
   osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+dur)
  }
  for(let j=0;j<4;j++){
   const off=[0,5,-2,0][j],at=j*2
   for(const t of [0,.75,1.25])strike(off-12,at+t,.55,.115,'triangle')
   for(const [i,k] of [7,12,16,19,16,14,12].entries())strike(off+k,at+[0,.25,.625,.875,1.25,1.5,1.75][i],.33,.05,'sine')
  }
 }
 talk.onclick=async()=>{
  if(talk.getAttribute('aria-pressed')==='true'){reset();return}
  const id=start()
  for(const key of ['hello','shop']){
   if(id!==turn)return
   setMode(key)
   await say(id,key)
  }
  if(id===turn)reset()
 }
 dance.onclick=async()=>{
  if(mode==='dance'){reset();return}
  const id=start()
  setMode('dance')
  if(!host)toast(localStage?'공연을 준비하고 있습니다.':'이 환경에서는 음성 공연을 재생합니다.')
  await say(id,'dance')
  if(id!==turn)return
  music()
  finish=setTimeout(()=>{if(id===turn)reset()},8250)
 }
 const hit=$('actorHit')
 let drag
 hit.onpointerdown=e=>{
  if(e.button!==0)return
  hit.setPointerCapture(e.pointerId)
  drag={x:e.clientX,start:yaw}
 }
 hit.onpointermove=e=>{
  if(!drag||!host)return
  yaw=drag.start+(e.clientX-drag.x)*.019
  host.__api.yaw(yaw)
 }
 hit.onpointerup=e=>{
  if(drag&&Math.abs(e.clientX-drag.x)<6){
   if(mode!=='welcome')reset()
   else{
    const id=start()
    setMode('greet')
    say(id,'greet').then(()=>{if(id===turn)reset()})
   }
  }
  drag=null
 }
 hit.onlostpointercapture=()=>{drag=null}
 hit.onclick=e=>{if(!e.detail)talk.click()}
 hit.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();yaw+=e.key==='ArrowRight'?.25:-.25;host?.__api.yaw(yaw)}
 }
 function activate(){
  if(!visible||paused)return
  if(host)direct(turn)
  else if(!navigator.connection?.saveData&&!['offline','retry'].includes(node.dataset.state))load()
 }
 return {
  visible(v){
   if(visible===v)return
   visible=v
   if(!v)reset()
   awake();activate()
  },
  pause(v){
   paused=v
   if(v)reset()
   awake();activate()
  }
 }
}
