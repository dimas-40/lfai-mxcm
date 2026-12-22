import {expressionTimes} from './expression-times.js?v=set64'
import {phones} from './phone-times.js?v=face63'

// F02 / HEAD03. Articulation is sampled at 60 Hz and interpolated by actLine.
// The audio clock is authoritative, including when the face arrives mid-sentence.
const clamp=x=>Math.max(0,Math.min(x,1))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const bell=(t,c,w)=>Math.exp(-((t-c)**2)/(2*w*w))
const cache=new WeakMap()
const questions=new Set(['share','red','match','pair','second','welcomeBack','fold','encore'])
const channels=['jawOpen','mouthClose','mouthFunnel','mouthPucker','mouthStretch_L','mouthStretch_R',
 'mouthUpperUp_L','mouthUpperUp_R','mouthLowerDown_L','mouthLowerDown_R','mouthPress_L','mouthPress_R',
 'mouthSmile_L','mouthSmile_R','browInnerUp_L','browInnerUp_R','browOuterUp_L','browOuterUp_R',
 'cheekSquint_L','cheekSquint_R']
const vowels={a:10.2,e:8.8,E:7.2,i:4.2,o:7.4,u:4.1,z:4.5,w:4.5,y:4.2}
export function performanceLine(key,record){
 if(!record)return null
 const {audio,line}=record,marks=phones[key]
 if(!marks||audio.numberOfChannels!==1||Math.abs(audio.duration-marks.at(-1)[2]/100)>.38)return line
 if(cache.has(record))return cache.get(record)
 const fitted=solve(key,audio,marks)
 cache.set(record,fitted)
 return fitted
}

function solve(key,audio,marks){
 const fps=60,n=Math.ceil(audio.duration*fps)+1,sr=audio.sampleRate
 const samples=audio.getChannelData(0),frames=[],tongue=[],openMm=[],required=[]
 const close=[],energy=[]
 for(let i=0;i<n;i++){
  const t=i/fps,a=Math.max(0,Math.round((t-.027)*sr)),b=Math.min(samples.length,Math.round((t+.027)*sr))
  let power=0
  for(let j=a;j<b;j++)power+=samples[j]*samples[j]
  energy.push(clamp((Math.sqrt(power/Math.max(1,b-a))-.005)*6.1))
 }
 for(let i=0;i<n;i++){
  const t=i/fps,end=audio.duration-t,edge=smooth(t/.055)*smooth(end/.065)
  const amp=(energy[Math.max(0,i-1)]+2*energy[i]+energy[Math.min(i+1,n-1)])/4
  let seal=0,round=0,front=0,open=0,tap=0,back=0,hiss=0
  for(const [p,a,b] of marks){
   const s=a/100,e=b/100
   if(s>t+.1)break
   if(e<t-.08)continue
   if(p==='m'||p==='p'){
    // Meet before the release. Even short stops need a visible contact frame.
    const release=p==='p'?Math.min(e-.012,s+.066):e-.008
    const until=Math.max(s+.014,release)
    seal=Math.max(seal,smooth((t-s+.053)/.048)*smooth((until+.042-t)/.042))
    continue
   }
   const lead='ouw'.includes(p)?.094:.062
   const w=smooth((t-s+lead)/(lead+.006))*smooth((e+.058-t)/.072)
   if(p in vowels)open=Math.max(open,w*vowels[p])
   if('ouw'.includes(p))round=Math.max(round,w)
   if('iEy'.includes(p))front=Math.max(front,w)
   if(p==='l')tap=Math.max(tap,w)
   if(p==='k')back=Math.max(back,w)
   if(p==='s')hiss=Math.max(hiss,w)
  }
  const free=(1-seal)*edge,voice=smooth(amp/.25),art=free*(.27+.73*voice)
  const gap=(1.75*amp+open*(.34+.54*amp)*voice)*(1-.34*hiss)*free
  const smile=(.038+.052*bell(t,.43,.28)+.07*bell(end,.46,.26))*edge*(1-.85*round)*(1-.7*seal)
  const brow=(.035+.092*bell(t,.32,.18)+(questions.has(key)?.17:.036)*bell(end,.5,.26))*edge
  const funnel=.185*round*art,pucker=.22*round*art
  const stretch=(.15*front+.035*hiss)*art,raise=.044*front*art,lower=.046*open/10*art
  const press=.06*seal*edge
  frames.push([0,0,funnel,pucker,stretch,stretch,raise,raise,lower,lower,press,press,
    smile,smile*.86,brow*.87,brow,brow*.47,brow*.4,smile*.85,smile*.72])
  // F02 centre-rim displacement, in mm. Keep the jaw moving under a closed lip.
  const offset=7.05*funnel+.061*pucker-.458*stretch+8.881*raise+10.895*lower-5.31*press+.031*smile
  required.push((gap-offset)/33.021)
  close.push(seal*edge)
  openMm.push(gap)
  tongue.push([(.8*tap+.1*hiss)*art,-(.14*tap+.05*round)*art,.7*back*art,.2+.025*gap,.85*tap*art])
 }
 const jaw=required.map((x,i)=>Math.max(x,.037*close[i]))
 for(let i=1;i<n;i++)jaw[i]=Math.max(jaw[i],jaw[i-1]-.042)
 for(let i=n-2;i>=0;i--)jaw[i]=Math.max(jaw[i],jaw[i+1]-.042)
 for(let i=1;i<n-1;i++){
  const angle=Math.max(required[i],(jaw[i-1]+2*jaw[i]+jaw[i+1])/4)
  frames[i][0]=angle
  frames[i][1]=(angle-required[i])*33.021/39.521
 }
 return {fps,channels,frames,openMm,tongue,fitted:true}
}

// Only direct the embedded shopping host. Never take over a showroom performance.
export function eyeLine(){
 const cue={key:'market',overlay:true,t:0,x:0,y:0,blink:0}
 let owner
 function reset(){
  if(owner?.__actingCue===cue)delete owner.__actingCue
  owner=null
 }
 function follow(w,time,length,side,key){
  if(owner!==w)reset()
  if(w.__actingCue && w.__actingCue!==cue)return
  owner=w
  const look=smooth((time-.12)/.19)*smooth((Math.min(1.8,length*.5)-time)/.36)
  cue.t=time
  cue.x=side*.22*look
  cue.y=.045+Math.abs(side)*.075*look
  const timing=expressionTimes[key]
  const blink=timing?.blink??length*.64
  cue.blink=smooth((time-blink+.07)/.068)*smooth((blink+.112-time)/.104)
  // Small eye movements between points of emphasis. Keep the spoken mouth track intact.
  let lift=0,warmth=0,fixation=0
  if(timing){
   for(let i=0;i<timing.peaks.length;i++){
    const [at,amount]=timing.peaks[i]
    lift=Math.max(lift,amount*bell(time,at-.082,.107))
    warmth=Math.max(warmth,amount*bell(time,at+.074,.174))
    const drift=smooth((time-at+.16)/.055)*smooth((at+.23-time)/.069)
    fixation+=(i%2?-1:1)*amount*drift
   }
  }
  cue.brow=.15*lift*(1-cue.blink)
  cue.cheek=.088*warmth
  cue.x+=.018*fixation*(1-Math.abs(side)*look)
  cue.y+=.012*warmth-.013*lift
  w.__actingCue=cue
 }
 return {follow,reset}
}
