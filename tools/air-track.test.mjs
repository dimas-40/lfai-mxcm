import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as settle} from 'node:timers/promises'
import {airTrack} from '../studio/air-track.js'

const line={audio:{duration:2}}
function mockAir(t,recording=()=>line){
 const frames=[],nodes=[],cuts=['headline','fold','share','handoff'].map(key=>({key}))
 let sample,finished=0
 t.mock.method(globalThis,'setInterval',fn=>{sample=fn;return 1})
 t.mock.method(globalThis,'clearInterval',()=>{sample=null})
 const ctx={currentTime:0,createBufferSource(){
  return {connect(){},start(when){this.when=when;nodes.push(this)},
   stop(){this.stopped=true},disconnect(){this.disconnected=true}}
 }}
 const stop=airTrack(ctx,{},cuts,recording,()=>3100,(...frame)=>frames.push(frame),()=>finished++)
 return {frames,nodes,stop,finished:()=>finished,at(time){ctx.currentTime=time;sample?.()}}
}
test('audio is scheduled without UI frames and the actor catches up after a stall',async t=>{
 const air=mockAir(t)
 await settle()
 assert.deepEqual(air.nodes.map(n=>Math.round(n.when*1000)),[30,2030,4030,6030])
 air.at(4.55)
 assert.equal(air.frames[0][0],2)
 assert.ok(Math.abs(air.frames[0][2]-.52)<.001)
 air.at(9)
 air.at(10)
 assert.equal(air.finished(),1)
})
test('a late file cannot delay the first line, and a menu change cancels pending speech',async t=>{
 const late=Promise.withResolvers()
 const air=mockAir(t,key=>key==='share'?late.promise:line)
 await settle()
 assert.equal(air.nodes.length,2)
 air.stop()
 late.resolve(line)
 await settle()
 air.at(10)
 assert.ok(air.nodes.every(n=>n.stopped&&n.disconnected))
 assert.equal(air.nodes.length,2)
 assert.equal(air.frames.length,0)
 assert.equal(air.finished(),0)
})
test('a failed file shows captions and reserves time before the next sentence',async t=>{
 const air=mockAir(t,key=>key==='fold'?Promise.reject(Error('offline')):line)
 await settle()
 air.at(2.5)
 assert.deepEqual(air.frames[0].slice(0,2),[1,null])
 assert.equal(air.nodes.length,3)
 assert.ok(Math.abs(air.nodes[1].when-5.13)<.001)
 air.at(5.25)
 assert.equal(air.frames[1][0],2)
 air.stop()
})
