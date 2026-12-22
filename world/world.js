import {catalog} from '../commerce/catalog.js?v=core61'
import {mountModels,modelTag} from '../ui/objects.js?v=core61'
import {offerFor} from './offer.js?v=world62'

const $=id=>document.getElementById(id)
const labels={
 ko:{home:'← 국내 장터',title:'해외 배송',regions:'받을 나라',menu:'메뉴 선택',route:'배송 경로',KR:'대한민국',JP:'일본',US:'미국',
  rice:'시장 쌀떡볶이',mandu:'손으로 빚은 만두',soup:'장터 소고기국',hint:'끌어서 회전',wait:'해외 판매 준비 중',error:'배송 정보를 확인할 수 없습니다',
  info:'이 메뉴는 아직 선택한 국가로 주문할 수 없습니다.',sample:'체험용 메뉴입니다.',again:'잠시 후 다시 확인해 주세요.',
  checks:['원재료와 식품 표시','검역과 수입 절차','보관 온도와 현지 배송'],partner:'수입·유통 제휴 문의 ↗',policy:'주소 입력과 결제는 해외 판매처에서 진행합니다.',
  money:['상품 한 팩','배송비','수취인 예상 수입 비용','예상 합계'],direct:'한국에서 발송',local:'현지 창고에서 발송',days:'예상 소요일 최대 ',unit:'일',
  note:'판매자와 배송 지역, 최종 금액과 반품 조건을 확인하세요.',buy:'해외 판매처 확인 ↗',hold:'판매 전 확인 항목',ends:'견적 유효일'},
 en:{home:'← Korea store',title:'Worldwide delivery',regions:'Destination',menu:'Select a dish',route:'Delivery route',KR:'Korea',JP:'Japan',US:'United States',
  rice:'Rice tteokbokki',mandu:'Handmade mandu',soup:'Korean beef soup',hint:'Drag to rotate',wait:'Not yet available',error:'Shipping details unavailable',
  info:'Orders for this dish are not yet available in the selected country.',sample:'Sample menu.',again:'Please check back later.',
  checks:['Ingredients and labeling','Quarantine and import rules','Storage temperature and delivery'],partner:'Distribution partners ↗',policy:'Enter your address and pay on the retailer’s website.',
  money:['One pack','Shipping','Est. import fees due on arrival','Estimated total'],direct:'Ships from Korea',local:'Ships locally',days:'Estimated transit up to ',unit:' days',
  note:'Confirm the seller, delivery area, final price and return policy.',buy:'Visit retailer ↗',hold:'Pre-launch checks',ends:'Quote valid through'},
 ja:{home:'← 韓国の市場',title:'海外配送',regions:'お届け先',menu:'商品選択',route:'配送ルート',KR:'韓国',JP:'日本',US:'米国',
  rice:'米粉のトッポッキ',mandu:'手作りマンドゥ',soup:'牛肉スープ',hint:'ドラッグで回転',wait:'海外販売の準備中',error:'配送情報を取得できません',
  info:'選択した国では、現在この商品をご注文いただけません。',sample:'サンプル商品です。',again:'しばらくしてから再度お試しください。',
  checks:['原材料と食品表示','検疫と輸入手続き','保管温度と現地配送'],partner:'輸入・販売のお問い合わせ ↗',policy:'配送先の入力とお支払いは販売店のサイトで行います。',
  money:['商品1パック','送料','受取時の輸入費用の目安','概算合計'],direct:'韓国から発送',local:'現地倉庫から発送',days:'配送の目安は最長',unit:'日',
  note:'販売元、配送地域、最終金額と返品条件をご確認ください。',buy:'販売店で確認 ↗',hold:'販売前の確認事項',ends:'見積有効期限'}
}
const query=new URLSearchParams(location.search)
let lang=[query.get('lang'),navigator.language.slice(0,2),'ko'].find(k=>Object.hasOwn(labels,k))
let country=query.get('to')==='US'?'US':'JP'
let item=catalog.find(p=>p.sku===query.get('sku'))||catalog[0]
let source,failed=false
function element(tag,txt,parent){
 const node=document.createElement(tag);node.textContent=txt;parent.append(node);return node
}
function options(id,keys,active,caption,change){
 const bar=$(id)
 if(!bar.children.length)for(const k of keys){
  const button=element('button','',bar)
  button.onclick=()=>{change(k);draw()}
 }
 ;[...bar.children].forEach((b,i)=>{
  b.textContent=caption(keys[i]);b.setAttribute('aria-pressed',String(active===keys[i]))
 })
}
function drawTerms(){
 const t=labels[lang],o=offerFor(source,item,country),el=$('terms')
 const from=o?.mode==='local'?country:'KR'
 $('from').textContent=from
 $('origin').textContent=o?.mode==='local'?t.local:t.KR
 el.replaceChildren()
 if(!source&&!failed){element('p','…',el);return}
 if(!o){
  element('h3',failed?t.error:t.wait,el)
  element('p',failed?t.again:[item.example?t.sample:'',t.info].join(' ').trim(),el)
  element('small',t.hold,el)
  const checks=element('ol','',el)
  for(const label of t.checks)element('li',label,checks)
  return
 }
 element('h3',t[o.mode],el)
 element('p',t.days+o.days+t.unit+' · '+(o.mode==='direct'?o.terms+' · ':'')+t.ends+' '+o.until+' UTC',el)
 const format=new Intl.NumberFormat(lang,{style:'currency',currency:o.currency})
 const costs=element('dl','',el)
 o.amounts.forEach((n,i)=>{
  if(i===2&&o.terms==='DDP')return
  element('dt',t.money[i],costs);element('dd',format.format(n/o.scale),costs)
 })
 element('p',t.note,el)
 const a=element('a',t.buy,el);a.href=o.url;a.target='_blank';a.rel='noopener noreferrer'
 a.onclick=e=>{if(offerFor(source,item,country)?.url!==o.url){e.preventDefault();drawTerms()}}
}
function draw(){
 const t=labels[lang],name=p=>lang==='ko'?p.name:catalog.indexOf(p)<3?t[p.model]:p.name
 document.documentElement.lang=lang;document.title=t.title+' · MXCM Global'
 $('language').value=lang
 for(const k of ['home','title','hint','policy'])$(k).textContent=t[k]
 for(const k of ['regions','menu'])$(k).setAttribute('aria-label',t[k])
 $('more').textContent=t.partner
 $('destination').textContent=t[country];$('country').textContent=country
 $('dish').textContent=name(item);$('sku').textContent=item.sku;$('routeTitle').textContent=t.route
 options('regions',['JP','US'],country,k=>t[k],k=>country=k)
 options('menu',catalog,item,p=>lang==='ko'?p.short:name(p),p=>item=p)
 const viewer=$('viewer')
 if(viewer.firstChild?.dataset.model!==item.model){
  viewer.innerHTML=modelTag(item.model)
  mountModels(viewer)
 }
 viewer.firstChild.setAttribute('aria-label',name(item))
 drawTerms()
 history.replaceState(null,'','?'+new URLSearchParams({to:country,sku:item.sku,lang}))
}
$('language').onchange=e=>{lang=e.target.value;draw()}
draw()
async function refresh(){
 try{
  const r=await fetch(new URL('offers.json',import.meta.url),{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(data?.version!==1||!Array.isArray(data.offers))throw Error()
  source=data;failed=false
 }catch{source=null;failed=true}
 drawTerms()
}
refresh()
document.addEventListener('visibilitychange',()=>{if(!document.hidden){source=null;drawTerms();refresh()}})
setInterval(()=>{if(!document.hidden)drawTerms()},60000)
