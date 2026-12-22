import {broadcastLights} from './culinary.js?v=room65'
import {performanceLine,eyeLine} from './performance-line.js?v=set64'
import {airTrack} from './air-track.js?v=air58'
import {speechClock} from '../parcel/speech-clock.js?v=mic57'
import {clip,primeVoice,connect,localStage,texts} from '../parcel/showroom.js?v=air58'

const $=id=>document.getElementById(id)
const speech={hello:'어서 오세요. 오늘의 장터를 소개합니다.',shop:'마음에 드는 음식을 장바구니에 담아 보세요.',greet:'반갑습니다. 저와 함께 시장 구경을 떠나 볼까요?'}
const lines={"mandu": "한결만두입니다. 한 봉지에 여섯 개가 들어 있어요.", "rice": "골목분식 쌀떡볶이예요. 한 팩이면 두 분이 드실 수 있어요.", "soup": "온기국밥 소고기국입니다. 한 팩에 한 그릇이에요.", "aisle": "오늘의 메뉴를 골라 보세요. 손으로 돌려 볼 수 있습니다.", "turn": "가까이 보고 싶으시면 상품을 눌러 보세요.", "put": "장바구니에 담았습니다.", "pick": "어디로 가 볼까요? 시장 구경도 하고, 광고도 만들어 보세요.", "tour": "시장을 한 바퀴 돌면서 상품이 만들어지는 과정을 따라가 보세요.", "studio": "제가 출연하는 짧은 광고를 직접 연출해 보세요.", "parcel": "선물 상자를 열고, 손만두를 포장해 보세요.", "seal": "이 로고를 손으로 돌려 보세요."}
import {broadcastLines} from './lines.js?v=mx53'
import {lens} from './lens.js?v=face63'
import {playMove,prepareMoves,cancelMove,emphasis,walkingShow} from './repertoire.js?v=face63'
import {score} from './score.js?v=mx53'
Object.assign(lines,broadcastLines)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function actorStage({toast,unpause,effects,writer,studio}){
 const node=$('frame'),actor=$('performer'),dance=$('dance'),talk=$('listen'),caption=$('caption')
 let host,turn=0,direction=0,posed=false,paused=false,visible=true,mode='welcome',yaw=0,travel=false
 let sound,source,bus,resuming,stopAir,stopClock,waiter,finish,stopMusic,beat,action
 const camera=lens(node),take=walkingShow(),eyes=eyeLine(),lighting=broadcastLights()
 const dataSaver=!!navigator.connection?.saveData
 const opening=['present','offer-left','agree','offer']
 const voiceURL=key=>lines[key]?new URL('voice/'+key+'.mp3?v=air58',import.meta.url):speech[key]?new URL(key+'.mp3',import.meta.url):null
 function recording(key){
  const script=lines[key]||speech[key]
  return clip(key,sound,script?.replace('MC 맥스','엠씨 맥스'),voiceURL(key))
 }
 // Warm bytes without playing sound or opening an AudioContext before a tap.
 if(localStage&&!dataSaver&&!document.hidden){
  primeVoice('headline',voiceURL('headline')).catch(()=>{})
  prepareMoves(null,opening.slice(0,2))
 }
 const load=connect(node,{
  canRetry:()=>visible&&!paused,
  offline(){studio.host(null);lighting.restore();eyes.reset();host=null;actor.classList.remove('ready')},
  ready(w){
   host=w;camera.attach(w);studio.host(w)
   if(mode==='sale')lighting.attach(w)
   awake()
   if(paused||mode!=='welcome')actor.classList.add('ready')
   if(paused)camera.direct(0)
   else if(mode!=='dance')direct(turn)
   if(!dataSaver&&!paused&&mode==='welcome')prepareMoves(w,opening,()=>visible&&mode==='welcome')
  }
 })
 function awake(){
  if(!host)return
  const off=paused||!visible
  host.__suspendActor=off
  if(!off)host.dispatchEvent(new host.Event('actor-resume'))
  for(const anim of node.getAnimations())if(off)anim.pause();else anim.play()
 }
 function direct(id){
  if(!host||!visible||paused)return
  node.getAnimations().forEach(a=>a.cancel())
  const seq=++direction,plan=action
  const current=()=>turn===id&&direction===seq&&!paused&&visible
  return (async()=>{
   if(!current())return
   if(!posed&&mode==='welcome'&&!travel&&!reduced.matches){
    try{await playMove(host,'m_run')}catch{}
    if(!current())return
    camera.direct(-1.05);node.dataset.move='m_run'
    actor.classList.add('ready')
    const run=node.animate([{transform:'translateX(102%)'},{transform:'translateX(0)'}],{duration:1120,easing:'cubic-bezier(.24,.27,.63,1)'})
    await run.finished.catch(()=>{})
    if(!current())return
   }
   posed=true
   const name=travel?travel.move:plan?.move||'present'
   const view=mode==='sale'&&plan?.shot==='host'&&!reduced.matches?'face':'full'
   camera.direct(travel?travel.yaw:plan?.yaw??yaw,view)
   // Consecutive phrases often share an emphasis. Let it keep playing.
   if((mode==='sale'||mode==='guide')&&node.dataset.move===name&&
    [name,name+'.glb'].includes(host.__motion?.id))return
   try{await playMove(host,name)}
   catch{
    if(!current())return
    if(mode==='dance')throw Error('dance')
    await playMove(host,'UAL_Idle_Loop')
    if(!current())return
    node.dataset.move='idle';actor.classList.add('ready');return
   }
   if(current()){
    node.dataset.move=name
    actor.classList.add('ready')
   }
  })().catch(()=>{
   if(!current())return
   if(mode==='dance'){toast('공연 연결이 지연됐습니다. 잠시 후 다시 눌러 주세요.');reset()}
  })
 }
 function quiet(){
  lighting.restore()
  turn++
  stopAir?.();stopAir=null
  cancelMove(host)
  clearTimeout(finish);stopClock?.();stopClock=null;cancelAnimationFrame(beat)
  stopMusic?.();stopMusic=null
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
  if(waiter){waiter();waiter=null}
  bus?.disconnect();bus=null
  eyes.reset();host?.__api.actLine(null)
  node.getAnimations().forEach(a=>a.cancel())
  caption.hidden=true
  if(mode==='dance'||mode==='sale'){effects(false);studio.idle()}
  action=null;mode='welcome';travel=false
 }
 function reset(){
  quiet()
  yaw=0
  direct(turn)
 }
 function start(audible=true){
  quiet()
  if(audible){
   unpause()
   if(node.dataset.state!=='retry')load()
   if(window.AudioContext)try{
    sound??=new AudioContext()
    resuming=sound.state==='running'?null:sound.resume().catch(()=>{})
    bus=sound.createGain();bus.connect(sound.destination)
   }catch{bus=null}
  }
  return turn
 }
 const delay=ms=>new Promise(end=>{waiter=end;finish=setTimeout(()=>{waiter=null;end()},ms)})

 async function say(id,key){
  const script=lines[key]||speech[key]||(await texts)[key]
  if(id!==turn)return
  caption.textContent=script||'';caption.hidden=!script
  let record
  if(sound&&bus)try{
   const [speechClip]=await Promise.all([recording(key),resuming])
   record=speechClip
  }catch{if(id===turn)toast('음성을 불러오지 못해 자막으로 안내합니다.')}
  if(id!==turn)return
  if(record&&sound.state==='running'){
   const audio=source=sound.createBufferSource()
   audio.buffer=record.audio;audio.connect(bus)
   let attached=false,accent=emphasis[key]
   const draw=elapsed=>{
    if(id!==turn)return
    if(host){
     if(!attached){host.__api.actLine(performanceLine(key,record));attached=true}
     host.__lipT=elapsed
     if(accent&&!reduced.matches&&record.audio.duration>3.5&&host.__lipT>=record.audio.duration*accent[0]){
      action={...action,move:accent[1],yaw:accent[2]};accent=null
      direct(id)
     }
    }
   }
   audio.start()
   stopClock=speechClock(sound,draw)
   await new Promise(end=>{waiter=end;audio.onended=end})
   if(id!==turn)return
   source=null;audio.disconnect();host?.__api.actLine(null);stopClock?.();stopClock=null
  }else await new Promise(end=>{waiter=end;finish=setTimeout(end,Math.max(3100,(script?.length||0)*125))})
  if(id===turn){waiter=null;caption.hidden=true}
 }
 const captionTime=cue=>Math.max(3100,(lines[cue.key]?.length||0)*125)
 async function read(choice,party){
  const id=start()
  mode='sale'
  const program=writer.script(choice,party)
  studio.run(program)
  lighting.attach(host)
  const current=()=>turn===id
  const complete=()=>{
   if(!current())return
   stopAir=null
   caption.hidden=true
   eyes.reset();host?.__api.actLine(null)
   studio.ready()
   action={move:'UAL_Idle_Loop',yaw:0};direct(id)
  }
  let attached=null,accent=null,side=0,expressionKey
  function frameCut(cue,i){
   studio.cut(cue,i)
   eyes.reset()
   side=0
   action=cue
   accent=emphasis[cue.key]
   if(!reduced.matches&&cue.shot==='host'){
    action={...cue,move:'UAL_Idle_Loop',yaw:0}
    accent=null
   }else if(cue.key==='handoff'){
    action={...cue,move:'agree',yaw:0}
   }else if(!reduced.matches&&cue.shot==='product'){
    const plate=$('airPlate').getBoundingClientRect(),frame=actor.getBoundingClientRect()
    const delta=plate.left+plate.width/2-frame.left-frame.width/2
    if(plate.width&&frame.width&&Math.abs(delta)>24){
     side=Math.sign(delta)
     action={...cue,move:side<0?'offer-left':'offer',yaw:side*.32}
     accent=[.53,'agree',side*.10]
    }
   }
   caption.textContent=lines[cue.key]
   caption.hidden=false
  }
  // Resume audio in the click handler. Do not gate the first sentence on 3D.
  if(bus)await resuming
  if(!current())return
  if(!bus||sound.state!=='running'){
   for(const [i,cue] of program.cuts.entries()){
    if(!current())return
    frameCut(cue,i)
    direct(id)
    await delay(captionTime(cue))
   }
   complete()
   return
  }
  stopAir=airTrack(sound,bus,program.cuts,recording,captionTime,(i,record,elapsed,changed)=>{
   if(!current())return
   const cue=program.cuts[i]
   if(changed){
    frameCut(cue,i)
    if(!record)toast('음성을 불러오지 못해 자막으로 안내합니다.')
    direct(id)
    attached=null
   }
   if(!host)return
   if(attached!==host){
    const line=performanceLine(cue.key,record)
    expressionKey=line?.fitted?cue.key:null
    host.__api.actLine(line)
    attached=host
   }
   if(!record)return
   host.__lipT=elapsed
   if(!reduced.matches)eyes.follow(host,elapsed,record.audio.duration,side,expressionKey)
   if(accent&&!reduced.matches&&record.audio.duration>3.5&&elapsed>=record.audio.duration*accent[0]){
    action={...action,move:accent[1],yaw:accent[2]};accent=null
    direct(id)
   }
  },complete)
  if(host&&!dataSaver){
   const moves=program.cuts.flatMap(c=>{
    if(!reduced.matches&&c.shot==='host')return []
    if(c.key==='handoff')return ['agree','farewell']
    if(!reduced.matches&&c.shot==='product')return ['offer-left','offer','agree']
    return [c.move,emphasis[c.key]?.[1]]
   })
   prepareMoves(host,moves,current)
  }
 }
 async function perform(show){
  const id=start()
  mode='dance'
  studio.dance(show)
  effects(!show.solo)
  const total=show.steps.reduce((n,x)=>n+x.ms,0)
  const until=performance.now()+97000
  if(!show.solo&&!show.scripted){
   action={move:'wonder'};direct(id);await say(id,'rhythm')
  }
  while(!host&&id===turn&&localStage&&node.dataset.state!=='offline'&&performance.now()<until)await delay(250)
  if(turn!==id)return
  if(!host){toast('배우 무대를 연결할 수 없습니다. 쇼핑 방송은 음성으로 들을 수 있어요.');reset();return}
  let elapsed=0
  for(const [index,step] of show.steps.entries()){
   action=step
   await direct(id)
   if(turn!==id)return
   const startTime=performance.now()
   const music=!show.solo&&(!show.scripted||/^(moonwalk|breakdance|charleston|salsa|ballet)/.test(step.move))
   stopMusic=music?score(sound,bus,step.move,step.ms):()=>{}
   let last=-1
   function advance(t){
    if(id!==turn)return
    const ms=elapsed+Math.max(0,t-startTime)
    const section=Math.floor((ms-elapsed)/4000)
    if(last!==section){
     if(!reduced.matches&&!show.solo){
      studio.shot(section===0&&step.cut?step.cut:['wide','side','wide','floor'][section%4])
      camera.direct((step.yaw||0)+[0,.31,.1,-.21][section%4])
     }
     last=section
    }
    studio.progress(ms,total,show.scripted?(index+1)+' / '+show.steps.length:null)
    beat=requestAnimationFrame(advance)
   }
   advance(startTime)
   await delay(step.ms)
   if(turn!==id)return
   cancelAnimationFrame(beat);stopMusic();stopMusic=null;elapsed+=step.ms
  }
  if(show.solo||show.scripted){reset();return}
  studio.progress(total,total)
  action={move:'bow'};direct(id)
  await say(id,'encore')
  if(id===turn)reset()
 }
 studio.controls({perform,read,end:reset})
 talk.onclick=()=>mode==='sale'?reset():read()
 dance.onclick=()=>mode==='dance'?reset():perform(studio.current())
 function activate(){
  if(!visible||paused)return
  if(host)direct(turn)
  else if(!navigator.connection?.saveData&&!['offline','retry'].includes(node.dataset.state))load()
 }
 return {
  camera,read,
  travel(value){
   if(!!travel===value)return 0
   if(value)quiet()
   travel=value?take():false
   if(!paused&&visible&&host)direct(turn)
   return travel?.hold||0
  },
  async guide(key,audible,why,product){
   if(!visible||paused||mode==='dance'||mode==='sale')return
   const id=start(audible)
   mode='guide'
   action=writer.respond(key,why,product)
   if(audible&&bus){
    recording(action.key).catch(()=>{})
   }
   direct(id)
   await say(id,action.key)
   if(id===turn)reset()
  },
  silence:reset,
  onAir:()=>mode==='dance'||mode==='sale',
  visible(v){
   if(visible===v)return
   visible=v
   if(!v)reset()
   awake();activate()
  },
  pause(v){
   paused=v
   if(v&&!host&&localStage&&!navigator.connection?.saveData)load()
   if(v)reset()
   awake();activate()
  }
 }
}
