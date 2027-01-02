import {preview} from './automation.js'
import {icon} from '../ui/icon.js'
export const demo=document.documentElement.dataset.host==='pages'
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const money=n=>n.toLocaleString('ko-KR')+'원'
export const channel=['자사몰','오픈마켓','오프라인','지역 제휴']
export const packing={
 '자사몰':'1~2인용 소포장 · 새벽 배송 권역과 보냉 조건 확인',
 '오픈마켓':'상세 페이지의 수량 · 묶음 포장과 배송비 대조',
 '오프라인':'납품 단위 · 냉장 진열 조건과 선물 세트 규격 확인',
 '지역 제휴':'상인회 행사 일정 · 상품권 사용 가능 여부와 정산 근거 확인'
}
export const label={practice:'모의 주문 저장',scan:'자동 점검',submit:'제안 등록',plan:'기획 착수',hold:'보류',approve:'상품 승인',stock:'입고 등록',order:'주문 등록',ship:'출고 처리',cancel:'주문 취소',deliver:'배송 완료',settle:'정산 확인',
 login:'로그인',logout:'로그아웃','user.add':'계정 생성','user.change':'계정 변경',restore:'백업 복원',operation:'업무 실행'}
export const status={new:'신규 제안',planning:'기획 중',hold:'보류',active:'판매 승인',queued:'출고 대기',shipped:'배송 중',delivered:'정산 대기',settled:'정산 확인',cancelled:'취소'}
const roles={admin:'관리자',merch:'상품 기획',fulfil:'물류',finance:'정산',viewer:'조회'}
const titles=['운영 현황','제안·상품','생산·재고','주문·배송','정산','활동 기록','자동화','주문 실습']
const paths=['','V-01','P-03','L-06','G-44','G-08']
export const logo=' <a class="brand" href="../index.html"><img src="../assets/mxcm/mark-3d-small.webp" width="33" height="33" alt="">맥스커머스</a>'
const badge=t=>`<span class="chip ${t}">${status[t]}</span>`
const sum=(rows,key)=>rows.reduce((n,r)=>n+key(r),0)
const net=o=>o.gross-o.fee
const empty=(text='아직 등록된 항목이 없습니다.')=>`<p class="empty">${text}</p>`
const btn=(action,row,alt='')=>`<button class="small ${['hold','cancel'].includes(action)?'neutral':''}" data-op="${action}" data-id="${row?.id||0}">${alt||label[action]}</button>`
const related=(page,text)=>`<a class="more" href="../company.html#graph${page?'/'+paths[page]:''}" target="_blank" rel="noopener">${icon(12)}${text} ↗</a>`
export function layout(s,page){
 const {products,orders,lots,log,me,today}=s
 const allowed=op=>s.allowed.includes(op)
 const product=id=>products.find(p=>p.id===id)
 const active=products.filter(p=>p.stage==='active')
 const low=active.filter(p=>p.stock<=p.threshold)
 const pending=orders.filter(o=>o.stage==='delivered')
 const valid=orders.filter(o=>o.stage!=='cancelled')
 const queued=orders.filter(o=>o.stage==='queued')
 const newItems=products.filter(p=>p.stage!=='active')
 const ok=(op,r)=>allowed(op)?btn(op,r):''
 const actions=r=>({new:['plan','hold'],planning:['approve','hold'],active:r.stock?['stock','order']:['stock'],hold:['plan'],queued:['ship','cancel'],shipped:['deliver'],delivered:['settle']}[r.stage]||[]).map(op=>ok(op,r)).join('')
 const due=r=>!r.due?'':`<small class="${r.due<=today?'urgent':''}">${r.due===today?'오늘':r.due.slice(5).replace('-','.')}${r.due<today?' 지연':'까지'}</small>`
 const nav=(id,html)=>`<button data-page="${id}" ${page===id?'aria-current="page"':''}>${html}</button>`
 const autoCount=(s.auto||preview(s)).inbox.length
 const top=`<aside>${logo}<span class="caption">MXCM　 /　 업무 포털</span>
   <nav aria-label="업무 메뉴">${titles.map((t,i)=>nav(i,icon([9,0,4,6,10,8,12,5][i])+t+(i===6?`<i class="counter">${autoCount}</i>`:''))).join('')}</nav>
   <div class="asideFoot">${related(0,'상품 온톨로지')}<a href="../index.html">장터 홈 ↗</a></div></aside>
   <main><header><div><span class="dot"></span>${demo?'체험 모드':'업무 서버'}<time>${today.replaceAll('-','. ')}</time></div>
   <div>${esc(me.username)} · ${roles[me.role]}<button id="exit">${demo?'직원 접속 안내':'로그아웃'}</button></div></header>
   <div class="body">${demo?'<div class="banner">가상 자료만 사용하세요. 새로고침하면 실습이 초기화됩니다.</div>':''}
   <div class="title"><h1>${page===7?'주문 시뮬레이션':titles[page]}</h1><div class="tools"><button class="plain" id="help">이용 안내</button>
   <button class="plain" id="sync" aria-label="최근 기록 불러오기" title="최근 기록 불러오기">${icon(11)}</button>${page===6&&!demo&&me.role==='admin'?'<button id="scan">지금 점검</button>':page===4?'<button id="csv">CSV 저장</button>':page===5&&me.role==='admin'&&!demo?'<button id="verify">원장 검증</button>':page<2&&allowed('submit')?btn('submit',null,'＋ 제안 등록'):''}</div></div>`
 const wrap=(title,aside,html,cl='')=>`<section class="box ${cl}"><div class="cap"><h2>${title}</h2>${aside}</div>${html}</section>`
 const queue=[...newItems,...orders.filter(o=>o.due)].sort((a,b)=>a.due.localeCompare(b.due))
 const kpi=(link,name,value,caption)=>nav(link,`<span>${name}</span><strong>${value}</strong><small>${caption}　↗</small>`)
 function overview(){
   const total=sum(valid,o=>o.gross)
   const agenda=queue.slice(0,6).map(r=>{
     const p=r.product?product(r.product):r
     const first={new:'plan',planning:'approve',hold:'plan',queued:'ship',shipped:'deliver',delivered:'settle'}[r.stage]
     return `<div class="task">${badge(r.stage)}<div><b>${esc(p.name)}</b><small>${esc(r.ref?r.channel+' · '+r.ref+' · '+r.qty+'개':p.shop)}</small></div>${due(r)}
     ${ok(first,r)||nav(r.product?r.stage==='delivered'?4:3:1,'보기')}</div>`
   }).join('')
   const bars=channel.map((name,i)=>{
     const gross=sum(valid.filter(o=>o.channel===name),o=>o.gross)
     return `<div class="bar"><div>${name}<b>${money(gross)}</b></div><div><i style="width:${100*gross/(total||1)}%;--c:var(--c${i})"></i></div></div>`
   }).join('')
   return `<div class="autoLink">${nav(7,icon(5)+'주문 한 건 시뮬레이션 →')}${nav(6,icon(12)+'자동 점검 · 처리 필요 '+autoCount+'건　→')}</div><div class="stats">${kpi(1,'검토할 제안',newItems.length+'건','보류 포함')+kpi(3,'출고 대기',queued.length+'건','주문별 확인')+kpi(2,'재고 보충',low.length+'종','기준 수량 이하')+kpi(4,'정산 대기액',money(sum(pending,net)),pending.length+'건 · 수수료 차감')}</div>
    <div class="grid"><div>${wrap('처리 예정',`<small>기한순 · ${Math.min(6,queue.length)} / ${queue.length}건</small>`,agenda||empty('처리할 업무가 없습니다.'))}
    ${wrap('재고 보충 대상',nav(2,'전체 재고 →'),low.map(p=>`<div class="task low"><div><b>${esc(p.name)}</b><small>보충 기준 ${p.threshold}개</small></div><strong>${p.stock}개</strong>${ok('stock',p)}</div>`).join('')||empty('기준 수량 이하인 상품이 없습니다.'))}</div>
    <div>${wrap('채널별 주문액','<small>누적 · 취소 제외</small>',`<strong class="total">${money(total)}</strong>${bars}`)}
    <section class="map"><h2>상품의 연결 구조</h2><p>점포와 생산, 물류와 정산을 잇는<br>업무 관계를 확인하세요.</p>${related(0,'3D 관계도')}</section></div></div>`
 }
 const rows=(arr,render)=>arr.length?arr.map(render).join(''):empty()
 function item(p){
   return `<article class="row"><div>${badge(p.stage)}　${due(p)}<h3>${esc(p.name)}</h3><p>${esc(p.market)} · ${esc(p.shop)} · P-${p.id}${p.owner?' · '+esc(p.owner):''}</p>
   ${p.stage==='active'?`<p>원가 ${money(p.cost)} · 판매가 ${money(p.price)} · 가용 ${p.stock}개</p>`:''}
   ${p.quality?.spec?`<p>규격 ${esc(p.quality.spec)} · ${esc(p.quality.partner)} · ${esc(p.quality.storage)}${p.quality.agreement?' · 사용 계약 '+esc(p.quality.agreement):''}</p>`:''}
   ${[p.contact,p.detail,p.note].filter(Boolean).map(v=>`<p>${esc(v)}</p>`).join('')}</div>
   <div class="tools">${actions(p)}</div></article>`
 }
 function line(o){
   return `<article class="row"><div>${badge(o.stage)}　${due(o)}<h3>${esc(product(o.product).name)} · ${o.qty}개</h3>
   <p>${esc(o.channel)} · ${esc(o.ref)} · O-${o.id} · ${o.created}</p>
   <p>주문액 ${money(o.gross)} · 수수료 ${money(o.fee)}${o.stage==='cancelled'?'':' · 차감 후 '+money(net(o))}</p>
   <p>${o.stage==='cancelled'?'배정 해제':'배정'}　${esc(o.picks)}${o.tracking?' · 운송장 '+esc(o.tracking):''}</p>
   ${o.stage==='queued'?'<p>'+packing[o.channel]+'</p>':''}
   ${o.quality?.zone?`<p>배송 권역 ${esc(o.quality.zone)} · 보냉 검수 ${esc(o.quality.inspection)}</p>`:''}
   ${o.proof?`<p>${o.stage==='cancelled'?'취소 사유':'대조 자료'}　${esc(o.proof)}</p>`:''}</div><div class="tools">${actions(o)}</div></article>`
 }
 const find='<input id="search" type="search" aria-label="목록 검색" placeholder="메뉴명, 주문 번호 등으로 검색">'
  function automation(){
   const a=s.auto||preview(s)
   const last=demo?'가상 자료로 계산한 결과입니다.':`최근 점검　${esc(a.updated.slice(0,16).replace('T',' '))} · ${({startup:'서버 기동',event:'업무 처리',timer:'정기 점검',manual:'관리자 점검'})[a.trigger]}`
   const rules=`<section class="map engine"><h2>${demo?'자동화 규칙 체험':'자동 점검과 업무 배정'}</h2><p>승인된 상품의 재고가 기준 수량 이하이거나 업무 기한이 되면 담당 부서의 처리 목록에 추가합니다. 문제가 해소되면 목록에서 자동으로 제외합니다.</p><small>${last}</small></section>`
   const task=t=>{
     const id=Number(t.ref.slice(2))
     const r=t.ref.startsWith('P')?product(id):orders.find(o=>o.id===id)
     if(!r)return ''
     const p=r.product?product(r.product):r
     return `<article class="row"><div><b>${esc(p.name)} · ${label[t.op]}</b><p>${roles[t.role]} · ${esc(t.ref)} · ${t.op==='stock'?'가용 '+p.stock+'개 / 기준 '+p.threshold+'개':esc(t.due)+'까지'}${r.ref?' · '+esc(r.ref):''}</p></div>${ok(t.op,r)}</article>`
   }
   const tasks=wrap('처리 필요 '+a.inbox.length+'건',demo?'<small>체험용</small>':'<small>처리 직후 및 10분마다 점검</small>',rows(a.inbox,task))
   const closed=wrap('최근 해소 내역','<small>최대 10건</small>',rows(a.closed,t=>`<article class="row"><b>${esc(t.ref)} · ${label[t.op]}</b><small>${esc(t.closed.slice(0,16).replace('T',' '))}</small></article>`))
   const review=wrap('최근 7일 실적',`<small>${esc(a.start)} ~ ${esc(demo?s.today:a.updated.slice(0,10))}</small>`,
     `<p>제안 ${a.proposals}건 · 참여 시장 ${a.markets}곳 · 상품 승인 ${a.approved}건</p><strong class="total">${money(a.net)}</strong><p>정산 확인액 · 판매 수수료 차감 기준</p><h3 class="sub">판매처별 주문</h3>`+
     rows(a.channels,c=>`<article class="row"><div><b>${esc(c.channel)} · ${c.n}건</b><p>주문액 ${money(c.gross)} · 수수료 ${money(c.fee)}</p></div></article>`)+
     '<p>주문은 등록일, 정산은 확인일 기준입니다. 취소된 주문은 제외합니다.</p>')
   return rules+`<div class="grid"><div>${tasks}${demo?'':closed}</div><div>${review}${wrap('처리 기준',related(5,'관계도'),'<p>상품 기획팀은 제안·사용 계약과 생산 규격을 확인합니다. 물류팀은 생산분별 재고와 보냉 검수, 배송 상태를 관리하고 정산 담당자는 입금 내역을 대조합니다.</p>')}</div></div>`
 }
 const render=[
   overview,
   ()=>wrap('등록 상품 '+products.length+'건',related(1,'점포 발굴'),find+rows(products,item)),
   ()=>wrap('상품별 재고',related(2,'생산 관리'),find+rows(active,item))+wrap('생산 번호별 이력','<small>입고 순서대로 자동 배정</small>',rows(lots,l=>`<article class="row"><div><b>${esc(product(l.product).name)} · ${esc(l.batch)}</b><p>${l.created} 입고 · ${l.qty}개 중 ${l.leftqty}개 가용</p></div></article>`)),
   ()=>wrap('주문 '+orders.length+'건',related(3,'출고 절차'),(allowed('order')?'<p>생산·재고 메뉴에서 재고가 있는 상품을 선택해 주문을 등록하세요.</p>':'')+find+rows(orders,line)),
   ()=>wrap('정산 대기 '+money(sum(pending,net)),related(4,'정산 기준'),'<p>배송 완료 주문에서 판매 수수료를 차감한 금액입니다. 배송비와 기타 공제는 별도 대조하세요. 정산 확인은 입금 대조 기록만 남깁니다.</p>'+find+rows([...pending,...orders.filter(o=>o.stage==='settled')],line)),
   ()=>wrap(demo?'체험 기록':'최근 활동 100건',related(5,'관리 기준'),find+rows(log,l=>`<article class="row"><div><b>${esc(label[l.action]||l.action)} · ${esc(l.target)}</b><p>#${l.seq} · ${esc(l.actor)} · ${new Date(l.ts).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</p></div><span>${esc(({ok:'완료',denied:'거절',conflict:'충돌',rate_limited:'요청 제한'})[l.outcome]||l.outcome)}</span></article>`)),
   automation,
   ()=>'<div id="simulator">모의 주문을 계산하고 있습니다.</div>'
 ]
 return top+render[page]()+'<p class="foot">한국 표준시 (KST) 기준 · 원화 표시</p></div></main>'
}
