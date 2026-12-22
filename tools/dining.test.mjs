import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {station,setDish,makeCounter,surfaceY,boardHeight} from '../studio/counter.js'
import {meal} from '../studio/dish.js'
import {floorY} from '../studio/hanok.js'

const core=process.env.THREE_CORE
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
for(const dish of ['rice','soup','mandu']){
 test(dish+' • all triangles retained and seated through a full spin',{skip:!core},async()=>{
  const T=await import(core)
  const b=await readFile(new URL('../studio/objects/'+dish+'.mesh',import.meta.url))
  const size=b.readUInt32LE(0)*20
  const pos=new Uint8Array(b.buffer,b.byteOffset+8,size)
  const indices=new Uint32Array(b.buffer,b.byteOffset+8+size,b.readUInt32LE(4))
  const mesh=meal(T,{pos,indices}),{geometry,material}=mesh
  assert.equal(geometry.index.count,indices.length)
  assert.equal(geometry.groups.reduce((a,g)=>a+g.count,0),indices.length)
  assert.equal(geometry.groups.length,material.length)
  assert.ok(new Set(material.map(m=>m.roughness)).size>=3,material.map(m=>m.name).join())
  const liquid=geometry.groups.find(g=>material[g.materialIndex].name==='food-242')
  const normal=geometry.attributes.normal
  let up=0
  for(let i=liquid.start;i<liquid.start+liquid.count;i++)up+=normal.getY(geometry.index.getX(i))
  assert.ok(up/liquid.count>.8,'liquid surface faces up')
  const table=new T.Group(),turn=new T.Group()
  makeCounter(T,table,turn,floorY)
  const board=new T.Box3().setFromObject(turn)
  near(board.min.y,-boardHeight)
  near(board.max.y,0)
  turn.add(mesh)
  for(const aspect of [.65,1.45,2.3]){
   const anchor=station(aspect)
   for(let degree=0;degree<=360;degree+=10){
    setDish(mesh,table,turn,anchor,floorY,degree*Math.PI/180)
    turn.updateMatrixWorld(true)
    near(new T.Box3().setFromObject(mesh).min.y,surfaceY+boardHeight)
    near(turn.position.y+board.min.y,surfaceY)
    near(mesh.rotation.x,0)
    near(mesh.rotation.z,0)
    near(turn.rotation.x,0)
    near(turn.rotation.z,0)
    near(table.position.x,turn.position.x)
    near(table.position.z,turn.position.z)
   }
   near(new T.Box3().setFromObject(table).min.y,floorY)
  }
 })
}
