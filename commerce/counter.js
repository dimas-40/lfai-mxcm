import {recommend,recent,won} from './guide.js?v=core61'
import {catalog} from './catalog.js?v=core61'
export function counter(shop,host){
 const root=document.getElementById('counter')
 const answer=root.querySelector('output'),q=root.querySelector('input')
 const bar=root.querySelector('.prompts'),prior=recent()
 const index=sku=>catalog.findIndex(p=>p.sku===sku)
 if(prior){
  const b=document.createElement('button')
  b.dataset.return=prior.sku;b.type='button';b.textContent='↶ '+prior.short+' 다시 보기'
  bar.prepend(b)
 }
 function show(text){
  const result=recommend(text,shop.quantities())
  const title=document.createElement('b')
  title.textContent=result.text
  answer.replaceChildren(title)
  for(const {p,why} of result.choices){
   const r=document.createElement('article')
   r.innerHTML='<div><strong>'+p.short+'　'+p.size+p.unit+' · '+(p.example?'예시 ':'')+won(p.price)+'</strong><p>'+why+'</p></div>'+
    '<div><button type="button" data-showcase="'+p.sku+'">▶ 방송</button><button type="button" data-detail="'+p.sku+'">구매처 ↗</button></div>'
   answer.append(r)
  }
  answer.hidden=false;root.querySelector('[data-clear]').hidden=false
 }
 root.onsubmit=e=>{e.preventDefault();show(q.value||'추천');q.value=''}
 root.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if(d.ask){show(d.ask);return}
  if(d.return||d.detail)shop.detail(index(d.return||d.detail))
  if(d.showcase)broadcast(d.showcase)
  if(d.clear!==undefined){q.value='';answer.replaceChildren();answer.hidden=true;btn.hidden=true}
 })
 function broadcast(sku){
  if(!catalog.some(p=>p.sku===sku&&p.available))return
  if(document.body.classList.contains('host-off'))document.getElementById('dock').click()
  window.scrollTo({top:0,behavior:'instant'})
  host.read(sku)
 }
 document.addEventListener('mx-play',e=>broadcast(e.detail))
 const target=new URLSearchParams(location.search).get('show')
 if(catalog.some(p=>p.sku===target&&p.available)){
  const listen=document.getElementById('listen')
  listen.querySelector('span').textContent=catalog[index(target)].short+' 방송 보기'
  const general=listen.onclick
  listen.onclick=()=>host.onAir()?general():broadcast(target)
 }
}
