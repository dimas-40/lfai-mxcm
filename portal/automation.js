// The public preview models the installed server's work queue with fictional records.
export function preview(s){
 const {products,orders,today}=s
 const inbox=[]
 const add=(op,role,ref,due)=>inbox.push({op,role,ref,due})
 for(const p of products){
   if(p.stage==='active'&&p.stock<=p.threshold)add('stock','fulfil','P-'+p.id,today)
   if(p.due&&p.due<=today)add(p.stage==='planning'?'approve':'plan','merch','P-'+p.id,p.due)
 }
 const channels={}
 let net=0
 for(const o of orders){
   if(o.stage==='cancelled')continue
   if(o.due&&o.due<=today)add(({queued:'ship',shipped:'deliver',delivered:'settle'})[o.stage],o.stage==='delivered'?'finance':'fulfil','O-'+o.id,o.due)
   if(o.stage==='settled')net+=o.gross-o.fee
   const group=channels[o.channel]??={channel:o.channel,n:0,gross:0,fee:0}
   group.n++;group.gross+=o.gross;group.fee+=o.fee
 }
 return {inbox,closed:[],net,channels:Object.values(channels),start:new Date(Date.parse(today)-6*86400000).toISOString().slice(0,10),
   proposals:products.length,markets:new Set(products.map(p=>p.market)).size,approved:products.filter(p=>p.stage==='active').length}
}
