// Frame timestamps and the narration share a deterministic timeline. Encoding
// waits for each actual 3D render, even where rendering cannot keep up live.
import {Muxer,ArrayBufferTarget} from './vendor/webm-muxer.mjs'
const fps=24,hz=48000
const video={codec:'vp8',width:720,height:1280,framerate:fps,bitrate:4800000}
const sound={codec:'opus',numberOfChannels:1,sampleRate:hz,bitrate:112000}
export async function supported(){
 try{return (await VideoEncoder.isConfigSupported(video)).supported&&(await AudioEncoder.isConfigSupported(sound)).supported}
 catch{return false}
}
export async function encode(film,sequence,clips,seconds,draw,cancelled){
 const target=new ArrayBufferTarget()
 const mux=new Muxer({target,firstTimestampBehavior:'offset',
  video:{codec:'V_VP8',width:720,height:1280,frameRate:fps},
  audio:{codec:'A_OPUS',numberOfChannels:1,sampleRate:hz}})
 const count=Math.ceil(seconds*fps)
 const offline=new OfflineAudioContext(1,count*hz/fps,hz)
 clips.forEach((clip,i)=>{
  const source=offline.createBufferSource()
  source.buffer=clip;source.connect(offline.destination);source.start(sequence[i].start)
 })
 const samples=(await offline.startRendering()).getChannelData(0)
 let failed
 const error=e=>{failed=e}
 const ve=new VideoEncoder({output:(v,m)=>mux.addVideoChunk(v,m),error})
 const ae=new AudioEncoder({output:(v,m)=>mux.addAudioChunk(v,m),error})
 try{
  ve.configure(video);ae.configure(sound)
  for(let i=0;i<count;i++){
   if(cancelled())return
   if(failed)throw failed
   const stamp=Math.round(i*1e6/fps)
   await draw(i/fps,i,count)
   if(cancelled())return
   const v=new VideoFrame(film,{timestamp:stamp,duration:Math.round((i+1)*1e6/fps)-stamp})
   try{ve.encode(v,{keyFrame:i%(fps*2)===0})}finally{v.close()}
   const size=hz/fps
   const a=new AudioData({format:'f32-planar',numberOfChannels:1,numberOfFrames:size,sampleRate:hz,timestamp:stamp,
    data:samples.slice(i*size,(i+1)*size)})
   try{ae.encode(a)}finally{a.close()}
   if(ve.encodeQueueSize>9)await ve.flush()
  }
  await Promise.all([ae.flush(),ve.flush()])
  if(failed)throw failed
  mux.finalize()
  return target.buffer
 }finally{
  if(ve.state!=='closed')ve.close()
  if(ae.state!=='closed')ae.close()
 }
}
