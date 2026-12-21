import {mission} from './mission.js'
import {navigation} from './navigation.js'
import {sections} from './sections.js'
import {article,mountShop} from '../parcel/shop.js?v=routes1'
import {steps, products, channels, faq} from './content.js'
import {serve} from './serving.js'
import {weave} from './threads.js'
import {mount} from './gpu.js'
import {createViewer} from '../rail/graph.js?v=routes1'

const $=id=>document.getElementById(id)
const installed=document.documentElement.dataset.host==='installed'
const build=(id,rows,fn)=>{$(id).innerHTML=rows.map(fn).join('')}
const no=i=>'0'+(1+i)
build('stages',steps,([text],i)=>`<button><em>${no(i)}</em>${text}</button>`)
build('markers',steps,([text],i)=>`<button title="${text} 단계" aria-label="${text} 단계">${no(i)}</button>`)
const pins=[...$('markers').children],scene=$('scene'),hero=$('business')
let tourTimer,current=0
function stopTour(){
 clearTimeout(tourTimer);tourTimer=null
 $('tour').querySelector('span').textContent='시장 둘러보기'
 $('tour').setAttribute('aria-pressed','false')
}
function select(index,zoom=true,tour=false){
 if(!tour)stopTour()
 current=index
 const [,title,body,node]=steps[index]
 for(const parent of [$('stages'),$('markers')])
   Array.from(parent.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
 const photo=['dumplings','craft','rice','bojagi','soup'][index]
 const lang=['손만두 보기','만두 빚는 과정','떡볶이 기획안','선물 포장 보기','소고기국 기획안'][index]
 $('explanation').innerHTML=`<button class="sample" data-product="${[1,1,0,1,2][index]}" aria-label="${lang}"><img src="assets/${photo}.webp" alt=""> <span>${lang} ↗</span></button><div><b>${title}</b><p>${body}</p></div><button data-onto="${node}">관계 보기 ↗</button>`
 if(zoom)scene.dispatchEvent(new CustomEvent('frame-stage',{detail:index}))
}
function locate(i){
 select(i)
 const r=scene.getBoundingClientRect()
 if(!hero.classList.contains('wide')&&(r.bottom<80||r.top< -10||r.top>innerHeight*.65))scene.scrollIntoView({block:'center'})
}
Array.from($('stages').children).forEach((el,i)=>el.onclick=()=>locate(i))
select(0,false)
weave(scene,$('threads'))
mount(scene,pins,locate,stopTour)
const showPhoto=serve()
const shop=mountShop(()=>stopTour(),()=>location.assign('parcel/?start=studio'))
navigation(shop,stopTour)
const requested=article.findIndex(p=>p.sku===new URLSearchParams(location.search).get('dish'))
if(requested!==-1)showPhoto(requested)
$('dishBuy').onclick=()=>{
 const i=Array.from($('picks').children).findIndex(el=>el.getAttribute('aria-pressed')==='true')
 shop.detail(i<0?1:i)
}
function run(i){
 if(i===steps.length){scene.dispatchEvent(new Event('overview'));stopTour();return}
 select(i,true,true)
 tourTimer=setTimeout(()=>run(i+1),4900)
}
$('tour').onclick=()=>{
 if(tourTimer){stopTour();return}
 $('tour').querySelector('span').textContent='투어 멈춤'
 $('tour').setAttribute('aria-pressed','true')
 run(0)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTour()})
