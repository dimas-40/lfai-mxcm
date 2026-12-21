import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createDirector,dishes} from '../studio/director.js'
import {broadcastLines} from '../studio/lines.js'
import {shows,playMove} from '../studio/repertoire.js'

test('a shopper can override a suggestion and choose any of the three menus',()=>{
 const w=createDirector()
 assert.equal(w.script().id,'mandu')
 w.basket([1,0,0])
 assert.equal(w.script().cuts[0].key,'match')
 assert.equal(w.script('soup').id,'soup')
 w.basket([0,1,0])
 assert.equal(w.script().id,'rice')
 assert.equal(w.script().cuts[0].key,'pair')
 w.basket([1,1,0])
 assert.equal(w.respond('put').key,'platter')
 assert.equal(w.respond('rice','turn').key,'sauce')
 assert.equal(w.respond('rice','detail').key,'compare')
 assert.equal(w.returnToStore(),false)
 w.leave()
 assert.equal(w.returnToStore(),true)
 assert.equal(w.script().cuts[0].key,'welcomeBack')
 assert.equal(w.returnToStore(),false)
 assert.equal(createDirector().select(),'mandu')
})
test('each broadcast has four cuts and locally available voice files',async()=>{
 const w=createDirector()
 for(const dish of dishes){
  const cuts=w.script(dish).cuts
  assert.deepEqual(cuts.map(c=>c.shot),['host','product','pair','close'])
  for(const cut of cuts)assert.ok(broadcastLines[cut.key])
 }
 for(const key of Object.keys(broadcastLines)){
  const buf=await readFile(new URL('../studio/voice/'+key+'.mp3',import.meta.url))
  assert.ok(buf.length>3000)
  assert.equal(buf.toString('ascii',0,3),'ID3')
 }
})
test('full length breakdance opens the six-show programme and every clip reaches the showroom',async()=>{
 assert.equal(new Set(shows.map(s=>s.id)).size,6)
 assert.deepEqual(shows[0].steps,[{move:'breakdance_long',ms:37500,yaw:0}])
 const called=[]
 const w={__api:{swapMotion:async id=>called.push(id)}}
 for(const show of shows){
  for(const step of show.steps){
   assert.ok(step.ms>4000)
   await playMove(w,step.move)
   assert.equal(called.at(-1),step.move)
  }
 }
 await assert.rejects(playMove(w,'unknown'))
})

test('one or two diners can change the next scene, even when the bag suggests another option',()=>{
 const w=createDirector()
 w.basket([1,0,0])
 assert.equal(w.script().id,'mandu')
 assert.equal(w.script(null,1).id,'soup')
 assert.equal(w.script(null,1).cuts[0].key,'solo')
 assert.equal(w.script(null,2).id,'rice')
 assert.equal(w.script(null,2).cuts[0].key,'red')
})
