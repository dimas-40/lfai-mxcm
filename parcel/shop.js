import {modelTag,mountModels,models} from '../ui/objects.js?v=ep67'
// Only the approved public catalogue and demonstration amounts reach this tab.
import {catalog} from '../commerce/catalog.js?v=core61'
import {supported} from '../commerce/portions.js?v=ep67'
import {remember} from '../commerce/guide.js?v=core61'
import {marketplaceOptions,skus,parseListings} from './marketplaces.js?v=core61'
import {listings as packaged} from './listings.js'

// Live pages revalidate the public catalogue independently of the JS cache.
// Until it is checked (or on any error), only labelled search links are safe.
const online=/^https?:$/.test(location.protocol)
let listings=online?[]:packaged
async function readCatalogue(){
 if(!online)return
 try{
  const r=await fetch(new URL('../tools/listings.csv',import.meta.url),{
   credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',mode:'same-origin',redirect:'error'
  })
  if(!r.ok)throw Error('catalogue unavailable')
  listings=parseListings(await r.text())
 }catch{listings=[]}
}


export const article=catalog
const won=x=>x.toLocaleString('ko-KR')+'원'
const $=s=>document.getElementById(s)
const button=(cmd,title,cl='')=>'<button class="'+cl+'" data-shop="'+cmd+'">'+title+'</button>'
const deepLink=p=>new URL('?sku='+p.sku,base).href
const base=new URL('../',import.meta.url)
const product=p=>modelTag(p.model,p.name)
const unit=p=>p.size+p.unit+' 한 '+(p.pack==='봉'?'봉지':'팩')
const row=(s,a)=>'<div class="bill"><span>'+s+'</span><b>'+a+'</b></div>'
export const purchaseOptions=i=>article[i]?.available?marketplaceOptions(article[i].sku,article[i].example===false?listings:[]):[]
const notice=i=>purchaseOptions(i).some(x=>!x.direct)?'검색 결과에는 다른 판매자의 유사 상품도 나옵니다.':'수량 선택과 결제는 판매처에서 진행해 주세요.'
function sellers(i){
 const p=article[i]
 if(!p.available)return '<p class="sold">현재 판매 준비 중입니다.</p>'
 const links=purchaseOptions(i).map(({id,label,href,direct})=>
  '<a href="'+href.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" '+
  'data-market="'+id+'" data-product-index="'+i+'" data-direct="'+direct+'" aria-label="'+p.name+' '+label+' (새 창)">'+
  label+' <span aria-hidden="true">↗</span></a>').join('')
 return '<div class="marketLinks" role="group" aria-label="'+p.name+' 판매처">'+links+'</div>'
}

