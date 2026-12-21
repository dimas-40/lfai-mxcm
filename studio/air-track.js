// Schedule a cut as soon as its buffer is decoded. The Web Audio renderer
// carries the transition even if assembling the actor blocks the UI thread.
export function airTrack(ctx,bus,cuts,recording,duration,onFrame,onFinish){
 const queue=[],speakers=new Set()
 let cancelled=false,scheduled=false,cursor=0,previous=-1
 const pending=cuts.map(cue=>{
  try{return Promise.resolve(recording(cue.key)).catch(()=>null)}
  catch{return Promise.resolve(null)}
 })
 function sample(){
  if(cancelled)return
  const now=ctx.currentTime
  // Skip stale gestures after an expensive frame. Never replay their audio.
  while(queue[cursor+1]?.start<=now)cursor++
  const cut=queue[cursor]
  if(!cut||now<cut.start)return
  if(now>=cut.end&&scheduled&&cursor===cuts.length-1){
   stop()
   onFinish()
   return
  }
  const changed=previous!==cursor
  previous=cursor
  onFrame(cursor,cut.record,Math.min(now,cut.end)-cut.start,changed)
 }
 function stop(){
  if(cancelled)return
  cancelled=true
  clearInterval(timer)
  for(const node of speakers){
   node.onended=null
   node.stop()
   node.disconnect()
  }
  speakers.clear()
 }
 const timer=setInterval(sample,16)
 async function schedule(){
  let end=0
  for(let i=0;i<cuts.length;i++){
   let record=await pending[i]
   if(cancelled)return
   const start=Math.max(end,ctx.currentTime+.03)
   if(record){
    let node
    try{
     node=ctx.createBufferSource()
     node.buffer=record.audio
     node.connect(bus)
     node.onended=()=>{node.disconnect();speakers.delete(node)}
     node.start(start)
     speakers.add(node)
    }catch{
     node?.disconnect()
     record=null
    }
   }
   end=start+(record?record.audio.duration:duration(cuts[i])/1000)
   queue.push({start,end,record})
  }
  scheduled=true
 }
 schedule()
 return stop
}
