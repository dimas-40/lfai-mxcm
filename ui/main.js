import {products, channels, faq} from './content.js'
import {serve} from './serving.js'
import {explore} from './quest.js'
import {createViewer} from '../rail/graph.js'

const $=id=>document.getElementById(id)
const installed=document.documentElement.dataset.host==='installed'
const build=(id,rows,fn)=>{$(id).innerHTML=rows.map(fn).join('')}
const no=i=>'0'+(1+i)
const inspect=explore()
const showPhoto=serve()
const plate=i=>`<img class="plate" src="assets/${['rice','dumplings','soup'][i]}.webp" alt="" width="720" height="720" loading="lazy">`
build('dishes',products,([shop,title,summary],i)=>`<button><div class="picture">${plate(i)}</div><div class="dishTitle"><div class="meta">${shop}<b>↗</b></div><h3>${title}</h3><p>${summary}</p></div></button>`)
Array.from($('dishes').children).forEach((el,i)=>el.onclick=()=>{
  const [shop,title,,body,channel,check,node]=products[i]
  $('dishInfo').innerHTML=`${plate(i)}<div class="eyebrow">${shop} · 기획 예시</div><h2>${title}</h2><p>${body}</p>
    <dl><dt>판매 구성</dt><dd>${channel}</dd><dt>검토 항목</dt><dd>${check}</dd></dl>
    <button id="toServing" class="secondary">사진 위 3D 보기 ↗</button>
    <button class="secondary" data-onto="${node}">관련 업무 살펴보기 ↗</button>`
  $('toServing').onclick=()=>{
   $('dish').close()
   showPhoto(i)
   $('serving').scrollIntoView({block:'start'})
   $('porcelain').focus({preventScroll:true})
  }
  $('dish').showModal()
})
build('channels',channels,([title,desc],i)=>`<article><small>${no(i)}</small><h3>${title}</h3><p>${desc}</p></article>`)
build('faq',faq,([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`)
function toggle(visible){
  $('nav').hidden=!visible
  $('burger').setAttribute('aria-expanded',String(visible))
}
$('burger').onclick=()=>toggle($('nav').hidden)
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
const ledger=$('ledger')
const viewer=createViewer(ledger,step=>{
  setTimeout(()=>{location.hash='business';inspect(step-1)},90)
})
ledger.querySelector('.close').onclick=()=>ledger.close()
function graph(code){
  if(!ledger.open)ledger.showModal()
  viewer.open(code,true)
}
function route(){
  const hash=location.hash
  if(/^#graph(\/|$)/.test(hash))graph(hash.split('/')[1])
  else{
    if(ledger.open)ledger.close()
    const page=hash==='#menu'?'serving':hash.slice(1)
    const subpage=['serving','channel','project','contact'].includes(page)
    document.body.dataset.page=subpage?page:'business'
    if(subpage)requestAnimationFrame(()=>$(page).scrollIntoView({block:'start'}))
    else {
      window.scrollTo(0,0)
      $('scene').dispatchEvent(new Event('resume'))
    }
  }
}
addEventListener('hashchange',route)
route()
document.addEventListener('click',e=>{
  if(!e.target.closest('#burger'))toggle(false)
  if(e.target.closest('a[href^="#"]')?.hash===location.hash)route()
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
$('method').textContent=installed?'접수하면 담당자가 업무 포털에서 제안을 확인할 수 있습니다.':'메일 앱에서 제안 내용을 확인하고 직접 보내주세요. 공개 웹사이트에는 입력 내용이 저장되지 않습니다.'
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

$('showDish').onclick=()=>{
 $('theater').close()
 showPhoto(1)
 $('serving').scrollIntoView({block:'start'})
 $('picks').children[1].focus({preventScroll:true})
}

// Load the 3D cast only on demand. The order quest remains mounted while the show plays.
document.addEventListener('click',async e=>{
 if(!e.target.closest('[data-show]'))return
 const theater=$('theater')
 if(theater.open)return
 theater.showModal()
 try{
  const {show}=await import('./theater.js')
  if(theater.open)await show()
 }catch(err){
  console.warn('Market theater',err)
  $('subtitle').textContent='공연을 열 수 없습니다. 창을 닫고 WebGPU 점검을 확인하세요.'
 }
})
