// A small original score. Schedule ahead against the audio clock, independent of GPU frame time.
export function score(ctx,out,id,duration){
 if(!ctx||!out)return ()=>{}
 const waltz=id.startsWith('ballet'),swing=id.startsWith('charleston'),latin=id.startsWith('salsa')
 const beat=60/(waltz?98:latin?112:swing?152:106)
 const start=ctx.currentTime+.04,stop=start+duration/1000,meter=waltz?3:4
 const noise=ctx.createBuffer(1,Math.round(.2*ctx.sampleRate),ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const master=ctx.createGain()
 master.gain.setValueAtTime(.6,start)
 master.gain.setValueAtTime(.6,stop-.4)
 master.gain.linearRampToValueAtTime(.0001,stop)
 master.connect(out)
 function play(at,frequency,level,len,type='sine',end){
  const env=ctx.createGain(),source=frequency?ctx.createOscillator():ctx.createBufferSource()
  if(frequency){
   source.type=type;source.frequency.setValueAtTime(frequency,at)
   if(end)source.frequency.exponentialRampToValueAtTime(end,at+len)
   source.connect(env)
  }else{
   const filter=ctx.createBiquadFilter();filter.type='highpass';filter.frequency.value=end
   source.buffer=noise;source.connect(filter);filter.connect(env)
  }
  env.connect(master)
  env.gain.setValueAtTime(.0001,at)
  env.gain.exponentialRampToValueAtTime(level,at+.008)
  env.gain.exponentialRampToValueAtTime(.0001,at+len)
  source.start(at);source.stop(at+len+.01)
 }
 let i=0
 function fill(){
  while(start+i*beat/4<Math.min(stop,ctx.currentTime+1)){
   const s=i%(meter*4),bar=Math.floor(i/(meter*4))
   const t=start+i++*beat/4+(swing&&s%4===2?.12*beat:0)
   if(t<ctx.currentTime-.04)continue
   const root=[0,-5,-2,-7][bar%4]
   const hz=n=>110*2**((root+n)/12)
   if(waltz){
    if(s%4===0)play(t,hz(s===0?-12:7),.18,beat*2)
    if(s%2===0)play(t,hz([12,19,24,27,26,19][s/2]),.12,beat*1.8)
    continue
   }
   if((latin?[0,8,14]:[0,6,8,11]).includes(s))play(t,149,.45,.24,'sine',39)
   if(s===4||s===12){play(t,0,.2,.17,'',990);play(t,202,.13,.13,'triangle',115)}
   if(s%2===0||bar%4===3)play(t,0,s%4===2?.099:.045,.075,'',7800)
   if((latin?[0,5,10,14]:[0,3,6,10,14]).includes(s))play(t,hz(s===10?-5:-12),.22,.33,'triangle')
   if([2,7,10,15].includes(s)){
    const n=[7,12,15,19][([2,7,10,15].indexOf(s)+(bar%2)*2)%4]
    play(t,hz(n),.091,.33,'triangle');play(t,hz(n+7),.046,.29)
   }
  }
 }
 fill()
 const handle=setInterval(fill,280)
 return ()=>{clearInterval(handle);master.disconnect()}
}
