import {supported} from '../commerce/portions.js?v=ep67'
import {catalog} from '../commerce/catalog.js?v=core61'
import {mountModels,afterDraw,pointModel} from '../ui/objects.js?v=core61'
import {broadcastLines} from '../studio/lines.js'
import {createDirector} from '../studio/director.js?v=core61'
import {won} from '../commerce/guide.js?v=core61'

const $=id=>document.getElementById(id)
const film=$('film'),ctx=film.getContext('2d'),dish=$('dish')
const product=document.createElement('canvas'),plate=product.getContext('2d')
const url=new URL(location.href)
let menu=catalog.find(p=>p.sku===url.searchParams.get('sku'))||catalog[1]
let theme=url.searchParams.get('style')==='day'?'day':'evening'
let sequence=[],ready=false,running=false,pos=0,seconds=9,audio,cancel,watchdog
let nextDraw=null
const encoder=window.VideoEncoder&&window.AudioEncoder?await import('./export.js?v=core61').catch(()=>null):null
const precise=encoder&&await encoder.supported()
const formats=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4','video/webm']
const mime=window.MediaRecorder&&film.captureStream&&formats.find(f=>MediaRecorder.isTypeSupported(f))
function text(s,y,size,color,weight=700,width=604){
 ctx.fillStyle=color
 ctx.font=weight+' '+size+'px system-ui, sans-serif'
 ctx.textAlign='center';ctx.fillText(s,360,y,width)
}
function scene(t){
 const night=theme==='evening'
 const ink=night?'#fff4da':'#352118',spot=night?'#ffc074':'#ae421d'
 const light=ctx.createRadialGradient(345,570,60,360,600,746)
 light.addColorStop(0,night?'#995637':'#fff8e9')
 light.addColorStop(1,night?'#170f11':'#f1cba2')
 ctx.fillStyle=light;ctx.fillRect(0,0,720,1280)
 ctx.save()
 ctx.strokeStyle=night?'#ffd3a138':'#84300d30'
 for(let i=0;i<6;i++){
  ctx.beginPath();ctx.ellipse(360,569,303+i*14,312+i*17,t*.1,0,Math.PI*2);ctx.stroke()
 }
 ctx.restore()
 const progress=Math.min(1,t/seconds)
 text('맥스커머스　 /　 '+menu.merchant,97,27,spot)
 text(menu.name,214,77,ink,820)
 const d=690+Math.sin(progress*Math.PI)*126
 ctx.save()
 ctx.translate(360,572)
 ctx.shadowColor='#18070088';ctx.shadowBlur=33;ctx.shadowOffsetY=30
 if(ready)ctx.drawImage(product,-d/2,-d/2,d,d)
 ctx.restore()
 if(!ready)text("한 접시를 차리고 있어요",574,32,spot)
 text(menu.size+menu.unit+'　·　'+(menu.example?'예시 ':'')+won(menu.price),927,37,ink,720)
 const cue=sequence.find(x=>t<x.end)||sequence.at(-1)
 ctx.font='670 33px system-ui'
 const lines=['']
 for(const word of broadcastLines[cue.key].split(' ')){
  const s=(lines.at(-1)+' '+word).trim()
  if(ctx.measureText(s).width>568)lines.push(word)
  else lines[lines.length-1]=s
 }
 const h=lines.length*48+42,top=1044-h/2
 ctx.fillStyle=night?'#fff1c8':'#332217'
 ctx.beginPath();ctx.roundRect(43,top,634,h,44);ctx.fill()
 for(const [i,line] of lines.entries())text(line,top+55+i*48,33,night?'#302217':'#fff4dc',670)
 text(progress>.72?'판매처는 게시물 링크에서 확인하세요':'MC 맥스　 ·　 오늘의 한 접시',1201,26,spot)
 $('meter').style.width=(100*progress)+'%'
}
function control(){
 $('save').disabled=running||!ready||(!mime&&!precise)
 $('play').disabled=!ready
 $('play').textContent=running?'■ 중지':'▶ 미리보기'
 for(const b of document.querySelectorAll('fieldset button'))b.disabled=running
}
function update(){
 url.searchParams.set('sku',menu.sku);url.searchParams.set('style',theme)
 history.replaceState(null,'',url)
 const share=supported(menu)&&menu.available
 $('shop').href='../index.html?'+(share?'episode':'sku')+'='+encodeURIComponent(menu.sku)
 $('shop').textContent=share?'손만두 나눠 담기 ↗':'상품 정보 ↗'
 for(const b of document.querySelectorAll('fieldset button'))b.setAttribute('aria-pressed',String(b.dataset.sku===menu.sku||b.dataset.style===theme))
 sequence=createDirector().script(menu.sku).cuts.slice(1,3).map(({key},i)=>({key,end:(i+1)*5}))
 $('script').textContent=sequence.map(x=>broadcastLines[x.key]).join(' ')
 document.querySelector('textarea').hidden=true
 pos=0;seconds=10
 if(dish.dataset.model!==menu.model){
  ready=false;dish.dataset.model=menu.model
  mountModels(dish.parentElement)
  afterDraw(dish,el=>{
   if(product.width!==el.width||product.height!==el.height){product.width=el.width;product.height=el.height}
   plate.clearRect(0,0,el.width,el.height);plate.drawImage(el,0,0)
   if(!ready){
    clearTimeout(watchdog);ready=true;control()
    $('info').textContent=precise?'720 × 1280 · WebM · 24 fps · 음성 포함':mime?'720 × 1280　·　'+mime.split(/[;/]/)[1].toUpperCase()+'　·　음성 포함':'이 브라우저에서는 미리보기와 링크 공유만 가능합니다.'
   }
   scene(pos)
   nextDraw?.()
  })
  clearTimeout(watchdog)
  watchdog=setTimeout(()=>{if(!ready)$('info').textContent='3D 연결을 확인하고 새로고침해 주세요.'},16000)
 }
 pointModel(dish,-.23,.79)
 control();scene(pos)
}
function download(chunks,type){
 const blob=new Blob(chunks,{type}),a=document.createElement('a')
 if(!blob.size){$('info').textContent='빈 영상입니다. 다시 시도해 주세요.';return}
 a.download='MXCM-'+menu.sku+'-'+theme+(type.includes('mp4')?'.mp4':'.webm')
 a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 $('info').textContent='영상 생성 완료 · '+(blob.size/1048576).toFixed(1)+' MB'
}
async function play(save){
 if(running){cancel?.();return}
 running=true;control();$('info').textContent='내레이션 준비 중'
 let done=false,success=false,rec,frame,stream,out,sources=[]
 function stop(ok=false){
  if(done)return
  done=true;nextDraw?.();success=ok;cancelAnimationFrame(frame)
  for(const s of sources){s.stop();s.disconnect()}
  if(rec&&rec.state!=='inactive')rec.stop()
  stream?.getTracks().forEach(t=>t.stop())
  out?.disconnect()
  running=false;cancel=null;control()
  $('info').textContent=ok?(save?'영상 저장 중':'미리보기 완료'):'중지했습니다.'
 }
 cancel=()=>stop()
 try{
  audio??=new AudioContext()
  await audio.resume()
  const clips=await Promise.all(sequence.map(async x=>{
   const res=await fetch('../studio/voice/'+x.key+'.mp3?v=air58',{credentials:'omit'})
   if(!res.ok)throw Error('voice')
   return audio.decodeAudioData(await res.arrayBuffer())
  }))
  if(done)return
  seconds=.15
  for(const [i,clip] of clips.entries()){sequence[i].start=seconds;seconds+=clip.duration;sequence[i].end=seconds}
  seconds+=.45;pos=0;scene(0)
  if(save&&precise){
   const file=await encoder.encode(film,sequence,clips,seconds,(t,i,count)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{nextDraw=null;reject(Error('3D timeout'))},25000)
    nextDraw=()=>{clearTimeout(timer);nextDraw=null;resolve()}
    pos=t
    $('info').textContent='영상 제작 중 · '+Math.round(100*(i+1)/count)+'% · 창을 유지해 주세요.'
    const spin=pos/seconds*Math.PI*1.1
    pointModel(dish,-.6+spin,.68+.16*Math.sin(spin*1.65))
   }),()=>done)
   if(done)return
   stop(true);download([file],'video/webm');return
  }
  if(save){
   out=audio.createMediaStreamDestination()
   stream=film.captureStream(30)
   stream.addTrack(out.stream.getAudioTracks()[0])
   rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5500000})
   const chunks=[]
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onstop=()=>{if(success)download(chunks,rec.mimeType||mime)}
   rec.onerror=()=>{stop();$('info').textContent='영상 저장을 지원하지 않는 환경입니다.'}
   rec.start()
  }
  const start=audio.currentTime
  for(const [i,clip] of clips.entries()){
   const s=audio.createBufferSource();s.buffer=clip;s.connect(audio.destination)
   if(out)s.connect(out)
   s.start(start+sequence[i].start);sources.push(s)
  }
  $('info').textContent=(save?'녹화 중':'재생 중')+' · '+seconds.toFixed(1)+'초'
  function render(){
   pos=Math.min(seconds,audio.currentTime-start)
   const spin=pos/seconds*Math.PI*1.1
   pointModel(dish,-.6+spin,.68+.16*Math.sin(spin*1.65))
   scene(pos)
   if(pos>=seconds){stop(true);return}
   frame=requestAnimationFrame(render)
  }
  render()
 }catch{stop();$('info').textContent='오디오 또는 영상 준비에 실패했습니다. 연결과 브라우저 지원을 확인하세요.'}
}
$('save').onclick=()=>play(true)
$('play').onclick=()=>play(false)
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel?.()})
for(const item of catalog){
 const b=document.createElement('button')
 b.textContent=item.short;b.dataset.sku=item.sku
 b.onclick=()=>{menu=item;update()};$('items').append(b)
}
for(const b of document.querySelectorAll('[data-style]'))b.onclick=()=>{theme=b.dataset.style;update()}
async function copy(value){
 try{await navigator.clipboard.writeText(value);$('info').textContent='복사했습니다.'}
 catch{const area=document.querySelector('textarea');area.hidden=false;area.value=value;area.select()}
}
$('copy').onclick=()=>copy((menu.example?'[예시 광고] ':'[광고] ')+menu.merchant+' · '+menu.name+'\n'+menu.intro+'\n'+$('shop').href+'\n#맥스커머스 #전통시장')
$('link').onclick=()=>copy(new URL('?sku='+menu.sku+'&style='+theme,location.href).href)
update()
