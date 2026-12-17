import {players} from './players.js'
import {soundtrack} from './stage-audio.js'
import {village} from './village.js'
import {webgpu,webgl} from './render.js'

const $=id=>document.getElementById(id)
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x){const t=clamp(x);return t*t*(3-2*t)}
let opening

export function show(){
 opening??=prepare().catch(error=>{opening=null;throw error})
 return opening.then(start=>{if($('theater').open)start()})
}

async function prepare(){
 const manifest=await fetch(new URL('../assets/show.json',import.meta.url))
 if(!manifest.ok)throw Error('Show file missing')
 const {version,route,score}=await manifest.json()
 if(version!==1||score.format!=='lfai-score/0.1'||route.length!==4)throw Error('Invalid show')
 const canvas=$('castCanvas'),dialog=$('theater'),seek=$('seekShow'),play=$('playShow')
 const actors=players(),map=village({pedestrian:true})
 let failed=false,raf=0,enabled=false,playing=false,actor='keeper',index=0,at=0,epoch=0
 const audio=soundtrack(score)
 function lost(){
  failed=true
  pause()
  $('subtitle').textContent='그래픽 연결이 끊겼습니다. 페이지를 다시 열어 주세요.'
  $('showMode').textContent='출력 중지'
 }
 let renderer
 try{renderer=await webgpu(canvas,map,lost,null,actors.capacity)}catch(e){console.warn(e)}
 const engine=renderer?'WebGPU':'WebGL 2'
 renderer??=webgl(canvas,map,lost,actors.capacity)
 if(!renderer)throw Error('No 3D renderer')
 const cueButtons=[...dialog.querySelectorAll('[data-cue]')]
 const actorButtons=[...dialog.querySelectorAll('[data-actor]')]
 const fileInputs=[...dialog.querySelectorAll('[data-track]')]
 const duration=()=>audio.duration(route[index])
 function request(){
  if(!raf&&!failed&&dialog.open&&!document.hidden)raf=requestAnimationFrame(frame)
 }
 function menu(){
  cueButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
  actorButtons.forEach(b=>b.setAttribute('aria-pressed',String(actor===b.dataset.actor)))
  play.textContent=playing?'Ⅱ':'▶'
  play.setAttribute('aria-label',playing?'공연 일시 정지':'공연 재생')
  $('hear').setAttribute('aria-pressed',String(enabled))
  $('hear').querySelector('use').setAttribute('href',enabled?'#sound':'#mute')
  const custom=audio.custom(route[index].motion)
  $('showMode').textContent=engine+' · '+(custom?'내 기기 음원':index===3?'합성 멜로디':'장터 지도')
  seek.max=duration()
 }
 function pause(){
  if(playing)at=Math.min(duration(),audio.time())
  audio.stop()
  playing=false
  menu()
 }
 function start(i,from=0){
  index=i
  at=from
  audio.play(route[index].motion,at)
  playing=true
  menu()
  request()
 }
 function frame(){
  raf=0
  if(!dialog.open||document.hidden||failed)return
  if(playing){
   at=audio.time()
   if(at>=duration()){
    if(index<route.length-1)start(index+1)
    else{pause();at=duration()}
   }
  }
  const cue=route[index],t=clamp(at/duration()),[to,z]=cue.station
  const before=index?route[index-1].station[0]:-5.65
  const span=[.88,.32,.55,.25][index],s=ease(t/span)
  const walk=Math.sin(Math.PI*clamp(t/span))
  const x=before+(to-before)*s
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const beat=at*score.bpm*Math.PI/30
  const turn=.07+Math.sign(to-before)*1.42*walk
  const taste=index===1?ease((t-.34)*5)*(1-ease((t-.69)*5)):0
  const sing=index===3?ease(t*5):0
  const shop=index===2?ease((t-.54)*5):0
  const state={x,z,time:at,turn,walk,stride:Math.abs(x-before)*Math.PI/.38,
   beat,taste,shop,sing,holding:index===1&&t>.32&&t<.52,jaw:audio.jaw(at)}
  const yaw=.12+.085*Math.cos(t*Math.PI),pitch=.16+.22*walk
  const c=Math.cos(yaw),sn=Math.sin(yaw),u=Math.sin(pitch),v=Math.cos(pitch)
  const distance=3.39+walk*1.84+(index===0?1.28*(1-s):0)
  const unit=Math.min(w/(distance*.78),h/distance)
  const m=new Float32Array([c,0,-sn,unit*2/w,-sn*u,v,-c*u,unit*2/h,sn*v,u,c*v,0,
    x,1.09,z,0,at,index===3?.35:0,0,-9])
  const drawn=renderer(w,h,m,actors.frame(actor,state))
  const title=audio.custom(cue.motion)?'내 음원 · '+cue.label:
   cue.captions[Math.min(cue.captions.length-1,Math.floor(t*cue.captions.length))]
  if($('subtitle').textContent!==title)$('subtitle').textContent=title
  $('showInfo').textContent=(index+1)+' / 4　'+cue.label+'　'+at.toFixed(1)+'초'
  seek.value=at
  if(playing||!drawn)request()
 }
 function mute(value){
  enabled=!value
  audio.mute(value)
  menu()
 }
 function unlock(){
  if(!enabled){
   const pos=playing?audio.time():at, cue=index, token=epoch
   audio.resume()?.then(()=>{if(dialog.open&&playing&&cue===index&&token===epoch)start(index,Math.min(pos,duration()))})
  }
  mute(enabled)
 }
 $('hear').hidden=$('mix').hidden=!audio.supported
 $('hear').onclick=unlock
 play.onclick=()=>{
  if(playing)pause()
  else if(at>=duration())start((index+1)%route.length)
  else start(index,at)
 }
 cueButtons.forEach((b,i)=>b.onclick=()=>start(i))
 actorButtons.forEach(b=>b.onclick=()=>{actor=b.dataset.actor;menu();request()})
 seek.oninput=()=>{
  pause()
  at=Number(seek.value)
  request()
 }
 function mixer(open){
  if(open)pause()
  $('tracks').hidden=!open
  $('mix').setAttribute('aria-expanded',String(open))
 }
 $('mix').onclick=()=>mixer($('tracks').hidden)
 for(const input of fileInputs)input.onchange=async()=>{
  const file=input.files[0],motion=input.dataset.track
  if(!file)return
  const token=++epoch
  $('trackMsg').textContent='음원을 확인하고 있습니다.'
  try{
   await audio.resume()
   await audio.load(motion,file,()=>epoch===token)
   if(token!==epoch||!dialog.open)return
   mute(false)
   mixer(false)
   $('trackMsg').textContent=''
   start(route.findIndex(cue=>cue.motion===motion))
  }catch(e){
   $('trackMsg').textContent=e.name==='EncodingError'?'재생할 수 없는 음원입니다.':e.message
   input.value=''
  }
 }
 function clear(){
  epoch++
  for(const input of fileInputs)input.value=''
  $('trackMsg').textContent=''
  audio.clear()
  mixer(false)
 }
 $('clearTracks').onclick=()=>{clear();start(index)}
 dialog.addEventListener('close',()=>{
  pause()
  clear()
  cancelAnimationFrame(raf);raf=0
 })
 document.addEventListener('visibilitychange',()=>{if(dialog.open){if(document.hidden)pause();else request()}})
 new ResizeObserver(request).observe(canvas)
 return ()=>{
  if(failed)return lost()
  mute(true)
  actor='keeper'
  start(0)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){pause();at=2.8;request()}
 }
}
