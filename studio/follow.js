import {gestures} from './lens.js?v=face63'
import {dialogue} from './dialogue.js?v=table66'
const $=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const bound=(n,a,b)=>Math.min(b,Math.max(a,n))
export function follow(host,sync,writer){
 const actor=$('performer'),stage=$('stage'),hit=$('actorHit'),pilot=$('pilot')
 const shop=$('shop'),caption=$('caption')
 const dialogueRow=dialogue(caption,actor,$('frame'))
 const voice=$('voiceToggle'),hide=$('dock')
 let raf,stop,gesture,drag,position,context='',lastKey='',lastAt=0
 let muted=true,running=false,scrollY0=scrollY,until=0
 const paused=()=>document.body.classList.contains('still')
 const hidden=()=>document.body.classList.contains('host-off')
 function move(x,y,h){
  const w=h*.837
  actor.style.height=h+'px'
  actor.style.left=bound(x,w*.31,innerWidth-.31*w)+'px'
  actor.style.top=bound(y,2,innerHeight-h-3)+'px'
 }
 function alignWithCard(item){
  const r=item.getBoundingClientRect()
  if(innerWidth<=610&&item.closest('#products')){
   const plus=item.querySelector('.plus').getBoundingClientRect()
   const size=Math.min(132,innerWidth*.29,r.height-4)
   move(plus.left-size*.23-5,r.top+(r.height-size)*.5,size)
   return
  }
  if(item.closest('#doorways')){
   const height=Math.min(169,innerWidth*.32,r.height*.69)
   const towardsRight=r.left+r.width*.5<innerWidth/2
   move(towardsRight?r.right+5:r.left-5,r.top-6,height)
   return
  }
  const height=bound(innerHeight*.235,132,232)
  const y=r.top-height-7
  move(y>4?r.left+r.width*.5:r.left+r.width*.19,y>4?y:r.top+2,Math.min(height,r.height*.64))
 }
 function place(){
  raf=0
  if(actor.parentElement===shop){
   const box=shop.querySelector('.details .model')?.getBoundingClientRect()
   if(box)move(Math.min(innerWidth-52,box.right-31),box.top,Math.min(190,box.height))
   return
  }
  const rect=stage.getBoundingClientRect()
  const big=stage.classList.contains('big')
  const roam=!big&&rect.top< -Math.min(48,rect.height*.13)
  const w=innerWidth,h=innerHeight
  document.body.classList.toggle('roaming',roam)
  actor.classList.toggle('beside',roam)
  if(drag)return
  if(big){const H=Math.min(h*.87,w*1.34);move(w*.5,(h-H)*.41,H);return}
  if(position){move(...position);return}
  if(!roam&&stage.dataset.program){
   position=null
   const show=stage.dataset.program==='show',portrait=stage.dataset.shot==='host'&&!reduce.matches
   const standing=!show&&!portrait
   const H=Math.min(rect.height*(standing?.84:show?.79:.93),w*(show?1.07:portrait?.55:.82))
   move(w*(show?.5:portrait?.747:.753),rect.top+Math.max(2,rect.height*(standing?.462:show?.42:.425)-H*.5),H)
   return
  }
  if(!roam){
   context=''
   const H=Math.min(rect.height*(w<650?.86:.95),w*.84)
   move(w*(w<650?.735:.697),rect.top+Math.max(1,(rect.height-H)*(w<650?.32:.45)),H)
   return
  }
  const product=$('products').getBoundingClientRect(),quick=$('explore').getBoundingClientRect()
  const atQuick=quick.top<h*.54
  const area=atQuick?quick:product
  context=atQuick?'pick':'aisle'
  const size=bound(h*.252,126,w<650?183:252)
  if(atQuick){move(w*.5,quick.top+7,Math.min(size,w*.36));return}
  if(w<=610&&product.top<size){
   const closest=anchors.filter(a=>a.closest('#products')).sort((a,b)=>{
    const distance=el=>Math.abs(el.getBoundingClientRect().top-h*.39)
    return distance(a)-distance(b)
   })[0]
   alignWithCard(closest)
   return
  }
  move(w*.76,bound(area.top-size-5,8,h-size-68),size)
 }
 function refresh(){if(!raf)raf=requestAnimationFrame(place)}
 const anchors=[...document.querySelectorAll('[data-guide]')]
 function highlight(el){
  for(const entry of anchors)entry.classList.toggle('guided',entry===el)
 }
 function react(key,target,force=false,why='look'){
  if(host.onAir()||hidden()||paused()||document.hidden||(document.querySelector('dialog[open]')&&actor.parentElement!==shop)||drag||!key)return
  if(!force&&lastKey===key&&performance.now()-lastAt<6000)return
  if(running){clearTimeout(stop);running=false;host.travel(false)}
  lastAt=performance.now();lastKey=key
  const item=target?.closest?.('[data-guide]')
  highlight(item)
  if(item)context=item.dataset.guide
  if(item&&!position&&document.body.classList.contains('roaming')){
   alignWithCard(item)
  }
  host.guide(key,!muted,why,item?.dataset.guide)
 }
 function scroll(){
  if(drag||stage.classList.contains('big'))return
  if(Math.abs(scrollY-scrollY0)>1&&position)reset()
  scrollY0=scrollY
  refresh()
  if(host.onAir()){
   const box=stage.getBoundingClientRect()
   if(box.bottom<box.height*.45)host.silence()
  }
  if(paused()||hidden()||reduce.matches||host.onAir())return
  if(!running){running=true;until=performance.now()+host.travel(true);highlight(null)}
  clearTimeout(stop);clearTimeout(gesture)
  stop=setTimeout(()=>{
   running=false;host.travel(false)
   if(!context||drag||position)return
   const focus=anchors.map(el=>({el,r:el.getBoundingClientRect()}))
    .filter(({r})=>r.top<innerHeight*.67&&r.bottom>innerHeight*.31)
    .sort((a,b)=>Math.abs(a.r.top+a.r.height*.5-innerHeight*.5)-Math.abs(b.r.top+b.r.height*.5-innerHeight*.5))[0]
   if(focus&&focus.el.closest('#products'))react(focus.el.dataset.guide,focus.el)
   else react(context)
  },Math.max(360,until-performance.now()))
 }
 addEventListener('scroll',scroll,{passive:true})
 addEventListener('resize',()=>{position=null;refresh()})
 const geometry=new ResizeObserver(refresh)
 geometry.observe(stage)
 geometry.observe(shop)
 new ResizeObserver(()=>{if(shop.open)refresh()}).observe(dialogueRow)
 for(const item of anchors){
  const linger=()=>{clearTimeout(gesture);gesture=setTimeout(()=>react(item.dataset.guide,item),370)}
  item.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')linger()})
  item.addEventListener('pointerleave',()=>clearTimeout(gesture))
  item.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))linger()})
  item.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')linger()})
 }
 document.addEventListener('model-turn',e=>{
  const item=e.target.closest('[data-guide]')
  if(!item)return
  clearTimeout(gesture);react(item.dataset.guide,item,true,'turn')
 })
 $('brandSeal').addEventListener('click',()=>react('seal'))
 function audio(enable){
  muted=!enable
  voice.textContent=enable?'음성 끄기':'음성 켜기'
  voice.setAttribute('aria-pressed',String(enable))
 }
 $('listen').addEventListener('click',()=>audio($('listen').getAttribute('aria-pressed')!=='true'),true)
 voice.onclick=()=>{
  audio(muted)
  if(muted)host.silence()
  else{if(paused())$('freeze').click();react(context||'hello',null,true)}
 }
 hide.onclick=()=>{
  const value=!hidden()
  document.body.classList.toggle('host-off',value)
  hide.textContent=value?'배우 부르기':'배우 숨기기'
  hide.setAttribute('aria-pressed',String(value))
  if(value)host.silence()
  else{position=null;refresh()}
  sync()
 }
 $('showSelect').addEventListener('change',()=>{if(hidden())hide.click()},true)
 $('solo').onclick=()=>$('dance').click()
 for(const id of ['dance','listen','expandScene','showSelect'])$(id).addEventListener('click',()=>{if(hidden())hide.click()},true)
 document.addEventListener('market-handoff',()=>writer.leave())
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&writer.returnToStore()){
   const dish=$('shop').querySelector('.details .model')
   if(dish)react(dish.dataset.model,null,true,'return')
   else react('welcomeBack',null,true)
  }
 })
 const wake=()=>{if(paused())$('freeze').click()}
 const reset=gestures(hit,host.camera,{
  wake,
  movable:()=>actor.parentElement!==shop&&!stage.classList.contains('big'),
  resize(scale,old){
   if(actor.parentElement===shop||stage.classList.contains('big'))return scale
   const rect=actor.getBoundingClientRect()
   const [cx,cy,height]=drag||position||[rect.left+rect.width*.5,rect.top,rect.height]
   const amount=scale*old
   const next=bound(height*amount,Math.min(105,height),Math.min(innerHeight*.88,innerWidth*1.6))
   const ratio=next/height
   const centre=bound(cx,next*.278,innerWidth-next*.278)
   const top=bound(cy-(next-height)*.28,4,innerHeight-next-4)
   position=[centre,top,next]
   if(drag){actor.classList.add('held');drag=position}
   move(...position)
   actor.dataset.height=next.toFixed(0)
   return Math.abs(amount-ratio)<.00001||amount<ratio?1/old:scale/ratio
  },
  begin(){
   clearTimeout(gesture)
   wake()
   if(running){clearTimeout(stop);running=false;host.travel(false)}
   const box=actor.getBoundingClientRect()
   drag=[box.left+box.width*.5,box.top,box.height]
  },
  lift(){actor.classList.add('held')},
  drag(dx,dy){drag[0]+=dx;drag[1]+=dy;position=drag;move(...drag)},
  end(){drag=null;actor.classList.remove('held');refresh()},
  home(){position=null;delete actor.dataset.height;refresh()},
  tap(){
   if(host.onAir())return
   wake()
   if(muted)audio(true)
   if(actor.parentElement===shop)react(shop.querySelector('.details .model')?.dataset.model,null,true)
   else if(!context)$('listen').click()
   else react(context,null,true)
  }
 })
 $('lensReset').onclick=reset
 for(const id of ['listen','expandScene','dock','dance','showSelect']){
  $(id).addEventListener(id==='showSelect'?'change':'click',()=>{if(position)reset()},true)
 }
 // A moveBefore relocation preserves the live WebGPU iframe and animation state.
 function inspect(){
  const product=shop.open&&shop.querySelector('.details .model')
  if(product&&shop.moveBefore){
   if(position)reset()
   if(actor.parentElement!==shop)shop.moveBefore(actor,null)
   sync();place()
   react(product.dataset.model,null,true,'detail')
  }else{
   if(actor.parentElement===shop)document.body.moveBefore(actor,pilot)
   sync();refresh()
  }
 }
 new MutationObserver(inspect).observe($('aisle'),{childList:true})
 shop.addEventListener('close',inspect)
 shop.addEventListener('scroll',refresh,{passive:true})
 inspect()
 place()
 return {refresh,react}
}