export function mountShop(overlay,film,update=()=>{}){
 const modal=$('shop'),aisle=$('aisle'),qty=article.map(()=>0),hearts=new Set()
 let page='list',selected=1,onlySaved=false
 const count=()=>qty.reduce((a,b)=>a+b,0)
 const total=()=>qty.reduce((a,n,i)=>a+n*article[i].price,0)
 const heart=i=>button('star'+i,hearts.has(i)?'♥ 찜 해제':'♡ 찜하기','heart')
 // Counts and favourites stay in this tab. No local order, contact or payment data.
 const storageKey='mxcm-demo-basket-v2'+(article.length>3?':'+article.map(p=>p.sku).join(','):'')
 const valid=q=>Array.isArray(q)&&q.length===article.length&&q.every(n=>Number.isInteger(n)&&n>=0&&n<=12)
 function restore(){
  try{
   const data=JSON.parse(sessionStorage.getItem(storageKey))
   if(!data||!valid(data.items))return
   data.items.forEach((n,i)=>qty[i]=article[i].available?n:0)
   hearts.clear()
   if(Array.isArray(data.hearts))for(const i of article.keys())if(data.hearts.includes(i))hearts.add(i)
  }catch{}
 }
 function badge(){
  try{sessionStorage.setItem(storageKey,JSON.stringify({items:qty,hearts:[...hearts]}))}catch{}
  update(qty.slice(),count(),total())
  $('count').textContent=count()
  $('count').hidden=!count()
  $('basket').setAttribute('aria-label','장보기 · 장바구니 '+count()+'개')
 }
 function item(i){
  const p=article[i]
  return '<article>'+button('see'+i,product(p)+'<small>'+p.merchant+' · '+unit(p)+'</small><strong>'+p.name+'</strong><b>'+won(p.price)+'</b>','foodTile')+
   '<div class="tileActions">'+heart(i)+button('add'+i,qty[i]?'+ 담기 ('+qty[i]+')':'+ 담기')+'</div>'+sellers(i)+'</article>'
 }
 function line(i){
  const p=article[i],amount=qty[i]
  return '<section class="marketItem"><div class="foodRow">'+product(p)+'<div><strong>'+p.name+'</strong><p>'+p.size*amount+p.unit+' · '+amount+p.pack+' · '+won(p.price*amount)+'</p></div>'+
   '<div class="edit"><button aria-label="'+p.name+' 수량 줄이기" data-shop="sub'+i+'">−</button><b>'+amount+'</b><button aria-label="'+p.name+' 수량 늘리기" data-shop="add'+i+'">＋</button></div></div>'+
   sellers(i)+'</section>'
 }
 function render(dest,msg=''){
  const changing=page!==dest,prev=document.activeElement?.dataset.shop
  page=dest
  const p=article[selected]
  const cart=button('cart','장바구니 · '+count(),'secondary')
  const list=button('list','상품 목록')
  let out=''
  $('shopTitle').textContent={list:'시장 장보기',detail:p.name,cart:'장바구니'}[page]
  if(page==='list'){
   out='<div class="shopActions">'+button('filter',onlySaved?'전체 메뉴':'찜한 메뉴 · '+hearts.size)+cart+'</div>'
   out+='<div class="tiles">'+article.map((_,i)=>!onlySaved||hearts.has(i)?item(i):'').join('')+'</div>'
   if(onlySaved&&!hearts.size)out+='<p>아직 찜한 상품이 없습니다.</p>'
   out+='<div class="shopActions">'+button('play','손만두 광고 연출하기')+'<a href="'+base+'world/">해외 배송 · Global ↗</a><a href="'+base+'company.html#contact">입점·제휴 문의 ↗</a></div>'
  }else if(page==='detail'){
   remember(p.sku)
   const note=p.available?notice(selected):''
   const share=p.available&&supported(p)&&$('tasting')?button('serve','손만두 나눠 담기'):''
   const extras='<div class="salesExtras">'+share+(p.available?'<button data-shop="broadcast">▶ 상품 방송</button>':'')+'<a href="'+base+'reels/?sku='+p.sku+'">세로 광고 만들기 ↗</a><a href="'+base+'world/?sku='+p.sku+'">해외 배송 · Global ↗</a></div>'
   out='<div class="details">'+product(p)+'<div class="marketSummary"><small>'+p.merchant+' · '+p.sku+'</small><h3>'+unit(p)+' · '+won(p.price)+'</h3>'+
    '<p>'+p.intro+'</p>'+sellers(selected)+extras+'<p class="marketNote">'+note+'</p>'+
    '<details><summary>상품 기획 이야기</summary><p>'+p.details+'</p></details>'+
    '<div class="tileActions">'+heart(selected)+button('copy','상품 링크 복사')+'<a href="'+base+'company.html?dish='+article[models.indexOf(p.model)].sku+'#serving">3D 보기</a></div></div></div>'+
    '<div class="shopActions">'+list+cart+button('add'+selected,'담기'+(qty[selected]?' ('+qty[selected]+')':''),'secondary')+'</div>'
  }else if(page==='cart'){
   if(count()){
    out='<p class="marketNote">담은 수량은 전송되지 않습니다. 판매처에서 수량을 선택하고 결제해 주세요.</p>'+
     qty.map((n,i)=>n?line(i):'').join('')+row(article.some((p,i)=>qty[i]&&p.example)?'예시 합계':'상품 합계',won(total()))
   }else out='<p>장바구니가 비었습니다. 오늘의 시장 메뉴를 담아 보세요.</p>'
   out+='<div class="shopActions">'+list+'</div>'
  }
  aisle.innerHTML=out;mountModels(aisle)
  $('shopStatus').textContent=msg
  for(const b of aisle.querySelectorAll('[data-shop^="add"]'))b.disabled=!article[Number(b.dataset.shop.slice(3))].available
  badge()
  const focus=prev&&aisle.querySelector('[data-shop="'+prev+'"]')
  if(changing||!focus){$('shopTitle').focus({preventScroll:true});if(changing)modal.scrollTop=0}
  else focus.focus({preventScroll:true})
 }
 function add(i,n){
  if(!article[i].available)return '판매 준비 중입니다.'
  if(qty[i]+n>12)return '한 메뉴당 최대 열두 봉 또는 열두 팩까지 담을 수 있어요.'
  qty[i]+=n
  return article[i].name+' '+qty[i]+article[i].pack+' · 장바구니 '+won(total())
 }
 aisle.onclick=e=>{
  const link=e.target.closest('a[data-market]')
  if(link){
   const i=Number(link.dataset.productIndex)
   const option=purchaseOptions(i).find(o=>o.id===link.dataset.market)
   if(option)document.dispatchEvent(new CustomEvent('market-handoff',{detail:{sku:article[i].sku,market:option.id,direct:option.direct}}))
   return
  }
  const c=e.target.closest('button')?.dataset.shop
  if(!c)return
  let dest=page,msg=''
  if(c==='serve'){
   modal.close();document.dispatchEvent(new CustomEvent('mx-serve'));return
  }
  if(c==='broadcast'){
   const sku=article[selected].sku
   modal.close()
   if(document.getElementById('counter'))document.dispatchEvent(new CustomEvent('mx-play',{detail:sku}))
   else location.assign(new URL('?show='+sku,base))
   return
  }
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
  if(c==='cart'||c==='list')dest=c
  const i=Number(c.match(/[0-9]+$/)?.[0])
  if(c.startsWith('star'))hearts.has(i)?hearts.delete(i):hearts.add(i)
  if(c.startsWith('add'))msg=add(i,1)
  if(c.startsWith('sub')&&qty[i])qty[i]--
  if(c.startsWith('see')){selected=i;dest='detail'}
  render(dest,msg)
 }
 function open(dest='list',msg=''){
  modal.showModal();overlay();render(dest,msg);modal.scrollTop=0
 }
 $('basket').onclick=()=>{onlySaved=false;open()}
 $('shopClose').onclick=()=>modal.close()
 modal.onclose=overlay
 const note=modal.querySelector('.demoLabel')
 if(note)note.textContent=(article.some(p=>p.example)?'예시 상품 포함 · ':'')+'가격과 배송 조건은 외부 판매처에서 확인하세요.'
 restore();badge()
 async function updateLinks(){
  await readCatalogue()
  document.dispatchEvent(new CustomEvent('mx-listings'))
  if(!modal.open)return
  // Never rebuild a product or move focus while a shopper is picking a store.
  for(const a of aisle.querySelectorAll('a[data-market]')){
   const i=Number(a.dataset.productIndex),option=purchaseOptions(i).find(o=>o.id===a.dataset.market)
   if(!option)continue
   a.href=option.href;a.dataset.direct=String(option.direct)
   a.setAttribute('aria-label',article[i].name+' '+option.label+' (새 창)')
   a.firstChild.nodeValue=option.label+' '
  }
  const note=article[selected].available&&aisle.querySelector('.marketSummary .marketNote')
  if(note)note.textContent=notice(selected)
 }
 updateLinks()
 addEventListener('pageshow',e=>{if(e.persisted)updateLinks()})
 addEventListener('pageshow',e=>{if(e.persisted){restore();badge();if(modal.open)render(page)}})
 return {
  quantities:()=>qty.slice(),
  setQuantity(i,n){
   if(!article[i]?.available||!Number.isInteger(n)||n<1||n>12)return false
   qty[i]=n;badge()
   return true
  },
  cart:()=>open('cart'),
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
  pack(_route,_actor,n){
   open('cart',add(1,n))
  }
 }
}
