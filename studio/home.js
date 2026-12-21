import {mountShop,article} from '../parcel/shop.js?v=2'
import {actorStage} from './actor.js?v=park1'
import {illuminate} from './lights.js'

const $=id=>document.getElementById(id)
const icon=k=>'<svg aria-hidden="true"><use href="#i-'+k+'"/></svg>'
const won=n=>n.toLocaleString('ko-KR')
const shelf=$('products'),stage=$('stage'),drawer=$('directory')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let running=!reduced.matches,onScreen=true,toastTimer,light,host
function toast(msg){
 clearTimeout(toastTimer)
 $('toast').textContent=msg
 $('toast').hidden=false
 toastTimer=setTimeout(()=>$('toast').hidden=true,2200)
}
function active(){return onScreen&&!document.hidden&&!document.querySelector('dialog[open]')}
function sync(){
 const visible=active()
 host?.visible(visible)
 light?.play(visible&&running)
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
 stage.classList.toggle('big',value)
 const b=$('expandScene')
 b.innerHTML=icon(value?'back':'full')
 b.title=value?'원래 크기로':'무대 크게 보기'
 b.setAttribute('aria-label',b.title)
 for(const n of document.querySelectorAll('.mast,footer,.market,.spaces'))n.inert=value
 b.focus({preventScroll:true})
}
$('expandScene').onclick=()=>fit(!stage.classList.contains('big'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('big'))fit(false)})

shelf.innerHTML=[1,0,2].map(i=>{
 const p=article[i],name=['시장 쌀떡볶이','손만두','장터 소고기국'][i]
 return '<div class="item"><button class="food" data-show="'+i+'"><img src="assets/'+p.image+'.webp" alt=""><span><small>'+p.merchant+' · '+p.size+p.unit+'</small><strong>'+name+'</strong><b>'+won(p.price)+'<span>원</span></b></span></button>'+
 '<button class="plus" aria-label="'+name+' 한 '+p.pack+' 담기" data-put="'+i+'">'+icon('plus')+'</button></div>'
}).join('')
function refresh(qty,count,total){
 for(const button of shelf.querySelectorAll('[data-put]')){
  const n=qty[button.dataset.put]
  button.innerHTML=n?String(n):icon('plus')
  button.classList.toggle('chosen',!!n)
  button.title=n?'현재 '+n+'개 · 하나 더 담기':'하나 담기'
 }
 $('toBag').classList.toggle('full',!!count)
 $('toBag').querySelector('span').textContent=count?'장바구니 '+count+'개 · '+won(total)+'원':'장바구니 보기'
}
const shop=mountShop(sync,()=>location.assign('parcel/?start=studio'),refresh)
$('basket').onclick=$('toBag').onclick=shop.cart
for(const b of document.querySelectorAll('[data-catalog]')){
 b.onclick=()=>{if(drawer.open)drawer.close();shop.open()}
}
shelf.onclick=e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 if(btn.hasAttribute('data-show'))shop.detail(Number(btn.dataset.show))
 else{
  const id=Number(btn.dataset.put),old=btn.textContent
  toast(shop.put(id))
  if(reduced.matches||btn.textContent===old)return
  const img=btn.closest('.item').querySelector('img')
  const box=img.getBoundingClientRect(),target=$('basket').getBoundingClientRect()
  const flight=img.cloneNode()
  flight.style.cssText='position:fixed;left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px;pointer-events:none;z-index:6;object-fit:cover;border-radius:50%'
  document.body.append(flight)
  const dx=target.left+target.width/2-box.left-box.width/2,dy=target.top+target.height/2-box.top-box.height/2
  const move=flight.animate([{transform:'scale(.93)'},{transform:'translate('+(dx*.3)+'px,'+(dy*.56-42)+'px) scale(.65)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.15)',opacity:0}],{duration:620,easing:'ease-in'})
  move.finished.finally(()=>flight.remove())
 }
}
$('all').onclick=$('menuBtn').onclick=()=>{drawer.showModal();sync()}
$('dismiss').onclick=()=>drawer.close()
drawer.onclose=sync
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{
 const r=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
})
shop.fromLink()
host=actorStage({toast,unpause:()=>{if(!running)motion(true)},effects:v=>light?.concert(v)})
motion(running)
illuminate($('night'),mode=>{
 $('engine').textContent=mode
 $('engine').classList.toggle('gpu',mode==='WebGPU')
}).then(l=>{light=l;sync()})
