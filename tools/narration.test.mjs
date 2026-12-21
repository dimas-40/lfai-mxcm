import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepareMoves,playMove,cancelMove} from '../studio/repertoire.js'

test('the embedded actor shares one fitted gesture per window and never cues warm-up',async t=>{
 let downloads=0,fits=0
 const used=[]
 t.mock.method(globalThis,'fetch',async()=>{downloads++;return new Response('mock take')})
 const stage=()=>({File,__api:{
  async prepareGesture(){fits++},
  async swapMotion(f){used.push(f);return 4}
 }})
 const first=stage()
 await Promise.all([prepareMoves(first,['welcome','welcome']),prepareMoves(first,['welcome'])])
 assert.equal(used.length,0)
 assert.equal(await playMove(first,'welcome'),4)
 await playMove(first,'welcome')
 assert.equal(downloads,1);assert.equal(fits,1)
 assert.equal(used[0],used[1])
 await playMove(stage(),'welcome')
 assert.equal(downloads,1);assert.equal(fits,2)
 assert.notEqual(used[1],used[2])
})
test('changing scenes cancels stale gesture playback even during a fit',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('mock'))
 const wait=Promise.withResolvers(),started=Promise.withResolvers(),calls=[]
 const w={File,__api:{
  async prepareGesture(){started.resolve();await wait.promise},
  async swapMotion(m){calls.push(m)}
 }}
 const old=playMove(w,'wonder')
 await started.promise
 cancelMove(w)
 wait.resolve()
 assert.equal(await old,0)
 assert.deepEqual(calls,[])
 await playMove(w,'wonder')
 assert.equal(calls[0].name,'wonder.glb')
})
test('preloading and repeated plays share one fetch, decode and lip track, and HTTP failures retry',async t=>{
 let requests=0,decodes=0,fail=true
 t.mock.method(globalThis,'fetch',async u=>{
  if(String(u).includes('lines.json'))return Response.json({})
  requests++
  if(fail){fail=false;return new Response(null,{status:503})}
  return new Response(new Uint8Array([2,3]))
 })
 globalThis.location=new URL('https://example.test/')
 t.after(()=>{delete globalThis.location})
 const {clip,primeVoice}=await import('../parcel/showroom.js')
 const ctx={async decodeAudioData(){
  decodes++
  return {sampleRate:300,duration:1,getChannelData:()=>new Float32Array(300).fill(.15)}
 }}
 const load=()=>clip('offer',ctx,'어서 오세요')
 await assert.rejects(primeVoice('offer'))
 const [a,b]=await Promise.all([load(),load(),primeVoice('offer')])
 assert.equal(a,b);assert.equal(a.line.frames.length,31)
 assert.equal(await load(),a);assert.equal(decodes,1);assert.equal(requests,2)
})

import {speechTiming} from '../parcel/pauses.js'
test('trim only long pauses in mono narration and keep the PCM source intact',()=>{
 const ctx={createBuffer(numberOfChannels,n,sampleRate){
  const pcm=new Float32Array(n)
  return {numberOfChannels,sampleRate,duration:n/sampleRate,getChannelData:()=>pcm}
 }}
 const src=ctx.createBuffer(1,5400,1000),pcm=src.getChannelData()
 pcm.fill(.25,1000,2000);pcm.fill(-.2,3270,4070);pcm.fill(.3,4270,4970)
 const original=pcm.slice(),out=speechTiming(ctx,src).getChannelData()
 assert.deepEqual(original,pcm)
 assert.equal(out.length,110+1000+420+800+200+700+160)
 assert.deepEqual(out.slice(110,1110),original.slice(1000,2000))
 assert.deepEqual(out.slice(1530,3230),original.slice(3270,4970))
 assert.equal(speechTiming(ctx,{...src,numberOfChannels:2}).duration,5.4)
 const silent=ctx.createBuffer(1,1000,1000)
 assert.equal(speechTiming(ctx,silent),silent)
})

import {speechClock} from '../parcel/speech-clock.js'
test('lip and gesture cues follow the audio clock when the GPU skips frames, and stop immediately',t=>{
 const ctx={currentTime:10},times=[]
 let update,removed
 t.mock.method(globalThis,'setInterval',fn=>{update=fn;return 71})
 t.mock.method(globalThis,'clearInterval',id=>{removed=id})
 const stop=speechClock(ctx,v=>times.push(v))
 ctx.currentTime+=.25
 update()
 ctx.currentTime+=2.5
 update()
 stop()
 ctx.currentTime+=1
 update()
 assert.equal(removed,71)
 assert.deepEqual(times,[0,.25,2.75])
})
