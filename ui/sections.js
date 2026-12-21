import {currentArea} from './navigation.js?v=market3d2'
// Old anchors are stable links. A route selects one subject without rebuilding
// the form, the GPU viewers or the visitor's unfinished shopping session.
const chapters=[
 ['intro','회사 소개','intro symbol'],
 ['profile','기업 개요','profile org'],
 ['b1','상품화 과정','b1 b2 b3'],
 ['channel','판매 채널','channel channels'],
 ['market','지역 협력','market project faq'],
 ['film','브랜드 필름','film'],
 ['business','3D 시장 투어','business mission'],
 ['serving','3D 메뉴','menu serving dishes'],
 ['contact','입점·제휴','contact proposal']
]
const $=id=>document.getElementById(id)
const groups={intro:'symbol',profile:'.company-data',b1:'.business-steps'}
export function sections(stopTour){
 const outer=[...document.querySelectorAll('main > section')]
 const top=$('subjects'),picker=$('chapterPick'),links=$('chapterLinks')
 const previous=$('prevChapter'),next=$('nextChapter')
 for(const [id,text] of chapters){
  const a=document.createElement('a')
  a.href='#'+id;a.textContent=text;links.append(a)
  picker.add(new Option(text,id))
 }
 picker.onchange=()=>{location.hash=picker.value}
 let active=''
 function set(id,scroll=true){
  const isGraph=id==='graph'||id==='ledger'
  if(isGraph&&active)return
  const idx=chapters.findIndex(c=>c[2].split(' ').includes(id))
  const i=idx<0?(isGraph?6:0):idx
  const [name,title]=chapters[i]
  if(active!==name)stopTour()
  active=name
  const section=name in groups?'intro':name==='serving'?'menu':name
  for(const el of outer)el.hidden=el.id!==section
  for(const [key,selector] of Object.entries(groups)){
   const target=selector.startsWith('.')?document.querySelector(selector):$(selector)
   target.hidden=key!==name
  }
  document.body.dataset.chapter=name
  currentArea(name==='contact'?'contact':'company')
  document.title=title+' · 맥스커머스'
  picker.value=name
  for(const link of links.children){
   if(link.hash==='#'+name)link.setAttribute('aria-current','page')
   else link.removeAttribute('aria-current')
  }
  previous.href='#'+chapters[(i+chapters.length-1)%chapters.length][0]
  next.href='#'+chapters[(i+1)%chapters.length][0]
  if(scroll){
   if(['dishes','org','faq','b2','b3'].includes(id))$(id).scrollIntoView({block:'start',behavior:'instant'})
   else window.scrollTo({top:0,behavior:'instant'})
  }
  if(section==='business')$('scene').dispatchEvent(new Event('resume'))
 }
 function handle(){
  const target=location.hash.slice(1).split('/')[0]
  if(target==='top'&&active)return
  set(target)
  if(target==='proposal'&&!$('proposal').open)$('offer').click()
 }
 top.hidden=false
 addEventListener('hashchange',handle)
 handle()
 // Anchor jumps during initial parsing must not hide the shared navigation.
 const entry=location.hash
 const below=['#org','#faq','#dishes','#b2','#b3','#mission']
 if(!below.includes(entry)){
  const reset=()=>{if(location.hash===entry&&!document.querySelector('dialog[open]'))scrollTo({top:0,behavior:'instant'})}
  requestAnimationFrame(()=>requestAnimationFrame(reset))
 }
 return set
}
