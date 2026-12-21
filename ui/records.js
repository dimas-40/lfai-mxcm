import {workbook,excelHTML,markdown,tabbed} from './sheets.js'
const node=(tag,cls='',text='')=>{
 const e=document.createElement(tag)
 if(cls)e.className=cls
 if(text)e.textContent=text
 return e
}
function save(blob,name){
 const a=node('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function control(bar,text,fn){
 const b=node('button','mx-action',text)
 b.type='button'
 b.onclick=async()=>{
  clearTimeout(b.restore)
  try{const note=await fn();if(note)b.textContent=note}
  catch{b.textContent='다시 시도'}
  b.restore=setTimeout(()=>b.textContent=text,2100)
 }
 bar.append(b)
}
async function copy(text,html){
 if(html&&navigator.clipboard?.write&&window.ClipboardItem){
  try{
   await navigator.clipboard.write([new ClipboardItem({
    'text/plain':new Blob([text],{type:'text/plain'}),
    'text/html':new Blob([html],{type:'text/html'})
   })])
   return '서식 복사됨'
  }catch{}
 }
 try{
  await navigator.clipboard.writeText(text)
  return html?'셀 값 복사됨':'복사됨'
 }catch{
  const d=node('dialog','mx-copy')
  const message=node('strong','',html?'탭으로 나눈 값입니다. 선택한 내용을 복사하세요.':'선택한 마크다운을 복사하세요.')
  const area=node('textarea')
  area.value=text;area.readOnly=true
  d.append(message,area)
  control(d,'닫기',()=>d.close())
  d.onclose=()=>d.remove()
  document.body.append(d);d.showModal()
  area.focus();area.select()
  return '직접 복사'
 }
}
const str=el=>el.textContent.replace(/\s+/g,' ').trim()
function grid(source,name,rows){
 const wrap=node('div','mx-grid'),top=node('div','mx-bar')
 top.append(node('b','',name))
 control(top,'MD',()=>copy(markdown(rows)))
 top.lastElementChild.title='마크다운 표 복사'
 top.lastElementChild.setAttribute('aria-label',name+' 마크다운 표 복사')
 control(top,'엑셀 복사',()=>copy(tabbed(rows),excelHTML(rows)))
 control(top,'↓ XLSX',()=>save(workbook(rows),'맥스커머스_'+name+'.xlsx'))
 const box=node('div','mx-scroll'),table=node('table')
 table.setAttribute('aria-label',name)
 const head=table.createTHead(),body=table.createTBody()
 rows.forEach((row,r)=>{
  const tr=(r?body:head).insertRow()
  row.forEach((text,c)=>{
   const td=node(c&&r?'td':'th','',text)
   if(!r||!c)td.scope=r?'row':'col'
   tr.append(td)
  })
 })
 box.append(table);wrap.append(top,box)
 source.replaceWith(wrap)
}
function table(dl){
 let [name,a,b]=dl.closest('#profile')?['기업 개요','항목','등록 정보']:
  dl.closest('#org')?['실행 체계','담당','업무']:
  dl.closest('.company-story')?['브랜드 CI','디자인','의미']:
  dl.closest('#record')?['가상 자료','구분','내용']:['판매 기획','구분','내용']
 const keys=[...dl.querySelectorAll('dt')],values=dl.querySelectorAll('dd')
 grid(dl,name,[[a,b],...keys.map((key,i)=>[str(key),str(values[i])])])
}
function terminal(el,name){
 const pre=node('pre'),code=node('code'),pane=node('div','mx-terminal'),bar=node('div','mx-bar')
 const heading=el.parentElement.querySelector('summary,h2,h3,b')
 const title=heading?[...heading.childNodes].map(child=>child.nodeName==='BR'?' ':child.textContent).join('').trim():({notice:'이용 안내',hours:'문의 시간',inquiry:'문의 준비',proposal:'메뉴 제안',product:'상품 이야기'}[name]||name)
 const text=()=>['## '+title,'',code.textContent].join('\n')
 for(const br of el.querySelectorAll('br'))br.replaceWith(' ')
 code.textContent=str(el)
 if(el.id)code.id=el.id
 if(el.hasAttribute('aria-live'))code.setAttribute('aria-live',el.getAttribute('aria-live'))
 const number=el.closest('article')?.querySelector('small')?.textContent
 const file=node('b','',name+(number?'-'+number:'')+'.md')
 bar.append(file)
 control(bar,'복사',()=>copy(text()))
 bar.lastElementChild.setAttribute('aria-label',name+' 마크다운 복사')
 bar.lastElementChild.title='마크다운 복사'
 bar.lastElementChild.setAttribute('aria-live','polite')
 pre.append(node('span','mx-md-head','## '+title+'\n\n'),code)
 pane.append(bar,pre)
 el.replaceWith(pane)
}
const scopes=[
 ['.company-story>p','about'],['.business-steps p','process'],['#channel .headline p','retail'],
 ['#channels article p','channel'],['#project>div:first-child>p','project'],['#faq details>p','faq'],
 ['.partnership>p','partner'],['#business .intro>p','tour'],['#explanation p','stage'],
 ['#narrative p','menu'],['#menu .chapter p','story'],['#menu p.note','notice'],
 ['#contact .connect>div:first-child>p','hours'],['p#inquiryHint','inquiry'],
 ['#proposal>p','proposal'],['#dishInfo>p','product'],['#record>p','record'],
 ['.details details>p','product'],['.details .marketSummary>p:not(.marketNote)','product'],['#directory>p','notice']
]
function refresh(){
 for(const [selector,name] of scopes){
  for(const p of document.querySelectorAll(selector))terminal(p,name)
 }
 for(const dl of document.querySelectorAll('#intro dl,#dishInfo dl,#record dl'))table(dl)
}
const proposal=document.querySelectorAll('#proposal>p')
if(proposal.length===2){proposal[0].append(' ',proposal[1].textContent);proposal[1].remove()}
const plan=document.querySelector('.partnership ol')
if(plan)grid(plan,'지역 협력',[['단계','추진 내용'],...[...plan.children].map((li,i)=>[String(i+1).padStart(2,'0'),str(li)])])
refresh()
const watcher=new MutationObserver(refresh)
for(const id of ['explanation','narrative','dishInfo','record','aisle']){
 const el=document.getElementById(id)
 if(el)watcher.observe(el,{childList:true})
}
