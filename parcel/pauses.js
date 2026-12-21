// Only the site's short mono speech clips pass through here. Retain breath
// and intonation. Shorten sustained silence below -42 dBFS, never speech.
export function speechTiming(ctx,buffer){
 if(buffer.numberOfChannels!==1||buffer.duration>30)return buffer
 const pcm=buffer.getChannelData(0),sr=buffer.sampleRate
 const samples=ms=>Math.round(sr*ms/1000)
 const cuts=[]
 let quiet=0
 for(let i=0;i<=pcm.length;i++){
  if(i<pcm.length&&Math.abs(pcm[i])<.00794)continue
  const length=i-quiet
  if(length===pcm.length)return buffer
  const edge=quiet===0||i===pcm.length
  if(length>=samples(edge?310:630)){
   // Leave 110 ms before the initial consonant, 160 ms for a release,
   // and a 420 ms beat at a longer sentence break.
   if(quiet===0)cuts.push([0,i-samples(110)])
   else if(i===pcm.length)cuts.push([quiet+samples(160),i])
   else cuts.push([quiet+samples(210),i-samples(210)])
  }
  quiet=i+1
 }
 if(!cuts.length)return buffer
 const n=cuts.reduce((size,[a,b])=>size-(b-a),pcm.length)
 const audio=ctx.createBuffer(1,n,sr),out=audio.getChannelData(0)
 let read=0,write=0
 for(const [a,b] of cuts){
  out.set(pcm.subarray(read,a),write)
  write+=a-read;read=b
  // Fade the two quiet edges to zero for 3 ms to avoid a click.
  const span=samples(3)
  for(let i=1;i<=span;i++){
   const factor=(i-1)/span
   if(a>0)out[write-i]*=factor
   if(b<pcm.length)out[write+i-1]=pcm[b+i-1]*factor
  }
  if(b<pcm.length){write+=span;read+=span}
 }
 out.set(pcm.subarray(read),write)
 return audio
}
