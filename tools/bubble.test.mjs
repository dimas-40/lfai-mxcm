import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bubblePlace} from '../studio/bubble-layout.js'
import {village} from '../ui/village.js'

const rect=(left,top,w,h)=>({left,right:left+w,top,bottom:top+h})
const sizes=[{w:205,h:56,limit:205},{w:142,h:86,limit:142}]
const clear=(a,b)=>a.right+12<=b.left||b.right+12<=a.left||a.bottom+12<=b.top||b.bottom+12<=a.top

test('the balloon changes sides, wraps, or asks for a dedicated row',()=>{
 const screen=rect(12,12,386,102),face=rect(179,13,51,77)
 const left=rect(12,12,146,102),right=rect(257,12,141,102)
 const fit=bubblePlace(screen,face,[left],sizes)
 assert.equal(fit.tail,'left')
 assert.equal(fit.limit,142)
 assert.equal(bubblePlace(screen,face,[right],sizes).tail,'right')
 assert.equal(bubblePlace(screen,face,[left,right],sizes),undefined)
})

test('mobile and desktop placements leave room for the speaker, tail and controls',()=>{
 let seed=55,shown=0
 const random=n=>Math.floor(n*(seed=seed*16807%2147483647)/2147483647)
 for(const [w,h] of [[320,510],[390,844],[844,390],[1366,820]]){
  const box=rect(12,12,w-24,h-24)
  for(let i=0;i<80;i++){
   const face=rect(random(w-64),random(h-100),64,95)
   const blocks=Array.from({length:10},()=>rect(random(w),random(h),45+random(145),32+random(79)))
   const fit=bubblePlace(box,face,blocks,sizes)
   if(!fit)continue
   const r=rect(fit.x,fit.y,fit.w,fit.h)
   assert.ok(r.left>=box.left&&r.top>=box.top&&r.right<=box.right&&r.bottom<=box.bottom)
   assert.ok([face,...blocks].every(b=>clear(b,r)))
   shown++
  }
 }
 assert.ok(shown>200)
})

test('street and parcel geometry keep the four stops and the moving delivery van selectable',()=>{
 for(const street of [true,false]){
  const data=village(street),ids=new Set()
  assert.ok(data.length>0&&data.length%33===0&&data.every(Number.isFinite))
  for(let i=9;i<data.length;i+=33){
   ids.add(data[i])
   assert.equal(data[i],data[i+11])
   assert.equal(data[i],data[i+22])
  }
  assert.deepEqual([...ids].filter(id=>id>=0).sort(),[0,1,2,3,4])
 }
})
