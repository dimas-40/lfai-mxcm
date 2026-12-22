import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {hanok,floorY} from '../studio/hanok.js'

const file=path=>readFile(new URL('../'+path,import.meta.url))
test('the host and room no longer use a cover image or a CSS shadow',async()=>{
 const [page,css,stage]=await Promise.all(['index.html','studio/broadcast.css','studio/pavilion.js'].map(async f=>String(await file(f))))
 assert.doesNotMatch(page+css+stage,/culinary\.webp|studio\/host\.webp|new Image\(|#airPlate::before/)
 assert.match(page,/id="roomAngle"/)
 assert.equal(floorY,-1.66)
})

test('the three menu items contain indexed 3D geometry with finite bounds',async()=>{
 for(const name of ['mandu','rice','soup']){
  const src=await file('studio/objects/'+name+'.mesh')
  const vertices=src.readUInt32LE(0),indices=src.readUInt32LE(4)
  assert.equal(src.length,8+20*vertices+4*indices)
  assert.ok(indices>3000&&indices%3===0)
  for(let i=0;i<3;i++){
   let lo=Infinity,hi=-Infinity
   for(let j=0;j<vertices;j++){
    const p=src.readFloatLE(8+20*j+4*i)
    lo=Math.min(lo,p);hi=Math.max(hi,p)
   }
   assert.ok(hi-lo>.25&&hi-lo<3,name)
  }
  for(let j=0;j<indices;j++)assert.ok(src.readUInt32LE(8+20*vertices+4*j)<vertices)
 }
})

// Point THREE_CORE at the installed showroom's three.core.js or three.core.mjs.
if(process.env.THREE_CORE)test('real pavilion surfaces extend in depth and contain no backdrop textures',async()=>{
 const T=await import(process.env.THREE_CORE)
 const room=hanok(T),bounds=new T.Box3().setFromObject(room)
 assert.ok(bounds.min.y<floorY&&bounds.max.y>1.5&&bounds.max.z-bounds.min.z>10)
 let faces=0
 for(const mesh of room.children){
  assert.equal(mesh.material.map,null)
  const {position,color,normal}=mesh.geometry.attributes
  for(const a of [position,color,normal]){
   assert.equal(a.count,position.count)
   assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok(mesh.geometry.index.array.every(i=>i<position.count))
  faces+=mesh.geometry.index.count/3
 }
 assert.ok(faces>10000)
 console.log('3D pavilion triangles',faces)
})