function expand(on){
 hero.classList.toggle('wide',on)
 const button=$('expand')
 button.setAttribute('aria-pressed',String(on))
 button.title=on?'원래 크기로':'크게 보기'
 button.setAttribute('aria-label',button.title)
 document.querySelectorAll('body > header,body > footer,main > section:not(.hero)').forEach(el=>el.inert=on)
 scene.dispatchEvent(new Event('resume'))
}
$('expand').onclick=()=>expand(!hero.classList.contains('wide'))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&hero.classList.contains('wide'))expand(false)
})
$('explanation').onclick=e=>{
 const b=e.target.closest('[data-product]')
 if(!b)return
 stopTour()
 $('dishes').children[Number(b.dataset.product)].click()
 const image=$('dishInfo').querySelector('img')
 image.src=b.querySelector('img').src
 if(current===3){
  $('dishInfo').querySelector('h2').textContent='선물용 묶음 포장'
  $('dishInfo').querySelector('p').textContent='손만두 두 봉을 한 상자에 담아 선물하는 구성입니다. 보냉 포장에 보자기를 더하는 방안을 검토합니다.'
 }
}
const plate=i=>`<img class="plate" src="assets/${['rice','dumplings','soup'][i]}.webp" alt="" width="720" height="720" loading="lazy">`
build('dishes',products,([shop,title,summary],i)=>`<button><div class="picture">${plate(i)}</div><div class="dishTitle"><div class="meta">${shop}<b>↗</b></div><h3>${title}</h3><p>${summary}</p></div></button>`)
Array.from($('dishes').children).forEach((el,i)=>el.onclick=()=>{
  const [shop,title,,body,channel,check,node]=products[i]
  $('dishInfo').innerHTML=`${plate(i)}<div class="eyebrow">${shop} · 기획 예시</div><h2>${title}</h2><p>${body}</p>
    <dl><dt>판매 구성</dt><dd>${channel}</dd><dt>검토 항목</dt><dd>${check}</dd></dl>
    <button id="toShop" class="buy">상품 보기</button>
    <button id="toServing" class="secondary">사진 위 3D 보기 ↗</button>
    <button class="secondary" data-onto="${node}">관련 업무 살펴보기 ↗</button>`
  $('toShop').onclick=()=>{$('dish').close();shop.detail(i)}
  $('toServing').onclick=()=>{
   $('dish').close()
   location.hash='serving';showPhoto(i)
   $('serving').scrollIntoView({block:'start'})
   $('porcelain').focus({preventScroll:true})
  }
  stopTour();$('dish').showModal()
})
build('channels',channels,([title,desc],i)=>`<article><small>${no(i)}</small><h3>${title}</h3><p>${desc}</p></article>`)
build('faq',faq,([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`)
const selectPage=sections(stopTour)
mission(select,shop)
const ledger=$('ledger')
const viewer=createViewer(ledger,step=>{
  history.replaceState(null,'','#business')
  selectPage('business')
  select(step-1)
  setTimeout(()=>$('business').scrollIntoView({block:'center'}),90)
})
ledger.querySelector('.close').onclick=()=>ledger.close()
function graph(code){
  stopTour()
  if(!ledger.open)ledger.showModal()
  viewer.open(code,true)
}
function route(){
  const hash=location.hash
  if(hash==='#ledger'||/^#graph(\/|$)/.test(hash))graph(hash.split('/')[1])
  else if(ledger.open)ledger.close()
}
addEventListener('hashchange',route)
route()
document.addEventListener('click',e=>{
  if(e.target.closest('[data-close]'))e.target.closest('dialog').close()
  const button=e.target.closest('[data-onto]')
  if(button){
    button.closest('dialog')?.close()
    history.pushState({kgFromLab:true},'','#graph')
    const code=button.dataset.onto
    graph(code?Number(code):undefined)
  }
})
const form=$('draft'),msg=$('feedback'),send=$('send')
$('offer').onclick=()=>{msg.textContent='';$('proposal').showModal()}
$('method').textContent=installed?'접수 후 담당자가 제안을 확인합니다.':'메일 앱에서 제안 내용을 확인하고 직접 보내주세요. 공개 웹사이트에는 입력 내용이 저장되지 않습니다.'
if(installed){
  $('consent').hidden=false
  send.textContent='제안 접수'
}
function payload(){
  const data=Object.fromEntries(new FormData(form))
  delete data.consent
  return data
}
$('download').onclick=()=>{
  if(!form.reportValidity())return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}))
  a.download='mxcm-proposal.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  msg.textContent='파일에 이메일이 포함됩니다. 담당자에게만 공유하세요. 파일 저장만으로 접수되지는 않습니다.'
}
form.onsubmit=async e=>{
  e.preventDefault()
  const data=payload()
  if(!installed){
    const body=`시장명　${data.market}\n점포명　${data.shop}\n메뉴　${data.name}\n회신 이메일　${data.contact}\n제안 내용　${data.detail}`
    msg.textContent='메일 앱에서 전송을 완료하세요. 앱이 열리지 않으면 저장한 파일을 contact@mxcm.co.kr로 보내세요.'
    location.href='mailto:contact@mxcm.co.kr?subject='+encodeURIComponent('입점·제휴 제안 · '+data.shop)+'&body='+encodeURIComponent(body)
    return
  }
  if(!form.elements.consent.checked){msg.textContent='검토와 회신을 위한 정보 전달에 동의해 주세요.';return}
  send.disabled=true
  msg.textContent='제안을 전달하고 있습니다.'
  try{
    const r=await fetch('/api/proposal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,consent:true})})
    const result=await r.json()
    if(!r.ok||!result.ok){msg.textContent=result.message||'접수를 확인할 수 없습니다.';return}
    msg.textContent='접수 요청을 받았습니다. 같은 시장·점포의 동일 메뉴는 한 번만 등록됩니다.'
    form.reset()
  }catch{msg.textContent='접수 결과를 확인할 수 없습니다. 파일을 저장하고 담당자에게 문의하세요.'}
  finally{send.disabled=false}
}
