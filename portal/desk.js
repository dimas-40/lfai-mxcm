import {setup} from './simulator.js?v=pages1'
let releasePractice
import {demo, layout, logo, esc, label, channel, status, money, packing} from './views.js?v=pages1'

const $=id=>document.getElementById(id),app=$('app'),panel=$('panel')
const paths=['overview','products','stock','shipping','settlement','activity','automation','order']
const routePage=()=>Math.max(0,paths.indexOf(location.hash.slice(1)))
function gotoPage(next){
 if(next===page)return
 history.pushState(null,'','#'+paths[next])
 routeChanged()
}
function routeChanged(){
 if(panel.open)panel.close()
 page=routePage()
 if(!s)return
 paint()
 scrollTo(0,0)
 app.querySelector('nav [aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
addEventListener('hashchange',routeChanged)
let s,page=routePage(),sandbox,timer,refreshTimer
const formData=f=>Object.fromEntries(new FormData(f))
function notice(text){
 const el=$('notice')
 el.textContent=text;el.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,4800)
}
function modal(title,html){
 panel.innerHTML=`<button class="close" aria-label="닫기">×</button><h2 id="dialogTitle">${title}</h2>${html}`
 panel.querySelector('.close').onclick=()=>panel.close()
 panel.showModal()
}
panel.onclose=()=>panel.replaceChildren()
async function api(resource,payload){
 const opts={cache:'no-store'}
 if(payload)Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':s?.me.csrf||''},body:JSON.stringify(payload)})
 let r,data
 try{
   r=await fetch('/api/'+resource,opts)
   data=await r.json()
 }catch{throw Error('서버 응답을 확인할 수 없습니다. 새로고침 후 기록을 확인하세요.')}
 if(!r.ok){
   if(r.status===401&&resource!=='login')login()
   throw Error(data.message||'요청을 처리할 수 없습니다.')
 }
 return data
}
function login(){
 releasePractice?.();s=null;page=routePage()
 clearTimeout(refreshTimer)
 if(panel.open)panel.close()
 app.innerHTML=`<div class="login"><div>${logo}<h1>직원 로그인</h1><p>설치 서버에 등록된 계정으로 접속하세요.</p>
 <form id="login" method="post"><label>아이디<input name="username" autocomplete="username" required maxlength="48"></label>
 <label>비밀번호<input name="password" type="password" autocomplete="current-password" required maxlength="128"></label>
 <button>로그인</button><p role="alert"></p></form><a href="../index.html">← 공개 웹사이트</a></div></div>`
 $('login').onsubmit=async e=>{
   e.preventDefault()
   const f=e.currentTarget,b=f.querySelector('button')
   b.disabled=true
   try{await api('login',formData(f));await load()}
   catch(err){f.querySelector('[role=alert]').textContent=err.message}
   finally{b.disabled=false}
 }
}
async function load(){
 if(demo){
   sandbox=await import('./demo.js')
   s=sandbox.sample
 }else{
   s=await api('desk')
   clearTimeout(refreshTimer)
   refreshTimer=setTimeout(()=>{location.reload()},30*60*1000)
 }
 paint()
}
function paint(){
 releasePractice?.()
 app.innerHTML=layout(s,page)
 if(page===7)releasePractice=setup($('simulator'),api,demo,s.me.role)
 document.title=app.querySelector('h1').textContent+' · MXCM 업무 포털'
 if($('search'))$('search').oninput=e=>{
   const q=e.target.value.trim().toLowerCase()
   app.querySelectorAll('.row').forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(q))
 }
}
const help=`<ol><li><b>제안·상품</b>에서 제안서를 등록하거나 JSON 파일을 불러옵니다. 기획에 착수한 뒤 원가, 판매가와 검토서 번호를 기록해 승인합니다.</li>
<li><b>생산·재고</b>에서 생산 번호와 수량을 입력해 입고합니다. 주문 등록 시 앞서 입고한 생산분부터 자동으로 배정됩니다.</li>
<li><b>주문·배송</b>에서 검수 기록과 운송장을 확인해 출고합니다. 출고 전 주문을 취소하면 배정한 재고가 복원됩니다. 배송 결과를 확인하고 완료를 기록합니다.</li>
<li><b>정산</b>에서 수수료를 확인하고 입금 내역과 대조한 뒤 증빙 번호를 기록합니다. 정산 자료를 CSV로 저장할 수 있습니다.</li>
<li><b>자동화</b>에서 재고 보충과 처리 기한이 된 업무를 확인합니다. 업무가 처리되면 해당 항목은 자동으로 해소됩니다. 최근 7일 보고서는 처리 기록을 기준으로 집계합니다.</li>
<li><b>활동 기록</b>에서 작업자와 처리 시각을 확인합니다. 설치본의 관리자는 감사 원장을 검증할 수 있습니다.</li></ol>
<p>제안 검토 2일, 기획·보류 재검토 3일, 출고 1일, 배송 2일, 입금 대조 7일을 각 단계의 기본 기한으로 사용합니다. 달력 날짜 기준입니다.</p>
<p>담당 역할에 따라 처리 버튼이 달라집니다. 상단 새로고침 버튼으로 동료의 작업을 불러오세요.</p>`
app.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b||!s)return
 try{
  if(b.hasAttribute('data-page')){
    gotoPage(Number(b.dataset.page))
  }
  if(b.dataset.op)edit(b.dataset.op,Number(b.dataset.id))
  if(b.id==='sync'){await load();notice(demo?'체험 기록을 다시 표시했습니다.':'최신 기록을 불러왔습니다.')}
  if(b.id==='help')modal('업무 처리 순서',page===7?'<p>전 과정 재생을 눌러 가상 주문을 따라가세요. 누락 예시에서 운송장 번호를 채우고 재계산하면 보류가 해제됩니다. 금액과 통제 기준을 바꿔 주문 손익과 분개장도 확인할 수 있습니다.</p>':help)
  if(b.id==='verify'){
    const r=await api('audit')
    modal('감사 원장 검증',`<p>${r.count}건 · ${r.ok?'연결 일치':'검증 실패, 관리자 점검 필요'}</p><code>${esc(r.head)}</code>`)
  }
  if(b.id==='csv')csv()
  if(b.id==='scan'){
   b.disabled=true
   try{
    const result=await api('scan',{})
    await load()
    notice('점검 완료 · 신규 '+result.opened+'건 · 해소 '+result.closed+'건')
   }finally{b.disabled=false}
  }
  if(b.id==='exit'){
   if(demo)modal('직원 접속 안내','<p>직원 계정은 회사에서 제공한 설치 서버의 <b>/portal/</b> 주소에서 사용합니다. 사내 접속 주소와 계정은 운영 담당자에게 확인하세요.</p><p>공개 체험 화면은 설치 서버에 연결되지 않습니다.</p>')
   else{await api('logout',{});login()}
  }
 }catch(err){notice(err.message)}
})
function csv(){
 const cell=x=>{
   const t=String(x)
   return '"'+(/^\s*[=+@\-\t\r\n]/.test(t)?"'":'')+t.replaceAll('"','""')+'"'
 }
 const rows=[['등록일','채널','주문 번호','상품','수량','주문액','수수료','차감 후','상태','증빙 번호']]
 for(const o of s.orders)if(['delivered','settled'].includes(o.stage))
  rows.push([o.created,o.channel,o.ref,s.products.find(p=>p.id===o.product).name,o.qty,o.gross,o.fee,o.gross-o.fee,status[o.stage],o.proof])
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download=`mxcm-${demo?'demo-':''}${s.today}.csv`;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function edit(op,id){
 const order=['ship','cancel','deliver','settle'].includes(op)
 const r=(order?s.orders:s.products).find(row=>row.id===id)
 const product=order?s.products.find(p=>p.id===r.product):r
 const rev=r?.rev
 const field=(key,title,value='',attr='maxlength="60"')=>`<label>${title}<input name="${key}" ${attr} ${['detail','contact'].includes(key)?'':'required'} value="${demo?esc(value):''}"></label>`
 const num=(key,title,value,min=1,max=100000)=>field(key,title,value,`type="number" min="${min}" max="${max}" step="1"`)
 const tick=text=>`<label class="check"><input type="checkbox" name="checked" required>${text}</label>`
 const forms={
  submit:()=>`<label class="file">제안서 불러오기 (JSON) <input type="file" id="file" accept=".json,application/json"></label>`+
    field('market','시장명')+field('shop','점포 또는 단체명')+field('name','메뉴명')+field('contact','회신 이메일 (선택)','','type="email" maxlength="100"')+field('detail','제안 내용 (선택)','','maxlength="350"'),
  plan:()=>'<p>기획 담당자로 배정됩니다. 시제품과 판매 조건을 검토하세요.</p>',
  hold:()=>field('note','보류 사유','시제품 추가 검토','maxlength="200"'),
  approve:()=>field('agreement','상호·조리법 사용 계약 번호','계약-011')+field('spec','표준 조리법·관능 평가 기준서 번호','규격-202')+field('partner','생산처·위생 관리 검토 자료','위탁 생산 검토-031')+field('storage','보관 조건·소비기한 근거 자료','보관 시험-03')+num('cost','단위 원가 (원)',4500,1,1e8)+num('price','판매가 (원)',7900,1,1e8)+num('threshold','재고 보충 기준 (개)',20,0)+field('note','검토서 번호','검토-002','maxlength="200"')+tick('상품 규격, 표시 사항과 판매 조건을 검토했습니다.'),
  stock:()=>field('batch','생산 번호','LOT-'+(101+s.lots.length))+num('qty','입고 수량',30),
  order:()=>`<p>가용 재고 ${r.stock}개 · 단가 ${money(r.price)}</p><label>판매 채널<select name="channel">${channel.map(c=>'<option>'+c+'</option>').join('')}</select></label>`+field('ref','채널 주문 번호','MX-'+(200+s.orders.length))+num('qty','주문 수량',1,1,Math.min(100000,r.stock))+field('percent','판매 수수료율 (%)',3,'type="number" min="0" max="100" step="0.01"')+'<p id="pack"></p><p id="calc"></p>',
  ship:()=>`<p>배정 내역　${esc(r.picks)}</p><p>${packing[r.channel]}</p>`+field('tracking','운송장 번호','DEMO-'+(110+r.id))+field('zone','배송 권역','서울 서부')+field('inspection','보냉·포장 검수 기록 번호','검수-01')+tick('배정 수량, 제품별 보관 조건과 포장 상태를 검수했습니다.'),
  cancel:()=>'<p>주문을 취소하고 배정 수량을 원래 생산분에 돌려놓습니다.</p>'+field('proof','취소 사유','고객 요청'),
  deliver:()=>`<p>운송장 ${esc(r.tracking)}의 배송 완료를 기록합니다.</p>`,
  settle:()=>`<p>주문액 ${money(r.gross)} · 수수료 ${money(r.fee)}<br>수수료 차감 후 ${money(r.gross-r.fee)}</p><p>기타 공제와 실제 입금 내역을 대조한 뒤 기록하세요.</p>`+field('proof','대조 자료 번호','정산-'+r.id)
 }
 modal(label[op],`${demo?'<p>체험 모드 · 가상 자료만 입력하세요.</p>':''}${r?`<h3>${esc(product.name)}${order?' · '+esc(r.ref)+' · '+r.qty+'개':''}</h3>`:''}
 <form id="work" method="dialog">${forms[op]()}<p role="alert" id="error"></p><button>${label[op]}</button></form>`)
 const f=$('work'),err=$('error')
 if(op==='submit')$('file').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   try{
     if(file.size>8192)throw Error()
     const d=JSON.parse(await file.text())
     for(const key of ['market','shop','name','detail','contact']){
       const v=d[key]??''
       const el=f.elements.namedItem(key)
       if(typeof v!=='string'||v.length>el.maxLength||el.required&&!v.trim())throw Error()
     }
     for(const key of ['market','shop','name','detail','contact'])f.elements.namedItem(key).value=d[key]||''
     err.textContent='내용을 확인한 후 등록하세요.'
   }catch{f.reset();err.textContent='제안서 파일 형식과 크기를 확인하세요.'}
 }
 if(op==='order'){
   f.oninput=()=>{
    const v=formData(f),gross=r.price*Number(v.qty),fee=Math.round(gross*Math.round(Number(v.percent)*100)/10000)
    $('pack').textContent=packing[v.channel]
    $('calc').textContent=`주문액 ${money(gross)} · 수수료 ${money(fee)} · 원가와 수수료 차감 후 ${money(gross-fee-r.cost*Number(v.qty))}`
   }
   f.oninput()
 }
 f.onsubmit=async e=>{
   e.preventDefault()
   const d=formData(f),button=f.querySelector('button')
   if(d.checked)d.checked=true
   for(const key of ['cost','price','qty','threshold'])if(key in d)d[key]=Number(d[key])
   if('percent' in d){d.bps=Math.round(Number(d.percent)*100);delete d.percent}
   if(r)Object.assign(d,{id,rev})
   d.op=op;button.disabled=true
   let result
   try{
     result=demo?sandbox.run(d):await api('work',d)
   }catch(ex){err.textContent=ex.message;button.disabled=false;return}
   panel.close()
   if(op==='submit')page=1
   if(op==='order')page=3
   if(page!==routePage())history.replaceState(null,'','#'+paths[page])
   try{await load();notice(result.ref+' · '+label[op]+' 완료')}
   catch{notice('처리되었습니다. 최신 목록을 불러오려면 새로고침하세요.')}
 }
}
addEventListener('pageshow',e=>{if(!demo&&e.persisted)location.reload()})
load().catch(err=>{
 if($('login'))return
 app.innerHTML='<div class="wait"><p></p><button>다시 연결</button></div>'
 app.querySelector('p').textContent=err.message
 app.querySelector('button').onclick=()=>location.reload()
})
