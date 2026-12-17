// One audio clock for rendered notes, local sound files and the actor's mouth.
export function soundtrack(score){
 const context=window.AudioContext?new AudioContext():null
 const tracks=new Map()
 let sample,bus,enabled=false,start=0,offset=0,current='',running=false
 const now=()=>context?.state==='running'?context.currentTime:performance.now()/1000
 function stop(){
  running=false
  sample?.stop()
  sample=null
  bus?.disconnect()
  bus=null
 }
 function note({start:at,pitch,dur,vel,prog}){
  if(at+dur<=offset)return
  const osc=context.createOscillator(),gain=context.createGain()
  const begin=start+Math.max(at-offset,0),end=start+at+dur-offset
  const vocal=prog===53
  osc.type=vocal?'triangle':'sine'
  osc.frequency.value=440*2**((pitch-69)/12)
  gain.gain.setValueAtTime(.0001,begin)
  gain.gain.exponentialRampToValueAtTime(vel*(vocal?.00165:.0012),Math.min(end,begin+.03))
  gain.gain.exponentialRampToValueAtTime(.0001,end)
  osc.connect(gain).connect(bus)
  osc.start(begin);osc.stop(end+.01)
 }
 function play(motion,from=0){
  stop()
  current=motion
  offset=from
  start=now()
  running=true
  if(!context||context.state!=='running')return
  bus=context.createGain()
  bus.gain.value=enabled?.82:0
  bus.connect(context.destination)
  const track=tracks.get(motion)
  if(track){
   const src=context.createBufferSource()
   sample=src
   src.buffer=track.buffer
   src.connect(bus)
   src.start(start,Math.min(from,src.buffer.duration))
  }else if(motion==='sing')score.notes.forEach(note)
  else{
   const tones={walk:[62,67],taste:[71,74,79],shop:[76,79,83]}[motion]
   tones.forEach((pitch,i)=>note({start:.14*i,pitch,dur:.35,vel:70,prog:0}))
  }
 }
 function jaw(t){
  const track=tracks.get(current)
  if(track)return track.mouth[Math.floor(t*30)]||0
  if(current==='sing'){
   const note=score.notes.find(n=>n.prog===53&&t>=n.start&&t<n.start+n.dur)
   return note?Math.sin(Math.PI*(t-note.start)/note.dur):0
  }
  return Math.max(0,Math.sin(18*t))*.59
 }
 async function load(motion,file,active){
  if(!context||file.size>12*1024*1024)throw Error('12MB 이하의 음원을 선택하세요.')
  const buffer=await context.decodeAudioData(await file.arrayBuffer())
  if(buffer.duration>60||buffer.duration<.25)throw Error('0.25초에서 60초 사이의 음원을 선택하세요.')
  const mouth=new Float32Array(Math.ceil(buffer.duration*30))
  const frame=buffer.sampleRate/30
  for(let channel=0;channel<buffer.numberOfChannels;channel++){
   const samples=buffer.getChannelData(channel)
   for(let i=0;i<samples.length;i++)mouth[Math.floor(i/frame)]+=samples[i]**2
  }
  for(let i=0;i<mouth.length;i++)mouth[i]=Math.min(1,Math.sqrt(mouth[i]/frame/buffer.numberOfChannels)*6)
  if(active())tracks.set(motion,{buffer,mouth})
 }
 return {load,play,stop,jaw,
  clear(){tracks.clear();stop()},
  resume:()=>context?.resume(),
  mute(value){enabled=!value;if(bus)bus.gain.value=enabled?.82:0},
  time:()=>running?offset+now()-start:offset,
  duration:cue=>tracks.get(cue.motion)?.buffer.duration??cue.duration,
  custom:motion=>tracks.has(motion),
  supported:!!context
 }
}
