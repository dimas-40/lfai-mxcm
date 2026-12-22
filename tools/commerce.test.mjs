import {test} from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../commerce/catalog.js'
import {recommend,remember,recent} from '../commerce/guide.js'
import {skus} from '../parcel/marketplaces.js'
import {dishes} from '../studio/director.js'

const picks=(...args)=>recommend(...args).choices.map(({p})=>p.sku)
test('the host, dish and marketplace use the same public records',()=>{
 assert.deepEqual(catalog.map(p=>p.sku),skus)
 assert.deepEqual(catalog.slice(0,3).map(p=>p.model),dishes)
 for(const p of catalog){
  assert.ok(!('cost' in p || 'reserve' in p || 'vendor_id' in p))
  assert.ok(dishes.includes(p.model))
 }
})
const menu=catalog.slice(0,3).map((p,i)=>({...p,available:true,price:[8500,12900,9600][i]}))
test('quantity, budget, comparison and pairing stay within the menu',()=>{
 const query=(q,qty=[])=>picks(q,qty,menu)
 assert.deepEqual(query('혼자'),['SOUP-01'])
 assert.deepEqual(query('두 명'),['RICE-02'])
 for(const q of ['만원 이내','1만원','10,000원'])assert.deepEqual(query(q),['RICE-02','SOUP-01'])
 assert.deepEqual(query('1.5만원'),['RICE-02','SOUP-01','MANDU-06'])
 assert.deepEqual(query('8천원'),[])
 assert.equal(query('가격 비교').length,3)
 assert.deepEqual(query('같이 먹을 메뉴',[0,1,0]),['RICE-02'])
 assert.deepEqual(query('mandu-06'),['MANDU-06'])
})
test('do not invent safety details or offer unavailable menu items',()=>{
 const r=recommend('손만두 알레르기',[],menu)
 assert.match(r.text,/판매처/)
 assert.deepEqual(picks('비교',[],menu.map(p=>({...p,available:false}))),[])
})
test('only a valid SKU can enter the tab history, with storage optional',()=>{
 const set=new Map()
 globalThis.sessionStorage={getItem:k=>set.get(k),setItem:(k,v)=>set.set(k,v)}
 try{
  remember('외부 문장')
  assert.equal(set.size,0)
  const item=catalog.find(p=>p.available)
  if(item){remember(item.sku);assert.equal(recent().sku,item.sku)}
 }finally{delete globalThis.sessionStorage}
 assert.equal(recent(),undefined)
})
