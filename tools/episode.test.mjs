import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {catalog} from '../commerce/catalog.js'
import {supported,selection,portions,portionMesh,episodeURL} from '../commerce/portions.js'

test('EP01 only offers the six-piece mandu and shares only approved selections',()=>{
 const items=catalog.filter(supported)
 assert.equal(items.length,1)
 assert.equal(supported({...items[0],size:12}),false)
 assert.equal(supported({...items[0],pack:'box'}),false)
 const link=episodeURL('https://example.test/shop/?other=remove&market=other#test',portions(2,3))
 assert.equal(link.href,'https://example.test/shop/?episode=MANDU-06&packs=2&people=3')
 assert.deepEqual(selection(link.searchParams),{packs:2,people:3,total:12,each:4})
 assert.deepEqual(selection(new URLSearchParams('people=0&packs=-5')),portions(1,2))
 assert.throws(()=>portions(1,0))
 assert.throws(()=>portions(3,3))
})
test('the four meal choices preserve complete triangles, all tableware and exactly the right number of dumplings',async()=>{
 const b=await readFile(new URL('../studio/objects/mandu.mesh',import.meta.url))
 const size=b.readUInt32LE(0)*20
 const source={pos:new Uint8Array(b.buffer,b.byteOffset+8,size),indices:new Uint32Array(b.buffer,b.byteOffset+8+size,b.readUInt32LE(4))}
 const original=source.indices.slice()
 function inspect({pos,indices}){
  const wrappers=new Set(),plate=[]
  for(let i=0;i<indices.length;i+=3){
   const face=indices.subarray(i,i+3)
   if(pos[face[0]*20+19]===85)for(const v of face){assert.equal(pos[v*20+19],85);wrappers.add(v)}
   else plate.push(...face)
  }
  return {plate,vertices:wrappers.size}
 }
 const full=inspect(source)
 for(const packs of [1,2])for(const people of [2,3]){
  const {each}=portions(packs,people)
  assert.equal(people*each,6*packs)
  const dish=portionMesh(source,each)
  const result=inspect(dish)
  assert.deepEqual(result.plate,full.plate)
  assert.equal(result.vertices*6,full.vertices*each)
  assert.equal(dish,portionMesh(source,each))
 }
 assert.deepEqual(source.indices,original)
 assert.throws(()=>portionMesh(source,9))
 assert.throws(()=>portionMesh({pos:new Uint8Array(),indices:[]},2))
})
