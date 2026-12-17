import {pose} from './scene-motion.js'
import {players} from './players.js'
import {soundtrack} from './stage-audio.js'
import {village} from './village.js'
import {webgpu,webgl} from './render.js'

const $=id=>document.getElementById(id)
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
  const cue=route[index],w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const {m,state,caption}=pose(route,score,index,at,duration(),w,h,audio.jaw(at))
  const drawn=renderer(w,h,m,actors.frame(actor,state))
  const title=audio.custom(cue.motion)?'내 음원 · '+cue.label:caption
  if($('subtitle').textContent!==title)$('subtitle').textContent=title
  $('showDish').hidden=index!==3||at<duration()*.72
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
  $('showDish').hidden=true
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
