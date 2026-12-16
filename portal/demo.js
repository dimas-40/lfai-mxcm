// Public demonstration only. Every record is reconstructed in memory for this visit.
const date=delta=>new Date(Date.now()+32400000+delta*86400000).toISOString().slice(0,10)
const problem=text=>{throw new Error(text)}
const today=date(0)
const products=[],lots=[],orders=[],log=[]
export const sample={today,products,lots,orders,log,me:{role:'admin',username:'체험 사용자'},
  allowed:['submit','plan','hold','approve','stock','order','ship','deliver','settle','cancel']}
export function run(d){
 const {op,id,qty}=d
 const isOrder=['ship','deliver','settle','cancel'].includes(op)
 const o=isOrder&&orders.find(v=>v.id===id)
 const p=products.find(v=>v.id===(o?o.product:id))
 let ref=(isOrder?'O-':'P-')+id
 if(op==='submit'){
   if(products.some(p=>p.shop===d.shop&&p.name===d.name&&p.market===d.market))problem('같은 제안이 이미 있습니다.')
   ref='P-'+(products.length+1)
   products.unshift({...d,id:products.length+1,stage:'new',created:today,due:date(2),owner:'',price:0,cost:0,stock:0,threshold:0,note:'',rev:0})
 }else if(op==='plan')Object.assign(p,{stage:'planning',owner:'체험 사용자',due:date(3)})
 else if(op==='hold')Object.assign(p,{stage:'hold',note:d.note,due:date(3)})
 else if(op==='approve'){
   if(d.price<=d.cost||!d.checked)problem('판매가와 원가, 확인란을 검토하세요.')
   Object.assign(p,{quality:{agreement:d.agreement,spec:d.spec,partner:d.partner,storage:d.storage},price:d.price,cost:d.cost,note:d.note,threshold:d.threshold,stage:'active',due:''})
 }else if(op==='stock'){
   if(lots.some(l=>l.batch===d.batch&&l.product===id))problem('같은 생산 번호가 이미 있습니다.')
   lots.unshift({product:id,id:lots.length+1,created:today,qty,leftqty:qty,batch:d.batch})
   p.stock+=qty
 }else if(op==='order'){
   if(p.stock<qty)problem('가용 재고가 부족합니다.')
   if(orders.some(o=>o.ref===d.ref&&o.channel===d.channel))problem('같은 채널 주문 번호가 이미 있습니다.')
   let left=qty
   const picks=[]
   for(const l of lots.slice().reverse()){
     if(l.product!==id||!l.leftqty||!left)continue
     const n=Math.min(left,l.leftqty)
     left-=n;l.leftqty-=n;picks.push([l,n])
   }
   p.stock-=qty
   const gross=p.price*qty
   ref='O-'+(orders.length+1)
   orders.unshift({id:orders.length+1,product:id,ref:d.ref,qty,gross,fee:Math.round(gross*d.bps/10000),channel:d.channel,
     tracking:'',proof:'',created:today,due:date(1),rev:0,stage:'queued',allocation:picks,picks:picks.map(([l,n])=>l.batch+' × '+n).join(', ')})
 }else if(op==='ship')Object.assign(o,{quality:{zone:d.zone,inspection:d.inspection},tracking:d.tracking,stage:'shipped',due:date(2)})
 else if(op==='cancel'){
   for(const [l,n] of o.allocation)l.leftqty+=n
   p.stock+=o.qty
   Object.assign(o,{stage:'cancelled',proof:d.proof,due:''})
 }else if(op==='deliver')Object.assign(o,{stage:'delivered',due:date(7)})
 else if(op==='settle')Object.assign(o,{proof:d.proof,stage:'settled',due:''})
 log.unshift({seq:log.length+1,ts:new Date().toISOString(),action:op,actor:sample.me.username,target:ref,outcome:'ok'})
 return {ref}
}
;[['골목분식','시장 쌀떡볶이',4900,8500,170],['한결만두','손으로 빚은 만두',7800,12900,60],
  ['온기국밥','장터 소고기국',4400,7700,96],['달빛상회','들깨 수제비'],['해솔방앗간','흑임자 인절미'],['뜰안찬방','우엉 들깨 무침']]
 .forEach(([shop,name,cost,price,qty],i)=>{
   const id=i+1
   run({op:'submit',shop,name,market:['들꽃시장','온누리시장','서문길시장'][i%3],contact:'',detail:'지역 기획전 참여 희망'})
   if(id<=4)run({op:'plan',id})
   if(!qty)return
   run({op:'approve',id,cost,price,note:'예시 검토서 '+id,checked:true,threshold:24,agreement:'계약-'+id,spec:'규격-'+id,partner:'생산 검토-'+id,storage:'보관 시험-'+id})
   run({op:'stock',id,qty,batch:'LOT-10'+id})
 })
;[[1,1,20,3],[2,2,14,3],[1,3,25,3],[3,0,24,2],[2,1,8,2],[1,0,16,1],[3,1,12,1],[2,2,24,0],[1,0,28,0]]
 .forEach(([product,c,qty,level],i)=>{
   const id=i+1
   run({op:'order',id:product,channel:['자사몰','오픈마켓','오프라인','지역 제휴'][c],qty,ref:'MX-20'+i,bps:[300,950,800,500][c]})
   if(level>0)run({op:'ship',id,tracking:'DEMO-10'+i,zone:'수도권',inspection:'검수-'+i})
   if(level>1)run({op:'deliver',id})
   if(level>2)run({op:'settle',id,proof:'예시 대조 '+id})
 })
orders[0].created=date(-1)
orders[0].due=today
products[0].created=date(-2)
products[0].due=today
