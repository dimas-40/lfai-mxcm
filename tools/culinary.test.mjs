import {test} from 'node:test'
import assert from 'node:assert/strict'
import {expressionTimes} from '../studio/expression-times.js'
import {eyeLine} from '../studio/performance-line.js'
import {phones} from '../studio/phone-times.js'
import {broadcastLights,culinarySet} from '../studio/culinary.js'

test('each voice has separate accents and a short blink that releases',()=>{
 assert.deepEqual(Object.keys(expressionTimes).sort(),Object.keys(phones).sort())
 const eyes=eyeLine(),w={}
 for(const [key,{peaks,blink}] of Object.entries(expressionTimes)){
  const length=phones[key].at(-1)[2]/100
  assert.ok(peaks.length>=1&&blink>.3&&blink<length-.15,key)
  let prev=-1
  for(const [time,level] of peaks){
   assert.ok(time>prev+.6&&time<length&&level>0&&level<=1)
   eyes.follow(w,time+.07,length,0,key)
   assert.ok(w.__actingCue.cheek>.02&&Math.abs(w.__actingCue.x)<.025)
   prev=time
  }
  eyes.follow(w,blink,length,0,key)
  assert.equal(w.__actingCue.blink,1)
  assert.equal(w.__actingCue.brow,0)
  eyes.follow(w,blink+.14,length,0,key)
  assert.equal(w.__actingCue.blink,0)
 }
 eyes.follow(w,1,5,0,null)
 assert.equal(w.__actingCue.cheek,0)
 eyes.reset()
 assert.equal(w.__actingCue,undefined)
})

function value(v){
 return {v,getHex(){return this.v},setHex(n){this.v=n},set(...a){this.v=a},clone(){return value(this.v)},copy(o){this.v=o.v}}
}
function rig(){
 const group={isScene:true,environmentIntensity:.5,children:
  [0xfffaf4,0xd4e0ff,0xfff0e4,0xaac4ff,0xfff5ec].map((v,i)=>({
   isDirectionalLight:true,color:value(v),intensity:i+.45,position:value([i,2,3])
  }))}
 return {__dbg:{model:{parent:group}}}
}
test('lighting is restricted to the known host and reverses across reconnects',()=>{
 const a=rig(),b=rig(),before=JSON.stringify(a),light=broadcastLights()
 light.attach(a)
 assert.notEqual(JSON.stringify(a),before)
 light.attach(a)
 light.attach(b)
 assert.equal(JSON.stringify(a),before)
 light.restore()
 light.restore()
 assert.equal(JSON.stringify(b),before)
 b.__dbg.model.parent.children.pop()
 const other=JSON.stringify(b)
 light.attach(b)
 assert.equal(JSON.stringify(b),other)
 light.attach({})
})

test('an image arriving after close stays hidden, failure permits a later retry',t=>{
 const images=[]
 t.after(()=>{delete globalThis.Image})
 globalThis.Image=class {
  constructor(){images.push(this)}
  setAttribute(){}
  remove(){this.removed=true}
 }
 const stage={dataset:{}},room=culinarySet(stage,{after(){}})
 room.enter()
 images[0].onerror()
 assert.equal(stage.dataset.room,undefined)
 assert.ok(images[0].removed)
 room.enter()
 room.leave()
 images[1].onload()
 assert.equal(stage.dataset.room,undefined)
 room.enter()
 assert.equal(stage.dataset.room,'hanok')
 assert.equal(images.length,2)
 room.leave()
 assert.equal(stage.dataset.room,undefined)
})
