import {supported} from '../commerce/portions.js?v=ep67'
import {culinarySet} from './pavilion.js?v=ep67'
import {modelTag,mountModels,pointModel} from '../ui/objects.js?v=ep67'
import {dishes} from './director.js?v=core61'
import {programme} from './repertoire.js?v=face63'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function broadcast({article,shop,view,serve}){
 const stage=$('stage'),selector=$('showSelect'),air=$('airSale'),tabs=$('airTabs'),song=$('song')
 const room=culinarySet(stage,$('airPlate'))
 const options=article.map(p=>p.short)
 let frame,program,spinning=false,perform,read
 const shows=programme.flatMap(([,items])=>items)
 for(const [label,items] of programme){
  const group=document.createElement('optgroup')
  group.label=label
  for(const item of items)group.append(new Option(item.label,item.id))
  selector.append(group)
 }
 function current(){return shows[selector.selectedIndex]||shows[0]}
 selector.onchange=()=>perform(current())
 for(const i of [1,0,2]){
  const btn=document.createElement('button')
  btn.type='button';btn.textContent=options[i];btn.dataset.dish=dishes[i]
  btn.onclick=()=>read(dishes[i]);tabs.append(btn)
 }
 const party=document.createElement('div')
 party.id='party';party.setAttribute('role','group');party.setAttribute('aria-label','식사 인원별 메뉴 추천')
 party.hidden=true
 tabs.after(party)
 function chooseParty(value){
  party.hidden=!value;tabs.hidden=value
 }
 for(const [n,label] of ['전체','혼밥 추천','둘이 먹을 때'].entries()){
  const b=document.createElement('button')
  b.textContent=label;b.type='button';b.dataset.people=n
  b.onclick=()=>n?read(null,n):chooseParty(false)
  party.append(b)
 }
 $('replay').onclick=()=>read(article[program.index].sku)
 const canServe=()=>serve&&supported(article[program.index])
 $('airBuy').onclick=()=>canServe()?serve():shop.detail(program.index)
 function shot(name){
  stage.dataset.shot=name
  view(name)
 }
 function cut(cue,i){
  cancelAnimationFrame(frame)
  shot(cue.shot)
  if(cue.key==='share')chooseParty(true)
  $('airIndex').textContent=(i+1)+' / '+program.cuts.length
  const plate=$('airPlate').querySelector('canvas')
  if(!plate||!spinning||reduced.matches)return
  const start=performance.now()
  const angle=[-.52,.58,-.35,.22],tilt=[.77,.54,.86,.74]
  const j=Math.max(i-1,0)
  function turn(now){
   const k=Math.max(0,Math.min(1,(now-start)/1500)),v=k*k*(3-2*k)
   pointModel(plate,angle[j]+(angle[i]-angle[j])*v,tilt[j]+(tilt[i]-tilt[j])*v)
   if(k<1)frame=requestAnimationFrame(turn)
  }
  frame=requestAnimationFrame(turn)
 }
 $('airPlate').addEventListener('pointerdown',()=>{cancelAnimationFrame(frame);spinning=false})
 function run(next){
  program=next;spinning=true;chooseParty(false)
  const p=article[next.index]
  $('airBuy').disabled=!p.available
  $('airBuy').firstChild.nodeValue=!p.available?'판매 준비 중 ':canServe()?'나눠 담기 ':'구매처 보기 '
  stage.dataset.program='sale'
  $('listen').setAttribute('aria-pressed','true')
  air.hidden=false;$('saleControls').hidden=false;$('replay').hidden=true
  $('airPlate').innerHTML=modelTag(next.id,next.name+' 입체 미리보기')
  mountModels($('airPlate'))
  room.enter(next.id)
  $('airName').textContent=next.name
  $('airPack').textContent=p.size+p.unit+(p.example?' · 예시 ':' · ')+p.price.toLocaleString('ko-KR')+'원'
  for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.dish===next.id))
 }
 function dance(show){
  stage.dataset.program='show'
  $('dance').setAttribute('aria-pressed','true')
  $('dance').querySelector('span').textContent='공연 정지'
  $('dance').setAttribute('aria-label','공연 정지')
  $('solo').textContent='정지'
  song.hidden=false
  song.querySelector('span').textContent='공연 준비 중'
  song.querySelector('b').textContent=show.label
  shot('wide')
 }
 function progress(ms,total,act){
  song.querySelector('span').textContent=(act||'MXCM')+'  /  '+Math.max(0,Math.ceil((total-ms)/1000))+'초'
  song.querySelector('i').style.transform='scaleX('+Math.min(ms/total,1)+')'
 }
 function idle(){
  cancelAnimationFrame(frame)
  air.hidden=song.hidden=$('saleControls').hidden=true
  $('airPlate').replaceChildren()
  $('listen').setAttribute('aria-pressed','false')
  $('dance').setAttribute('aria-pressed','false')
  $('dance').querySelector('span').textContent=current().label
  $('dance').setAttribute('aria-label',current().label+' 공연 재생')
  $('solo').textContent='춤'
  song.querySelector('i').style.transform='scaleX(0)'
  room.leave()
  delete stage.dataset.program
  shot('street')
 }
 return {host:room.host,current,cut,run,dance,progress,idle,shot,
  ready(){ $('replay').hidden=false },
  controls(actions){
   perform=actions.perform;read=actions.read
   $('endAir').onclick=()=>{actions.end();$('listen').focus({preventScroll:true})}
   idle()
  }
 }
}
