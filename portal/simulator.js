import {baseline,fields,flow,local} from './practice.js'
import {icon} from '../ui/icon.js'
const won=n=>n==null?'미입력':n.toLocaleString('ko-KR')+'원'
const pct=n=>n==null?'미입력':(n/100)+'%'
const count=n=>n==null?'미입력':n+'팩'
const ratio=r=>r.gross?(100*r.profit/r.gross).toFixed(1)+'%':'—'
const seq=i=>String(i+1).padStart(2,'0')
const labels={pass:'통과',hold:'보류',wait:'대기'}
const tabs=['단계별 업무','통제점 설정','회계 분석','분개장']
const summarize=rows=>`<dl class="balances">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`
const metric=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`
const badge=state=>`<span class="flag ${state}">${labels[state]}</span>`
const button=(cmd,text,cl='plain')=>`<button type="button" class="${cl}" data-sim="${cmd}">${text}</button>`
const input=(k,val)=>{
 const [label,min=0,max=1e10]=fields[k],percent=k==='rate'||k==='maxrate'
 const value=val==null?'':percent?val/100:val
 const control=max===1?`<select name="${k}">${['미입력','미확인','확인'].map((x,i)=>`<option value="${i?i-1:''}" ${String(value)===String(i?i-1:'')?'selected':''}>${x}</option>`).join('')}</select>`:
 `<input type="number" name="${k}" min="${min}" max="${percent?100:max}" step="${percent?.01:1}" value="${value}" placeholder="미입력">`
 return `<label>${label}${control}</label>`
}
function evidence(i,r){
 const v=r.values,qty=v.qty
 return [
  [['접수 상품','한결만두 · 손만두'],['주문 수량',count(qty)],['판매 단가',won(v.price)],['주문 금액',v.price&&qty?won(r.gross):'미산정']],
  [['승인 요청액',won(r.gross)],['승인 결과',won(v.approved)],['차이',won(v.approved==null?null:v.approved-r.gross)]],
  [['기초 재고',count(v.stock)],['예약 요청',count(qty)],['기준 잔량',count(v.reserve)],['배정 후 예상',count(v.stock==null?null:v.stock-qty)]],
  [['보냉 검수',v.packed==null?'미입력':v.packed?'확인':'미확인'],['운송장',v.tracking?'SIM-'+v.tracking:'미입력'],['배송비',won(v.freight)],['배송비 상한',won(v.cap)]],
  [['고객 인도',v.received==null?'미입력':v.received?'확인':'미확인'],['소요일',v.days==null?'미입력':v.days+'일'],['기준',v.deadline==null?'미입력':v.deadline+'일 이내']],
  [['적용률 / 상한',pct(v.rate)+' / '+pct(v.maxrate)],['판매 수수료',won(v.rate==null?null:r.fee)],['입금 예정',won(v.rate==null?null:r.net)],['정산서',won(v.statement)]],
  [['통장 입금',won(v.paid)],['정산서와 차이',won(v.paid==null?null:v.paid-r.net)],['공헌이익률',ratio(r)],['최소 기준',v.margin==null?'미입력':v.margin+'%']]
 ][i]
}
function analysis(r){
 const done=r.stop===7
 const rows=[['판매액',r.gross],['상품 원가',r.goods],['판매 수수료',r.fee],['배송비',r.values.freight],['공헌이익',r.profit]]
 const last=r.frames[6]
 const missing=['qty','price','cost','rate','freight'].filter(k=>r.values[k]==null)
 return `<div class="simColumns"><section><h2>${done?'주문 손익':'주문 손익 예상'}</h2>
 ${missing.length?'계산에 필요한 값이 비어 있습니다. '+missing.map(k=>fields[k][0]).join(' · '):rows.map(([label,value],i)=>`<div class="amount"><div>${label}<b>${won(value)}</b></div><i style="width:${Math.min(100,Math.abs(value/r.gross*100))}%;background:${i===0?'#277366':i===4&&value>=0?'#358264':'#b46140'}"></i></div>`).join('')+`<p>공헌이익률 ${ratio(r)} · 판매액에서 상품 원가, 수수료와 배송비를 뺀 금액입니다.</p>`}</section>
 <section><h2>${done?'마감 대조':'보류 시점 잔액'}</h2>
 ${summarize([['통장 입금',won(last.cash)],['판매처 미수금',won(last.receivable)],['배송비 미지급금',won(r.stop>=4?r.values.freight:0)],['가용 재고',count(last.available)],['예약 / 운송 중',count(last.reserved)+' / '+count(last.transit)],['인도 수량',count(last.delivered)]])}
 <p>이 예시에서는 배송비를 별도 지급합니다. 입금액과 공헌이익은 서로 다릅니다.</p></section></div>`
}
function ledger(r){
 let debit=0,credit=0
 const entries=r.frames.flatMap((f,i)=>f.entries.map(([dr,cr,n])=>{
   debit+=n;credit+=n
   return `<tr><td>${flow[i][0]}</td><td>${dr}</td><td>${won(n)}</td><td>${cr}</td><td>${won(n)}</td></tr>`
 }))
 return `<div class="journal"><h2>모의 분개장</h2><p>통과한 단계만 기재합니다. 인도 시점에 매출과 원가를 함께 기록합니다.</p>
 <div class="tableScroll" tabindex="0"><table><thead><tr><th>단계</th><th>차변</th><th>금액</th><th>대변</th><th>금액</th></tr></thead>
 <tbody>${entries.join('')}</tbody><tfoot><tr><th>합계</th><td></td><th>${won(debit)}</th><td></td><th>${won(credit)}</th></tr></tfoot></table></div>
 <p>${entries.length?'차변·대변 차이 '+won(debit-credit):'현재 단계까지 발생한 분개가 없습니다.'} · ${entries.length}건</p></div>`
}
// The public practice accepts only a pack count, never client-provided amounts or PII.
function example(demo){
 const q=new URLSearchParams(location.search)
 const n=q.get('packs')
 if(!demo||q.get('sku')!=='MANDU-06'||!/^([1-9]|1[0-2])$/.test(n))return {...baseline}
 const v={...baseline,qty:Number(n)}
 v.approved=v.qty*v.price
 v.statement=v.paid=local(v).net
 return v
}
let publicState
export function setup(host,api,demo,role){
 let r,tab=0,i=0,timer,playing=false,processing=false,dirty=false,dead=false
 const cancel=()=>{clearTimeout(timer);playing=false}
 const output=msg=>{const el=host.querySelector('[role=status]');if(el)el.textContent=msg}
 function edit(){
  return `<form id="rules"><div class="ruleGrid">${flow.map(([name,,,rule,keys],j)=>`<fieldset><legend>${seq(j)}　${name} ${badge(r.frames[j].stage)}</legend><p>${rule}</p>${keys.map(k=>input(k,r.values[k])).join('')}</fieldset>`).join('')}</div>
  <div class="ruleButtons">${button('match','승인·정산·입금 예시값 맞추기')}<button type="submit">통제점 적용 및 재계산</button></div></form>`
 }
 function page(){
  const [title,owner,task,control,,code]=flow[i],f=r.frames[i]
  return `<div class="simColumns"><section class="sceneStep">
    <div class="cap"><small>단계 ${seq(i)} / 07　·　${owner}</small>${badge(f.stage)}</div>
    <h2>${title}</h2><p>${task}</p>
    <div class="rule ${f.stage}"><b>통제점</b><p>${control}</p>${f.stage==='hold'?`<strong>${f.missing.length?'미입력　'+f.missing.map(k=>fields[k][0]).join(', '):'기준을 충족하지 않아 다음 단계가 정지됐습니다.'}</strong>${button('fix','값 수정하기')}`:''}</div>
    <div class="footnote"><a class="more" target="_blank" rel="noopener" href="../company.html#graph/${code}">${icon(12)}관련 업무 관계도 ↗</a></div>
   </section><section><h2>확인 자료</h2>${summarize(evidence(i,r))}
   <h3>이 단계의 분개</h3>${f.entries.length?f.entries.map(([a,b,v])=>`<p>차변　${a} / 대변　${b} · ${won(v)}</p>`).join(''):'<p>분개 없음</p>'}</section></div>
   <div class="simFoot">${button('prev','← 이전') }<small>${seq(i)} / 07</small>${f.stage==='hold'?button('fix','보류 사유 해결',''):button('next',i===6?'회계 분석 →':'다음 단계 →','')}</div>
   <div class="minis">${metric('가용 재고',count(f.available))+metric('예약 / 운송 중',count(f.reserved)+' / '+count(f.transit))+metric('미수금',won(f.receivable))+metric('통장 입금',won(f.cash))}</div>`
 }
 function render(){
  if(dead)return
  host.innerHTML=`<div class="caseHead"><img src="../assets/dumplings.webp" alt="손만두"><div><small>SIM-1042　/　오픈마켓</small><h2>한결만두 · 손만두 ${count(r.values.qty)}</h2><p>가상 주문 한 건으로 실습합니다. 실제 재고와 장부는 바뀌지 않습니다.</p></div>
   <div class="tools">${button('basic','정상 예시')+button('missing','누락 예시')+button('play',playing?'Ⅱ 일시 정지':'▶ 전 과정 재생','')}</div></div>
   <div class="simTabs">${tabs.map((t,n)=>`<button type="button" data-tab="${n}" aria-pressed="${tab===n}">${t}</button>`).join('')}</div>
   <p role="status"></p>
   <div class="timeline">${flow.map(([name],n)=>`<button type="button" data-step="${n}" class="${r.frames[n].stage}" aria-pressed="${n===i&&tab===0}" ${n>r.stop?'disabled':''}><em>${seq(n)}</em>${name}<small>${labels[r.frames[n].stage]}</small></button>`).join('')}</div>
   <div class="simPage">${tab===0?page():tab===1?edit():tab===2?analysis(r):ledger(r)}</div>
   <div class="simTail">${demo?'':role==='viewer'?'조회 전용':button('save','내 연습 결과 저장')}<small>모의 회계 기준 · 원화 · 부가세와 고정비 제외 · 상품 인도 시 매출 인식</small></div>`
  const prev=host.querySelector('[data-sim=prev]')
  if(prev)prev.disabled=!i
  dirty=false
 }
 function values(){
  const form=host.querySelector('#rules')
  if(!form.reportValidity())return
  const obj={}
  for(const [key,v] of new FormData(form))obj[key]=v===''?null:Math.round(Number(v)*(['rate','maxrate'].includes(key)?100:1))
  return obj
 }
 async function calc(v,save=false){
  processing=true;host.inert=true
  try{
   const result=demo?local(v):await api('simulation',{values:v,save})
   if(dead)return false
   if(demo)publicState=result
   r=result;return true
  }catch(err){output(err.message);return false}
  finally{processing=false;host.inert=false}
 }
 function play(){
   if(dead||!playing)return
   if(i===r.stop){cancel();render();output('보류된 단계에서 재생을 멈췄습니다.');return}
   render()
   timer=setTimeout(()=>{
     if(i===6){tab=2;cancel();render();output('7단계 통과 · 주문 한 건의 정산이 완료됐습니다.');return}
     i++;play()
   },3200)
 }
 host.oninput=()=>{dirty=true}
 host.onsubmit=async e=>{
  e.preventDefault()
  if(processing)return
  const v=values()
  if(v&&await calc(v)){tab=0;i=Math.min(r.stop,6);render();output(r.stop<7?'통제점 재검사 · 보류 항목을 확인하세요.':'통제점 7개를 모두 통과했습니다.');host.scrollIntoView({block:'start'})}
 }
 host.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||processing||b.type==='submit')return
  const cmd=b.dataset.sim
  if(cmd==='match'){
   const v=values();if(!v)return
   if(!v.price||!v.qty||v.rate==null){output('수량, 판매가, 수수료율을 먼저 입력하세요.');return}
   const {gross,net}=local(v),f=host.querySelector('form')
   for(const k of ['approved','statement','paid'])f.elements[k].value=k==='approved'?gross:net
   dirty=true;output('모의 대조 금액을 채웠습니다. 재계산을 누르면 적용됩니다.');return
  }
  if(dirty&&!['basic','missing'].includes(cmd)){output('변경한 값을 적용하려면 먼저 재계산하세요.');return}
  const prior=playing;cancel()
  if(cmd==='play'&&!prior){tab=0;if(i===6||i>=r.stop)i=0;playing=true;play();return}
  if(cmd==='save'){
   if(await calc(r.values,true)){render();output('개인 연습 결과를 서버에 저장했습니다.')}
   return
  }
  if(cmd==='basic'||cmd==='missing'){
   const v=example(demo)
   if(cmd==='missing')Object.assign(v,{tracking:null})
   if(!await calc(v))return
   tab=0;i=cmd==='basic'?0:r.stop
  }
  if(b.dataset.tab!==undefined)tab=Number(b.dataset.tab)
  if(b.dataset.step!==undefined){tab=0;i=Number(b.dataset.step)}
  if(cmd==='prev')i=Math.max(0,i-1)
  if(cmd==='next'){if(i===6)tab=2;else i=Math.min(r.stop,i+1)}
  if(cmd==='fix')tab=1
  render()
  if(cmd==='fix'){
   const key=r.frames[i].missing[0]
   const control=key?host.querySelector('form').elements[key]:host.querySelectorAll('fieldset')[i].querySelector('input,select')
   control?.focus()
  }
 }
 async function init(){
  try{r=demo?(publicState||local(example(demo))):await api('simulation');render()}
  catch(err){host.textContent=err.message}
 }
 init()
 return ()=>{cancel();dead=true}
}
