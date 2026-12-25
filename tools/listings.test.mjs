import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compile} from './publish-listings.mjs'
import {marketplaceOptions,skus,validateListings} from '../parcel/marketplaces.js'

// Offline fixtures only. These IDs are never published to the live catalogue.
const blank = ['sku,market,url,verifiedOn',...skus.flatMap(sku=>['naver','coupang'].map(m=>sku+','+m+',,'))].join('\n')
const n = {sku:'MANDU-06',market:'naver',verifiedOn:'2025-01-01',url:'https://smartstore.naver.com/demo_fixture/products/1'}
const c = {sku:'MANDU-06',market:'coupang',verifiedOn:'2025-01-01',url:'https://www.coupang.com/vp/products/2?itemId=3&vendorItemId=4'}

test('no mapping uses only the intended public searches',()=>{
 const {direct,search}=compile('\uFEFF'+blank.replaceAll('\n','\r\n')+'\n')
 assert.equal(direct,0)
 assert.equal(search,6)
 for(const [i,sku] of skus.entries()){
  const options=marketplaceOptions(sku,[])
  assert.equal(options.length,2)
  for(const [j,option] of options.entries()){
   const url = new URL(option.href)
   assert.equal(url.protocol,'https:')
   assert.equal(url.hostname,['search.shopping.naver.com','www.coupang.com'][j])
   assert.deepEqual([...url.searchParams],[[['query','q'][j],['쌀떡볶이 2인분','손만두 6개입','소고기무국 1인분'][i]]])
   assert.equal(option.direct,false)
   assert.match(option.label,/검색$/)
  }
 }
 assert.deepEqual(marketplaceOptions('UNKNOWN',[]),[])
})

test('a verified product binds to its own SKU and channel',()=>{
 const options = marketplaceOptions('MANDU-06',[n])
 assert.equal(options[0].label,'네이버 구매')
 assert.equal(options[0].href,n.url)
 assert.equal(options[1].direct,false)
 assert.equal(marketplaceOptions('RICE-02',[n,c]).some(o=>o.direct),false)
 const both = marketplaceOptions('MANDU-06',[n,{...c,url:c.url.replace('itemId=3&vendorItemId=4','vendorItemId=4&itemId=3')}])
 assert.equal(both[1].href,c.url)
 assert.equal(both[1].label,'쿠팡 구매')
 assert.ok(both.every(o=>o.direct))
})

test('invalid rows never activate a direct link',()=>{
 for(const row of [
  {...n,url:'javascript:void(0)'}, {...n,url:n.url+'?q=tracking'},
  {...n,url:n.url.replace('com/','com.example/')}, {...n,url:n.url.replace('com/','com@host.invalid/')},
  {...n,url:n.url.replace('demo_fixture','..')}, {...c,url:c.url+'#extra'},
  {...c,url:c.url.split('&')[0]}, {...c,url:c.url.replace('vendorItemId','itemId')},
  {...c,url:c.url+'&utm_source=extra'}, {...c,url:n.url}, {...c,url:''},
  {...n,verifiedOn:''}, {...n,verifiedOn:'2025-02-29'}, {...n,verifiedOn:'2999-01-01'},
  {...c,sku:'NONE'}, {...c,market:'other'}
 ]){
  assert.throws(()=>validateListings([row]))
  assert.ok(marketplaceOptions('MANDU-06',[row]).every(o=>!o.direct))
 }
 assert.throws(()=>validateListings([n,n]))
 assert.throws(()=>validateListings([n,{...n,sku:'SOUP-01',url:n.url+'/'}]))
})

test('CSV refresh validates the full snapshot before producing a file',()=>{
 const filled = blank.replace('MANDU-06,naver,,','"MANDU-06","naver","'+n.url+'","'+n.verifiedOn+'"')
 const {direct,search,js}=compile(filled)
 assert.equal(direct,1)
 assert.equal(search,5)
 assert.ok(js.includes(n.url))
 assert.equal(compile(blank).js.includes(n.url),false)
 for(const csv of [blank.split('\n').slice(0,-1).join('\n'),blank.replace('SOUP-01','RICE-02'),blank+',',blank.replace('verifiedOn','name'),filled.replace(n.url,'https://other.invalid/')]){
  assert.throws(()=>compile(csv))
 }
})

test('catalogue, detail and game bag links do not collect checkout data',async()=>{
 // Minimal no-canvas harness for the storefront's generated markup and tab storage.
 const nodes=new Map(),memory=new Map()
 class Observer{observe(){}}
 const doc=new EventTarget()
 doc.getElementById=id=>{
  if(!nodes.has(id))nodes.set(id,{showModal(){},setAttribute(){},focus(){},querySelector(){return null},querySelectorAll:()=>[]})
  return nodes.get(id)
 }
 Object.assign(globalThis,{document:doc,addEventListener(){},requestAnimationFrame:()=>1,matchMedia:()=>({matches:true}),
  IntersectionObserver:Observer,ResizeObserver:Observer,MutationObserver:Observer,
  sessionStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},
  location:{hash:'',search:'?sku=MANDU-06&market=https://other.invalid/'}})
 const {mountShop,article,purchaseOptions}=await import('../parcel/shop.js')
 const shop=mountShop(()=>{},()=>{})
 const aisle=nodes.get('aisle')
 const assertLinks=n=>{
  const links=aisle.innerHTML.match(/<a [^>]*data-market=[^>]*>/g)||[]
  assert.equal(links.length,n)
  for(const link of links){
   assert.match(link,/target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"/)
   assert.doesNotMatch(link,/other\.invalid/)
  }
  assert.doesNotMatch(aisle.innerHTML,/data-shop="(place|check|last|cancel)"|<input\b|<form\b/)
 }
 shop.open()
 assertLinks(6)
 shop.fromLink()
 assertLinks(2)
 assert.match(aisle.innerHTML,/MANDU-06/)
 let signal
 doc.addEventListener('market-handoff',e=>{signal=e.detail})
 aisle.onclick({target:{closest:()=>({dataset:{productIndex:'1',market:'naver'}})}})
 assert.deepEqual(signal,{sku:'MANDU-06',market:'naver',direct:purchaseOptions(1)[0].direct})
 shop.pack('delivery','박씨',2)
 assertLinks(2)
 assert.match(aisle.innerHTML,/25,800원/)
 assert.equal(shop.setQuantity(1,2),true)
 assert.equal(shop.setQuantity(1,2),true)
 assert.equal(shop.setQuantity(1,13),false)
 assert.equal(shop.setQuantity(1,1.5),false)
 assert.deepEqual(shop.quantities(),[0,2,0])
 shop.put(2);shop.cart()
 assertLinks(4)
 assert.deepEqual([...memory.keys()],['mxcm-demo-basket-v2','mxcm:last'])
 assert.equal(memory.get('mxcm:last'),'MANDU-06')
 assert.deepEqual(JSON.parse([...memory.values()][0]),{items:[0,2,1],hearts:[]})
 for(let i=0;i<article.length;i++){
  shop.detail(i)
  assertLinks(2)
  assert.ok(aisle.innerHTML.includes(article[i].sku))
 }
})
