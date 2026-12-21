import {mountSeal} from './brand3d.js'
// Public navigation is identical on the home, game, studio and company routes.
const root=new URL('../',import.meta.url)
const header=document.querySelector('.mx-top')
const scene=header.dataset.area
const url=path=>new URL(path,root).href
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const link=(path,text,name='')=>'<a href="'+url(path)+'"'+(name?' data-area="'+name+'"':'')+'>'+text+'</a>'
const catalog='<button type="button" data-catalog aria-haspopup="dialog">장보기</button>'
const studio=link('parcel/?start=studio','광고 스튜디오','studio')
const game=link('parcel/','장터 게임','game')
const brand=link('company.html#intro','회사 안내','company')
const contact=link('company.html#contact','입점·제휴','contact')
const sound=header.querySelector('#soundBtn')
header.innerHTML=`
<div class="mx-inner">
 <div class="mx-lockup"><canvas id="brandSeal" class="seal-motion" role="button" tabindex="0" title="드래그로 회전 · 클릭으로 한 바퀴" aria-label="맥스커머스 3D 로고 회전"></canvas>
 <a class="mx-brand brand" href="${root}" aria-label="맥스커머스 홈"><span>맥스커머스<small>MAXCOMMERCE</small></span></a></div>
 <nav class="mx-tabs" aria-label="주 메뉴">${catalog}${game}${studio}${brand}</nav>
 <div class="mx-actions">
  ${contact}
  <button type="button" id="basket" aria-label="장바구니" aria-haspopup="dialog">${icon('M4 8h16l1 13H3Zm4 2V7a4 4 0 0 1 8 0v3')}<b id="count" hidden>0</b></button>
  <button type="button" id="menuBtn" aria-label="전체 메뉴" aria-haspopup="dialog">${icon('M3 5h18M3 12h18M3 19h18')}</button>
 </div>
</div>`
mountSeal(header.querySelector('#brandSeal'))
if(sound)header.querySelector('#basket').before(sound)
export function currentArea(area){
 for(const el of header.querySelectorAll('[data-area]')){
  if(area===el.dataset.area)el.setAttribute('aria-current','page')
  else el.removeAttribute('aria-current')
 }
}
currentArea(scene)
const directory=document.createElement('dialog')
directory.id='directory'
directory.setAttribute('aria-labelledby','directoryTitle')
directory.innerHTML=`
<div class="mx-title"><h2 id="directoryTitle">전체 메뉴</h2><button id="dismissNav" autofocus aria-label="메뉴 닫기">${icon('M5 5l14 14M5 19 19 5')}</button></div>
<nav aria-label="전체 메뉴">
 <section><h3>디지털 장터</h3>${link('','홈')}${catalog}${game}${studio}<button data-last>내 체험 주문</button></section>
 <section><h3>시장 이야기</h3>${link('company.html#business','3D 시장 투어')}${link('company.html#mission','출고 게임')}${link('company.html#serving','3D 메뉴')}${link('company.html#graph','상품 관계도')}${link('company.html#film','브랜드 필름')}</section>
 <section><h3>맥스커머스</h3>${brand}${link('company.html#profile','기업 개요')}${link('company.html#b1','사업 소개')}${link('company.html#channel','판매 채널')}${link('company.html#market','지역 협력')}</section>
 <section><h3>파트너</h3>${contact}${link('company.html?topic=project#contact','지자체·상인회')}${link('company.html?topic=ir#contact','투자 문의')}${link('company.html?topic=career#contact','채용 문의')}</section>
</nav>
<div class="mx-meta"><a href="https://mxcm.co.kr/">공식 홈페이지 ↗</a>${link('company.html#symbol','브랜드 심볼 ↗')}</div>
<p>디지털 배우와 합성 음성을 사용합니다. 상품과 주문은 체험용이며 실제로 결제되거나 배송되지 않습니다.</p>`
document.body.append(directory)
if(!document.getElementById('shop')){
 const shop=document.createElement('dialog')
 shop.id='shop'
 shop.setAttribute('aria-labelledby','shopTitle')
 shop.innerHTML='<div class="bar"><h2 id="shopTitle" tabindex="-1">시장 장보기</h2><button id="shopClose" aria-label="장보기 닫기">×</button></div><p class="demoLabel">체험 매장 · 실제 결제나 배송은 없습니다.</p><div id="aisle"></div><p id="shopStatus" role="status"></p>'
 document.body.append(shop)
}
export function navigation(shop,overlay){
 const dismiss=()=>directory.close()
 document.getElementById('menuBtn').onclick=()=>{directory.showModal();overlay()}
 directory.querySelector('#dismissNav').onclick=dismiss
 directory.addEventListener('close',overlay)
 directory.querySelectorAll('a').forEach(a=>a.addEventListener('click',dismiss))
 for(const el of document.querySelectorAll('[data-catalog],[data-last]'))el.onclick=()=>{
  if(directory.open)dismiss()
  if(el.hasAttribute('data-last'))shop.recent()
  else shop.open()
 }
 document.getElementById('basket').onclick=shop.cart
 for(const dialog of [directory,document.getElementById('shop')]){
  dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return
   const r=dialog.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  })
 }
}
