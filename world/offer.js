// The feed is generated from an internal review. No destination URL is accepted from a query or feed.
const destinations={JP:['www.amazon.co.jp','JPY',1],US:['www.amazon.com','USD',100]}
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e10
function day(s){
 return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
}
export function offerFor(file,product,market,today=new Date().toISOString().slice(0,10)){
 if(file?.version!==1||!Array.isArray(file.offers)||!Object.hasOwn(destinations,market)||
    product?.example!==false||product.available!==true)return null
 const rows=file.offers.filter(o=>o?.market===market&&o.sku===product.sku)
 if(rows.length!==1)return null
 const [o]=rows,[host,currency,scale]=destinations[market]
 if(!day(o.verified)||!day(o.until)||o.verified>today||o.until<today||
    o.currency!==currency||typeof o.asin!=='string'||!/^[A-Z0-9]{10}$/.test(o.asin)||
    !['local','direct'].includes(o.mode)||!['DDP','DAP'].includes(o.terms)||
    (o.mode==='local'&&o.terms!=='DDP')||(o.terms==='DDP'&&o.buyer_import_minor!==0)||
    !money(o.max_days)||o.max_days<1||o.max_days>180||
    ![o.price_minor,o.delivery_minor,o.buyer_import_minor].every(money)||o.price_minor<1)return null
 return {url:'https://'+host+'/dp/'+o.asin,mode:o.mode,terms:o.terms,currency,scale,
  days:o.max_days,until:o.until,amounts:[o.price_minor,o.delivery_minor,o.buyer_import_minor,
    o.price_minor+o.delivery_minor+o.buyer_import_minor]}
}
