import {episodeSKU,episodeURL,selection,portions,supported} from './portions.js?v=ep67'
import {mountModels,pointModel} from '../ui/objects.js?v=ep67'
import {article,purchaseOptions} from '../parcel/shop.js?v=ep67'

const won=n=>n.toLocaleString('ko-KR')+'원'
const $=id=>document.getElementById(id)
export function episode(shop,sync){
 const dialog=$('tasting'),trays=$('servings'),status=$('trayStatus')
 const i=article.findIndex(supported),product=article[i]
 const openLink=$('tryMandu')
 if(!product||!product.available){openLink.hidden=true;return null}
 const query=new URLSearchParams(location.search)
 const linked=query.get('episode')===episodeSKU&&!location.hash&&!query.has('sku')&&!query.has('view')
 const already=shop.quantities()[i]
 let state=linked?selection(query):portions(already===2?2:1,2)
 const buttons=[...dialog.querySelectorAll('button[data-choice]')]
 function refresh(){
  const {people,packs,total,each}=state
  for(const b of buttons)b.setAttribute('aria-pressed',String(+b.value===state[b.dataset.choice]))
  $('trayAnswer').textContent=each+'개씩'
  $('traySummary').textContent=people+'명이 나누면 한 사람에 '
  $('trayCount').textContent=packs+'봉 · 총 '+total+'개'
  $('trayAmount').textContent=won(packs*product.price)
  $('trayExample').textContent=(product.example?'예시 가격 · ':'')+'한 봉 '+product.size+'개 / '+won(product.price)
  $('trayCart').textContent=shop.quantities()[i]?'손만두 '+packs+'봉으로 변경':packs+'봉 장바구니에 담기'
  marketLabel()
  status.textContent=''
  trays.dataset.people=people
  trays.replaceChildren()
  for(let n=0;n<people;n++){
   const plate=document.createElement('figure'),el=document.createElement('canvas'),cap=document.createElement('figcaption')
   plate.dataset.count=each+'개'
   el.dataset.model='mandu';el.dataset.pieces=each
   el.width=el.height=220
   el.setAttribute('aria-label',(n+1)+'번째 접시, 손만두 '+each+'개')
   cap.textContent=(n+1)+'번 접시  ·  '+each+'개'
   plate.append(el,cap);trays.append(plate)
  }
  mountModels(trays)
  for(const [k,canvas] of trays.querySelectorAll('canvas').entries())pointModel(canvas,k%2?.16:-.32,1.02,true)
 }
 function marketLabel(){
  const direct=purchaseOptions(i).some(m=>m.direct)
  $('trayRetail').textContent=direct?'판매처 확인':'판매처 검색'
  $('trayHelp').textContent=direct?'수량은 판매처에서 다시 선택해 주세요. 결제와 배송은 해당 판매처가 맡습니다.':'예시 상품입니다. 검색 결과에는 다른 판매자의 상품이 포함될 수 있습니다.'
 }
 function open(){
  if(dialog.open)return
  dialog.showModal()
  sync()
  refresh()
  dialog.scrollTop=0
  $('trayTitle').focus({preventScroll:true})
 }
 openLink.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault();open()
 }
 $('leaveTable').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{
  sync()
  if(linked&&new URLSearchParams(location.search).has('episode')){
   const u=new URL(location.href)
   for(const key of ['episode','packs','people'])u.searchParams.delete(key)
   history.replaceState(history.state,'',u)
  }
 })
 for(const b of buttons)b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return
  const choice={...state,[b.dataset.choice]:Number(b.value)}
  state=portions(choice.packs,choice.people)
  refresh()
 }
 $('trayListen').onclick=()=>{
  dialog.close();sync()
  document.dispatchEvent(new CustomEvent('mx-play',{detail:episodeSKU}))
 }
 $('trayCart').onclick=()=>{
  if(!shop.setQuantity(i,state.packs))return
  dialog.close();shop.cart()
 }
 $('trayRetail').onclick=()=>{dialog.close();shop.detail(i)}
 $('trayShare').onclick=async()=>{
  const url=episodeURL(location.href,state).href
  try{
   await navigator.clipboard.writeText(url)
   status.textContent='인원과 봉 수를 담은 링크를 복사했어요.'
  }catch{
   const box=document.createElement('input')
   box.readOnly=true;box.value=url;box.setAttribute('aria-label','복사할 상차림 링크')
   status.replaceChildren(box);box.focus();box.select()
  }
 }
 document.addEventListener('mx-listings',marketLabel)
 document.addEventListener('mx-serve',open)
 if(linked)open()
 return open
}
