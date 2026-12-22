import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {phones} from '../studio/phone-times.js'
import {broadcastLines} from '../studio/lines.js'
import {performanceLine,eyeLine} from '../studio/performance-line.js'

function audio(duration){
 const data=new Float32Array(Math.ceil(duration*16000)).fill(.15)
 return {duration,numberOfChannels:1,sampleRate:16000,getChannelData:()=>data}
}
test('the alignment matches the exact broadcast recordings',async()=>{
 const hashes=JSON.parse(await readFile(new URL('voice-sha256.json',import.meta.url)))
 assert.deepEqual(Object.keys(phones).sort(),Object.keys(broadcastLines).sort())
 for(const key in phones){
  const bytes=await readFile(new URL('../studio/voice/'+key+'.mp3',import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[key],key)
  let prev=0
  for(const [sound,start,end] of phones[key]){
   assert.match(sound,/^[aeEoiuzwymlphks]$/)
   assert.ok(start>=prev&&end>start,key)
   prev=end
  }
 }
})
test('60 Hz face tracks retain bilabial contacts even under continuous sound',()=>{
 for(const [key,marks] of Object.entries(phones)){
  const record={audio:audio(marks.at(-1)[2]/100+.14)}
  const line=performanceLine(key,record)
  assert.equal(performanceLine(key,record),line)
  assert.equal(line.fps,60)
  assert.equal(line.tongue.length,line.frames.length)
  assert.equal(line.openMm.length,line.frames.length)
  assert.ok(line.frames.every(f=>f.length===line.channels.length&&f.every(x=>x>=0&&x<=1)))
  assert.equal(line.openMm[0],0)
  assert.equal(line.openMm.at(-1),0)
  for(const [sound,start] of marks){
   if(sound!=='p'&&sound!=='m')continue
   const i=Math.round((start+1)*.6)
   assert.ok(line.openMm[i]<.1,key)
   assert.ok(line.frames[i][line.channels.indexOf('mouthClose')]>0,key)
  }
 }
})
test('other audio and missing recordings do not borrow the broadcast lips',()=>{
 const line={fps:30}
 assert.equal(performanceLine('fold',null),null)
 assert.equal(performanceLine('fold',{line,audio:audio(1)}),line)
 assert.equal(performanceLine('aisle',{line,audio:audio(4)}),line)
})
test('the host looks at the plate, releases its cue and respects other performances',()=>{
 const eyes=eyeLine(),w={},foreign={key:'dance'}
 eyes.follow(w,.6,5,-1)
 assert.ok(w.__actingCue.x<0)
 eyes.follow(w,.6,5,1)
 assert.ok(w.__actingCue.x>0)
 eyes.follow(w,3,5,1)
 assert.equal(w.__actingCue.x,0)
 eyes.reset()
 assert.equal(w.__actingCue,undefined)
 w.__actingCue=foreign
 eyes.follow(w,1,4,1)
 eyes.reset()
 assert.equal(w.__actingCue,foreign)
})
