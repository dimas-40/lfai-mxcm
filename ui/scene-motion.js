// All scene geometry is evaluated from a shared clock, including still frames.
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x){const t=clamp(x);return t*t*(3-2*t)}

export function pose(route,score,index,at,duration,w,h,jaw){
  if(!route[index]||!Number.isFinite(duration)||duration<=0||w<=0||h<=0)throw RangeError('Invalid scene or viewport')
  const cue=route[index],t=clamp(at/duration),[to,z]=cue.station
  const before=index?route[index-1].station[0]:-5.65
  const span=[.88,.32,.55,.25][index],s=ease(t/span)
  const walk=Math.sin(Math.PI*clamp(t/span))
  const x=before+(to-before)*s
  const beat=at*score.bpm*Math.PI/30
  const turn=.07+Math.sign(to-before)*1.42*walk
  const taste=index===1?ease((t-.34)*5)*(1-ease((t-.69)*5)):0
  const sing=index===3?ease(t*5):0
  const shop=index===2?ease((t-.54)*5):0
  const state={x,z,time:at,turn,walk,stride:Math.abs(x-before)*Math.PI/.38,
   beat,taste,shop,sing,holding:index===1&&t>.32&&t<.52,jaw}
  const yaw=.12+.085*Math.cos(t*Math.PI),pitch=.16+.22*walk
  const c=Math.cos(yaw),sn=Math.sin(yaw),u=Math.sin(pitch),v=Math.cos(pitch)
  const distance=3.39+walk*1.84+(index===0?1.28*(1-s):0)
  const unit=Math.min(w/(distance*.78),h/distance)
  const m=new Float32Array([c,0,-sn,unit*2/w,-sn*u,v,-c*u,unit*2/h,sn*v,u,c*v,0,
    x,1.09,z,0,at,index===3?.35:0,0,-9])
  const caption=cue.captions[Math.min(cue.captions.length-1,Math.floor(t*cue.captions.length))]
  return {m,state,caption}
}

export function mouth(score,motion,t){
  if(motion==='sing'){
    const note=score.notes.find(n=>n.prog===53&&t>=n.start&&t<n.start+n.dur)
    return note?Math.sin(Math.PI*(t-note.start)/note.dur):0
  }
  return Math.max(0,Math.sin(18*t))*.59
}
