import {episode} from '../commerce/episode.js?v=ep67'
import {counter} from '../commerce/counter.js?v=core61'
import {createDirector} from './director.js?v=core61'
import {broadcast} from './broadcast.js?v=ep67'
import {mountModels,models,modelTag,playObjects} from '../ui/objects.js?v=ep67'
import {district} from './district.js?v=set64'
import {follow} from './follow.js?v=table66'
import {navigation} from '../ui/navigation.js?v=street60'
import {mountShop,article} from '../parcel/shop.js?v=ep67'
import {actorStage} from './actor.js?v=room65'
import {illuminate} from './lights.js'

const $=id=>document.getElementById(id)
const icon=k=>'<svg aria-hidden="true"><use href="#i-'+k+'"/></svg>'
const won=n=>n.toLocaleString('ko-KR')
const shelf=$('products'),stage=$('stage')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let running=!reduced.matches,onScreen=true,toastTimer,light,host,town,guide
function toast(msg){
 clearTimeout(toastTimer)
 $('toast').textContent=msg
 $('toast').hidden=false
 toastTimer=setTimeout(()=>$('toast').hidden=true,2200)
}
function active(){return !document.hidden&&!document.querySelector('dialog[open]')}
function sync(){
 const visible=active()
 const detail=$('shop').open&&$('aisle').querySelector('.details')
 host?.visible((visible||!!detail&&!document.hidden)&&!document.body.classList.contains('host-off'))
 town?.play(visible&&onScreen&&running)
 playObjects(running)
 document.body.classList.toggle('still',!running)
 light?.play(visible&&onScreen&&running)
 if(!visible)$('toast').hidden=true
}
function motion(value){
 running=value
 const b=$('freeze')
 b.innerHTML=icon(running?'pause':'play')
 b.title=running?'무대 정지':'무대 재생'
 b.setAttribute('aria-label',b.title)
 host?.pause(!running)
 sync()
}
document.addEventListener('visibilitychange',sync)
addEventListener('pageshow',sync)
new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;sync()},{threshold:.05}).observe(stage)
reduced.addEventListener('change',()=>motion(!reduced.matches))
$('freeze').onclick=()=>motion(!running)
function fit(value){
 if(stage.dataset.program==='sale')host?.silence()
 stage.classList.toggle('big',value)
 guide?.refresh()
 const b=$('expandScene')
 b.innerHTML=icon(value?'back':'full')
 b.title=value?'원래 크기로':'무대 크게 보기'
 b.setAttribute('aria-label',b.title)
 for(const n of document.querySelectorAll('.mx-top,footer,.market,#explore'))n.inert=value
 b.focus({preventScroll:true})
}
$('expandScene').onclick=()=>fit(!stage.classList.contains('big'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(host?.onAir())host.silence();else if(stage.classList.contains('big'))fit(false)}})

shelf.innerHTML=[1,0,2,...article.slice(3).map((_,i)=>i+3)].map(i=>{
 const p=article[i],name=p.short
 return '<div class="item" data-guide="'+p.model+'"><button class="food" data-show="'+i+'">' +modelTag(p.model,name)+'<span><small>'+p.merchant+' · '+p.size+p.unit+'</small><strong>'+name+'</strong><b>'+won(p.price)+'<span>원</span></b><span class="buyPrompt">'+(p.available?'구매처 보기 ↗':'판매 준비 중')+'</span></span></button>'+
 '<button class="plus" aria-label="'+name+' 한 '+p.pack+' 담기" data-put="'+i+'">'+icon('plus')+'</button></div>'
}).join('')
for(const b of shelf.querySelectorAll('[data-put]'))b.disabled=!article[b.dataset.put].available
if(!article.some(p=>p.example))document.querySelector('.marketNote').textContent='실제 가격과 배송 조건은 판매처에서 확인해 주세요.'
const writer=createDirector()
function refresh(qty,count,total){
 writer.basket(qty)
 for(const button of shelf.querySelectorAll('[data-put]')){
  const n=qty[button.dataset.put]
  button.innerHTML=n?String(n):icon('plus')
  button.classList.toggle('chosen',!!n)
  button.title=n?'현재 '+n+'개 · 하나 더 담기':'하나 담기'
 }
 $('toBag').classList.toggle('full',!!count)
 $('toBag').querySelector('span').textContent=count?'장바구니 '+count+'개 · '+won(total)+'원':'장바구니 보기'
}
mountModels()
const shop=mountShop(sync,()=>location.assign('parcel/?start=studio'),refresh)
$('basket').onclick=$('toBag').onclick=shop.cart
navigation(shop,sync)
shelf.onclick=e=>{
 const btn=e.target.closest('button')
 if(!btn||!shelf.contains(btn))return
 if(btn.hasAttribute('data-show'))shop.detail(Number(btn.dataset.show))
 else{
  const id=Number(btn.dataset.put),old=btn.textContent
  toast(shop.put(id))
  if(btn.textContent===old)return
  guide.react('put',btn)
  if(reduced.matches)return
  const img=btn.closest('.item').querySelector('.model')
  const box=img.getBoundingClientRect(),target=$('basket').getBoundingClientRect()
  const flight=img.cloneNode()
  flight.style.cssText='position:fixed;left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px;pointer-events:none;z-index:6;object-fit:cover;border-radius:50%'
  document.body.append(flight);mountModels(document.body)
  const dx=target.left+target.width/2-box.left-box.width/2,dy=target.top+target.height/2-box.top-box.height/2
  const move=flight.animate([{transform:'scale(.93)'},{transform:'translate('+(dx*.3)+'px,'+(dy*.56-42)+'px) scale(.65)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.15)',opacity:0}],{duration:620,easing:'ease-in'})
  move.finished.finally(()=>flight.remove())
 }
}
shop.fromLink()
let serve
const studio=broadcast({article,shop,serve:()=>serve?.(),view(name){town?.shot(name);guide?.refresh()}})
host=actorStage({toast,writer,studio,unpause:()=>{if(!running)motion(true)},effects:v=>light?.concert(v)})
guide=follow(host,sync,writer)
counter(shop,host)
serve=episode(shop,sync)
district($('district')).then(view=>{town=view;town?.shot(stage.dataset.shot);sync()})
motion(running)
if(new URLSearchParams(location.search).get("view")==="actor")fit(true)
illuminate($('night'),mode=>{
 $('engine').textContent=mode
 $('engine').classList.toggle('gpu',mode==='WebGPU')
}).then(l=>{light=l;sync()})
