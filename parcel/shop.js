import {modelTag,mountModels,models} from '../ui/objects.js'
// Only the approved public catalogue and demonstration amounts reach this tab.
import {products} from '../ui/content.js'
import {orders} from './packing.js'

export const article=orders.map((row,i)=>({
 ...row, merchant:products[i][0], name:products[i][1], intro:products[i][2],
 details:products[i][3], sku:['RICE-02','MANDU-06','SOUP-01'][i],
 price:[8500,12900,9600][i]
}))
const won=x=>x.toLocaleString('ko-KR')+'원'
const $=s=>document.getElementById(s)
const button=(cmd,title,cl='')=>'<button class="'+cl+'" data-shop="'+cmd+'">'+title+'</button>'
const deepLink=p=>new URL('?sku='+p.sku,base).href
const base=new URL('../',import.meta.url)
const product=p=>modelTag(models[article.indexOf(p)],p.name)
const unit=p=>p.size+p.unit+' 한 '+(p.pack==='봉'?'봉지':'팩')
const row=(s,a)=>'<div class="bill"><span>'+s+'</span><b>'+a+'</b></div>'
const method=id=>id==='popup'?'백화점 팝업 수령':'새벽배송'

export function mountShop(overlay,film,update=()=>{}){
 const modal=$('shop'),aisle=$('aisle'),qty=article.map(()=>0),hearts=new Set()
 let page='list',selected=1,pick='delivery',last,source,onlySaved=false
 const count=()=>qty.reduce((a,b)=>a+b,0)
 const total=()=>qty.reduce((a,n,i)=>a+n*article[i].price,0)
 const heart=i=>button('star'+i,hearts.has(i)?'♥ 찜 해제':'♡ 찜하기','heart')
 // Only synthetic quantities and validated choices cross the two pages in this tab.
 const storageKey='mxcm-demo-basket-v2'
 const recordKey='mxcm-demo-receipt-v1'
 const validSource=value=>['박씨','만두 대장'].flatMap(actor=>['popup','delivery'].map(id=>actor+' · '+method(id))).find(title=>title===value)
 const valid=q=>Array.isArray(q)&&q.length===article.length&&q.every(n=>Number.isInteger(n)&&n>=0&&n<=12)
 function restore(){
  try{
   const data=JSON.parse(sessionStorage.getItem(storageKey))
   if(!data||!valid(data.items))return
   data.items.forEach((n,i)=>qty[i]=n)
   pick=data.pick==='popup'?'popup':'delivery'
   hearts.clear()
   for(const i of article.keys())if(data.hearts?.includes(i))hearts.add(i)
   source=validSource(data.source)
   last=undefined
   const receipt=JSON.parse(sessionStorage.getItem(recordKey))
   if(receipt&&valid(receipt.qty)&&receipt.qty.some(Boolean)&&['delivery','popup'].includes(receipt.route)){
    const {qty,route}=receipt
    last={qty,route,price:qty.reduce((sum,n,i)=>sum+n*article[i].price,0),show:qty[1]?validSource(receipt.show):undefined,
      cancelled:receipt.cancelled===true,done:receipt.cancelled!==true&&receipt.done===true}
   }
  }catch{}
 }
 function badge(){
  try{sessionStorage.setItem(storageKey,JSON.stringify({items:qty,hearts:[...hearts],pick,source}))}catch{}
  if(last)try{sessionStorage.setItem(recordKey,JSON.stringify(last))}catch{}
  update(qty.slice(),count(),total())
  $('count').textContent=count()
  $('count').hidden=!count()
  $('basket').setAttribute('aria-label','장보기 · 장바구니 '+count()+'개')
 }
 function item(i){
  const p=article[i]
  return '<article>'+button('see'+i,product(p)+'<small>'+p.merchant+' · '+unit(p)+'</small><strong>'+p.name+'</strong><b>'+won(p.price)+'</b>','foodTile')+
   '<div class="tileActions">'+heart(i)+button('add'+i,qty[i]?'+ 담기 ('+qty[i]+')':'+ 담기')+'</div></article>'
 }
 function line(i,edit=false,amount=qty[i]){
  const p=article[i]
  return '<div class="foodRow">'+product(p)+'<div><strong>'+p.name+'</strong><p>'+p.size*amount+p.unit+' · '+amount+p.pack+' · '+won(p.price*amount)+'</p></div>'+
   (edit?'<div class="edit"><button aria-label="'+p.name+' 수량 줄이기" data-shop="sub'+i+'">−</button><b>'+amount+'</b><button aria-label="'+p.name+' 수량 늘리기" data-shop="add'+i+'">＋</button></div>':'')+'</div>'
 }
 function summary(q,price,route){
  return q.map((v,i)=>v?line(i,false,v):'').join('')+row('받는 방법',method(route))+row('상품 합계',won(price))+row('배송·수령비','0원')+row('체험 합계',won(price))
 }
 function render(dest,msg=''){
  const changing=page!==dest,prev=document.activeElement?.dataset.shop
  page=dest
  const p=article[selected]
  const cart=button('cart','장바구니 · '+count(),'secondary')
  const list=button('list','상품 목록')
  const recent=last?button('last','최근 체험 주문'):''
  let out=''
  $('shopTitle').textContent={list:'시장 장보기',detail:p.name,cart:'장바구니',check:'주문 확인',last:'체험 주문 내역'}[page]
  if(page==='list'){
   out='<div class="shopActions">'+button('filter',onlySaved?'전체 메뉴':'찜한 메뉴 · '+hearts.size)+recent+cart+'</div>'
   out+='<div class="tiles">'+article.map((_,i)=>!onlySaved||hearts.has(i)?item(i):'').join('')+'</div>'
   if(onlySaved&&!hearts.size)out+='<p>아직 찜한 상품이 없습니다.</p>'
   out+='<div class="shopActions">'+button('play','손만두 광고 연출하기')+'<a href="'+base+'company.html#contact">입점·제휴 문의 ↗</a></div>'
  }else if(page==='detail'){
   out='<div class="details">'+product(p)+'<div><small>'+p.merchant+' · '+p.sku+'</small><h3>'+unit(p)+' · '+won(p.price)+'</h3><p>'+p.intro+'</p><p>'+p.details+'</p><div class="tileActions">'+heart(selected)+button('copy','상품 링크 복사')+'<a href="'+base+'company.html?dish='+p.sku+'#serving">3D 보기</a>'+'</div>'+'</div></div>'+
    '<div class="shopActions">'+list+cart+button('add'+selected,'담기'+(qty[selected]?' ('+qty[selected]+')':''),'primary')+'</div>'
  }else if(page==='cart'){
   out+=qty.map((n,i)=>n?line(i,true):'').join('')||'<p>장바구니가 비었습니다. 오늘의 시장 메뉴를 담아 보세요.</p>'
   if(count())out+=row('상품 합계',won(total()))
   out+='<div class="shopActions">'+list+recent+(count()?button('check','주문 체험','primary'):'')+'</div>'
  }else if(page==='check'){
   out='<div class="shopActions">'+['delivery','popup'].map(x=>button(x,(pick===x?'✓ ':'')+method(x),pick===x?'secondary':'')).join('')+'</div>'+summary(qty,total(),pick)
   if(source&&qty[1])out+='<p>선택한 공연 · '+source+' / 손만두 12개 기획</p>'
   out+='<div class="shopActions">'+cart+button('place','모의 주문 확정','primary')+'</div>'
  }else if(page==='last'&&last){
   out='<h3>'+(last.cancelled?'주문 취소':last.done?'수령 완료':'접수 완료')+' · 가상 주문</h3>'+summary(last.qty,last.price,last.route)
   if(last.show)out+='<p>손만두 광고 시안 · '+last.show+'</p>'
   out+='<div class="shopActions">'+list+(!last.done&&!last.cancelled?button('cancel','주문 취소')+button('done','수령 완료 체험','primary'):button('again','다시 담기','secondary'))+'</div>'
  }
  aisle.innerHTML=out;mountModels(aisle)
  $('shopStatus').textContent=msg
  badge()
  const focus=prev&&aisle.querySelector('[data-shop="'+prev+'"]')
  if(changing||!focus){$('shopTitle').focus({preventScroll:true});if(changing)modal.scrollTop=0}
  else focus.focus({preventScroll:true})
 }
 function add(i,n){
  if(qty[i]+n>12)return '한 메뉴당 최대 열두 봉 또는 열두 팩까지 담을 수 있어요.'
  qty[i]+=n
  return article[i].name+' '+qty[i]+article[i].pack+' · 장바구니 '+won(total())
 }
 aisle.onclick=e=>{
  const c=e.target.closest('button')?.dataset.shop
  if(!c)return
  let dest=page,msg=''
  if(c==='play'){modal.addEventListener('close',film,{once:true});modal.close();return}
  if(c==='copy'){
   const url=deepLink(article[selected])
   const report=text=>{if(page==='detail'&&url===deepLink(article[selected]))$('shopStatus').textContent=text}
   if(!navigator.clipboard){report(url);return}
   navigator.clipboard.writeText(url).then(()=>report('상품 링크를 복사했습니다.'),()=>report(url))
   return
  }
  if(c==='filter')onlySaved=!onlySaved
  if(c==='list')onlySaved=false
  if(['cart','list','last','check'].includes(c))dest=c
  if(['popup','delivery'].includes(c))pick=c
  const i=Number(c.slice(-1))
  if(c.startsWith('star'))hearts.has(i)?hearts.delete(i):hearts.add(i)
  if(c.startsWith('add'))msg=add(i,1)
  if(c.startsWith('sub')&&qty[i]){qty[i]--;if(!qty[1])source=null}
  if(c.startsWith('see')){selected=i;dest='detail'}
  if(c==='place'&&count()&&page==='check'){
   last={qty:qty.slice(),price:total(),route:pick,show:qty[1]&&source}
   qty.fill(0);source=null;dest='last';msg='이 탭에서만 보이는 예시입니다. 결제된 금액은 없습니다.'
  }
  if(c==='cancel'&&last&&!last.done)last.cancelled=true
  if(c==='done'&&last&&!last.cancelled)last.done=true
  if(c==='again'&&last){
   if(qty.some((n,i)=>n+last.qty[i]>12))msg='장바구니 한도 초과로 추가하지 않았습니다.'
   else{last.qty.forEach((n,i)=>qty[i]+=n);pick=last.route;source=last.show;dest='cart'}
  }
  render(dest,msg)
 }
 function open(dest='list',msg=''){
  modal.showModal();overlay();render(dest,msg);modal.scrollTop=0
 }
 $('basket').onclick=()=>{onlySaved=false;open()}
 $('shopClose').onclick=()=>modal.close()
 modal.onclose=overlay
 restore();badge()
 addEventListener('pageshow',e=>{if(e.persisted){restore();badge();if(modal.open)render(page)}})
 return {
  cart:()=>open('cart'),
  recent:()=>last?open('last'):open('cart','이 탭에 아직 체험 주문이 없습니다.'),
  detail(i){selected=i;open('detail')},
  put(i){const msg=add(i,1);badge();return msg},
  fromLink(){
   const query=new URLSearchParams(location.search)
   if(!location.hash&&query.get('view')==='cart'){open('cart');return}
   if(!location.hash&&query.get('view')==='shop'){open();return}
   const key=query.get('sku')
   const i=article.findIndex(p=>p.sku===key)
   if(i<0||location.hash)return
   selected=i;open('detail')
  },
  open:()=>{onlySaved=false;open()},
  pack(route,actor,n){
   const ok=qty[1]+n<=12
   const msg=add(1,n)
   if(ok){pick=route;source=actor+' · '+method(route)}
   open('cart',msg)
  }
 }
}
