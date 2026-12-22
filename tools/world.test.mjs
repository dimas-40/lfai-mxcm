import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {catalog} from '../commerce/catalog.js'
import {offerFor} from '../world/offer.js'

const product={sku:'RICE-02',example:false,available:true}
const jp={market:'JP',sku:product.sku,mode:'direct',terms:'DAP',asin:'B000000001',currency:'JPY',
 price_minor:1200,delivery_minor:100,buyer_import_minor:70,max_days:5,verified:'2026-12-01',until:'2026-12-28'}
const match=(offers,p=product,to='JP')=>offerFor({version:1,offers},p,to,'2026-12-22')
test('a reviewed single offer hands off by approved country and fixed retailer host',()=>{
 const offer=match([jp])
 assert.equal(offer.url,'https://www.amazon.co.jp/dp/B000000001')
 assert.deepEqual(offer.amounts,[1200,100,70,1370])
 const us=match([{...jp,mode:'local',terms:'DDP',market:'US',currency:'USD',buyer_import_minor:0}],product,'US')
 assert.equal(us.scale,100)
 assert.equal(us.amounts[3],1300)
})
test('no country substitution, demo sales, duplicate offers or invalid quote release',()=>{
 for(const patch of [{asin:'B12345/?xx'},{currency:'USD'},{market:'US'},{sku:'SOUP-01'},
   {mode:'wholesale'},{terms:'DDP'},{mode:'local'},{price_minor:0},{delivery_minor:-1},
   {until:'2026-12-21'},{verified:'2026-12-25'},{until:'2026-02-30'}])
  assert.equal(match([{...jp,...patch}]),null)
 assert.equal(match([jp,jp]),null)
 assert.equal(match([jp],{...product,example:true}),null)
 assert.equal(match([jp],{...product,available:false}),null)
 assert.equal(match([jp],product,'__proto__'),null)
})
test('published destinations contain only public fields bound to real products',async()=>{
 const data=JSON.parse(await readFile(new URL('../world/offers.json',import.meta.url)))
 assert.equal(data.version,1)
 for(const o of data.offers){
  assert.deepEqual(Object.keys(o).sort(),Object.keys(jp).sort())
  const p=catalog.find(p=>p.sku===o.sku)
  assert.ok(offerFor(data,p,o.market,o.verified))
 }
})
