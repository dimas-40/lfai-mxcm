import {icon} from "../ui/icon.js"
import {objects,edges,route,findByCode} from './ontology.js'
import {orbit} from './orbit.js'

const $=id=>document.getElementById(id)
const playIcon='<svg viewBox="0 0 24 24"><path d="M6 3 21 12 6 21Z"/></svg>'
const pauseIcon='<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>'
const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>'
const compact=matchMedia('(max-width:840px),(max-height:560px)')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const swatch=o=>`<i class="kg-dot" style="--o:${o.color}"></i>`
const pos=i=>(i%3)*50+'% '+Math.floor(i/3)*50+'%'
const world=$('network')

export function createViewer(dialog,goTo){
  let selected=6,trace=false,timer=0,spin=true,stack=[],onReturn=null
  const input=$('kgQuery'),results=$('kgResults'),panel=$('kgPanel')
  const scene=orbit(world,{
    choose:i=>{stop();setSpin(false);choose(i,{orient:false})},
    touch:()=>{stop();setSpin(false);hideMenu()}
  })
  function showPanel(show){
    dialog.classList.toggle('collapsed',!show)
    panel.hidden=!show;$('kgPeek').hidden=show
    scene.resize()
  }
  function setSpin(value){
    spin=value;scene.spin(value)
    $('kgSpin').innerHTML=spin?pauseIcon:playIcon
    $('kgSpin').setAttribute('aria-label',spin?'회전 일시 정지':'자동 회전 시작')
    $('kgSpin').title=$('kgSpin').getAttribute('aria-label')
  }
  function stop(){
    clearInterval(timer);timer=0
    $('kgPlay').innerHTML=playIcon
    $('kgPlay').setAttribute('aria-label','상품화 과정 재생')
  }
  function setTrace(v){
    trace=v;$('kgTrace').setAttribute('aria-pressed',String(v))
    scene.trace(v)
    $('kgCount').textContent=v?'발굴부터 배송까지 · 핵심 5단계':`노드 ${objects.length} · 관계 ${edges.length}`
  }
  function updateURL(i){
    const path='#graph/'+objects[i].code
    if(location.hash!==path)history.replaceState(history.state,'',path)
  }
  function renderRecord(){
    const o=objects[selected]
    const rec=$('record')
    rec.style.setProperty('--o',o.color)
    $('kgCode').textContent=o.code
    $('kgPrev').disabled=stack.length===0
    rec.innerHTML=`
      <div class="kg-media">
       <div class="kg-object" style="--pos:${pos(o.group)}" aria-hidden="true">${icon(o.group)}</div>
       <div><div class="kg-tag">${o.en.toUpperCase()}</div><h3>${o.name}</h3><div class="kg-type">${o.kind} · ${o.label}</div></div>
      </div>
      <strong>${o.value}</strong><p>${o.note}</p>
      <dl><dt>대상</dt><dd>${o.source}</dd><dt>기준</dt><dd>${o.basis}</dd><dt>상태</dt><dd>가상 자료</dd></dl>`
    const linked=edges.filter(([a,b])=>a===selected||b===selected)
    $('kgRelated').textContent='연결된 항목 '+linked.length
    $('kgLinks').replaceChildren()
    for(const [a,b,rel] of linked){
      const incoming=b===selected,other=objects[incoming?a:b]
      const el=document.createElement('button')
      el.className=incoming?'inward':'outward';el.style.setProperty('--o',other.color)
      el.innerHTML=`${swatch(other)}<b>${other.name}</b><span>${rel}</span>${arrow}`
      el.title=`${objects[a].name} → ${rel} → ${objects[b].name}`
      el.setAttribute('aria-label',el.title)
      el.onclick=()=>follow(other.i)
      $('kgLinks').append(el)
    }
    $('kgPeek').firstElementChild.innerHTML='<b>'+o.name+'</b><small>'+o.code+' · '+o.value+'</small>'
    $('kgPeek').firstElementChild.style.color=o.color
    $('kgView').querySelector('span').textContent=['발굴','발굴','기획','생산','생산','판매','배송','배송','배송'][o.group]+' 단계 보기'
    $('kgTrail').querySelectorAll('button').forEach((b,j)=>{
      if(route[j]===selected)b.setAttribute('aria-current','step')
      else b.removeAttribute('aria-current')
    })
    dialog.querySelector('.kg-info').scrollTop=0
  }
  function choose(i,{orient=true,remember=true,show=true,save=true}={}){
    if(remember&&selected!==i){stack.push(selected);if(stack.length>50)stack.shift()}
    if(!route.includes(i)&&trace)setTrace(false)
    selected=i
    hideMenu()
    renderRecord();showPanel(show)
    scene.select(i,orient||compact.matches&&show)
    if(save)updateURL(i)
  }
  function follow(i){
    stop();setSpin(false);choose(i)
  }
  const checks=['원산지','원가','위생','정책','정산']
  ;[17,26,35,8,44].forEach((id,k)=>{
    const b=document.createElement('button')
    b.innerHTML='<small>I'+(k+1)+'</small>'+checks[k]
    b.onclick=()=>{follow(id);$('kgChecks').open=false}
    $('kgChecks').querySelector('div').append(b)
  })
  $('kgPrev').onclick=()=>{if(stack.length){stop();setSpin(false);choose(stack.pop(),{remember:false})}}
  $('kgHide').onclick=()=>{stop();showPanel(false);$('kgPeek').focus({preventScroll:true})}
  $('kgPeek').onclick=()=>{stop();showPanel(true)}
  $('kgView').onclick=()=>{onReturn=[1,1,2,3,3,4,5,5,5][objects[selected].group];dialog.close()}
  $('kgSpin').onclick=()=>{stop();setSpin(!spin)}
  $('kgMinus').onclick=()=>scene.scale(.83)
  $('kgPlus').onclick=()=>scene.scale(1.2)
  $('kgFit').onclick=()=>{stop();scene.reset();setSpin(false)}
  $('kgTrace').onclick=()=>{
    stop();hideMenu();setTrace(!trace);setSpin(false)
    if(trace)choose(1,{show:!compact.matches});else scene.reset()
  }
  route.forEach((i,j)=>{
    const b=document.createElement('button')
    b.innerHTML='<small>0'+(j+1)+'</small>'+objects[i].label
    b.onclick=()=>follow(i)
    b.setAttribute('aria-label',objects[i].label)
    if(j)$('kgTrail').append(document.createElement('i'))
    $('kgTrail').append(b)
  })
  $('kgPlay').onclick=()=>{
    if(timer){stop();return}
    setSpin(false);setTrace(true)
    let n=0
    function next(){
      choose(route[n],{show:!compact.matches})
      if(++n===route.length)stop()
    }
    next()
    timer=setInterval(next,2800)
    $('kgPlay').innerHTML=pauseIcon
    $('kgPlay').setAttribute('aria-label','상품화 과정 일시 정지')
  }
  function hideMenu(){
    input.value='';results.hidden=true
    input.setAttribute('aria-expanded','false');$('kgIndex').setAttribute('aria-expanded','false')
  }
  function showMenu(){
    if(compact.matches&&!panel.hidden)showPanel(false)
    const q=input.value.toLowerCase().replace(/\s/g,'')
    results.hidden=false;results.replaceChildren()
    input.setAttribute('aria-expanded','true');$('kgIndex').setAttribute('aria-expanded','true')
    const list=objects.filter(o=>[o.label,o.en,o.name,o.value,o.code].join(' ').toLowerCase().replace(/\s/g,'').includes(q))
    for(const o of list){
      const el=document.createElement('button')
      if(selected===o.i)el.setAttribute('aria-current','true')
      el.innerHTML=swatch(o)+'<span>'+o.name+'</span><span class="kg-type">'+o.code+'</span>'
      el.onclick=()=>{follow(o.i);input.blur()}
      results.append(el)
    }
    if(!list.length)results.innerHTML='<p>검색 조건과 일치하는 객체가 없습니다.</p>'
    results.scrollTop=0
  }
  input.onfocus=input.oninput=input.onclick=showMenu
  input.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click()}
    if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}
  }
  results.onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
    if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||input).focus()}
  }
  $('kgIndex').onclick=()=>{if(results.hidden)showMenu();else hideMenu()}
  dialog.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.kg-search,#kgIndex'))hideMenu()
  })
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!results.hidden){e.preventDefault();hideMenu();input.blur();return}
    if(e.target===input||results.contains(e.target))return
    if(e.key==='/'){e.preventDefault();input.focus()}
    if(e.key==='+'||e.key==='-')scene.scale(e.key==='+'?1.2:.83)
  })
  compact.addEventListener('change',()=>{if(dialog.open)showPanel(!compact.matches)})
  motion.addEventListener('change',()=>{if(motion.matches)setSpin(false)})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  dialog.addEventListener('close',()=>{
    stop();scene.stop();hideMenu()
    if(!onReturn&&(location.hash.startsWith('#graph')||location.hash==='#ledger')){
      if(history.state?.kgFromLab)history.back()
      else history.replaceState(null,'',location.pathname+location.search+'#business')
    }
    if(onReturn){goTo(onReturn);onReturn=null}
  })
  return {open(id,deep){
    const direct=typeof id==='string'?findByCode(id):id
    $('kgChecks').open=false
    stack=[];stop();setTrace(false)
    const general=direct==null||(!deep&&direct===6)
    if(!deep&&!location.hash.startsWith('#graph'))history.pushState({kgFromLab:true},'','#graph')
    scene.start();scene.reset()
    setSpin(general&&!motion.matches)
    choose(direct??6,{orient:!general,remember:false,show:!compact.matches||!general,save:!general})
  }}
}
