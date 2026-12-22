// The existing Parksy showroom owns the GLB, suit rig, motion cache and transitions.
// Durations are the final keyframe of motion-bank.json?fit=28, before the return loop.
// Its motion-capture attribution is in /lfai-webgl/stage/showroom/body/NOTICE.md.
const timing={
 moonwalk:6033,ballet_arch:15267,m_turn:2033,
 breakdance_long:37500, breakdance_footwork:21300, breakdance_jumptwist:6767,
 salsa1:18700, salsa2:18933, charleston_fancy:4667, charleston_duet:4233,
 ballet_pirouette:9367, ballet_glissade:9533, ballet_arabesque:16000
}
const step=(move,yaw=0)=>({move,ms:timing[move],yaw})
const show=(label,...steps)=>({id:steps[0].move,label,steps})
export const shows=[
 show('브레이크 롱',step('breakdance_long')),
 show('살사',step('salsa1',-.11)),
 show('풋워크',step('breakdance_footwork',.15)),
 show('점프 트위스트',step('breakdance_jumptwist')),
 show('찰스턴',step('charleston_fancy',-.16),step('charleston_duet',.1)),
 show('발레',step('ballet_pirouette',.12),step('ballet_glissade',-.12),step('ballet_arabesque'))
]
const library=new Set([...Object.keys(timing),'m_run','m_walk','m_turn','UAL_Idle_Loop'])
const gestures=new Set('welcome present offer shrug wonder deny agree halt relief pledge win bow farewell'.split(' '))
// The reflected product gesture is not a separate public show.
const isGesture=id=>id==='offer-left'||gestures.has(id)
const blobs=new Map()
const requests=new WeakMap()
function gesture(id){
 if(!blobs.has(id)){
  const url=id==='offer-left'?new URL('./offer-left.glb?v=face63',import.meta.url):'/lfai-webgl/stage/showroom/performance/'+id+'.glb?v=28'
  const load=fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8500)}).then(response=>{
   if(!response.ok)throw Error('동작을 불러올 수 없습니다. '+id)
   return response.blob()
  }).catch(error=>{blobs.delete(id);throw error})
  blobs.set(id,load)
 }
 return blobs.get(id)
}

// A File must belong to the destination realm. Reuse that exact immutable
// object so the suit can reuse its fitted animation rather than retarget it.
const wardrobe=new WeakMap()
function outfit(w,id){
 if(!wardrobe.has(w))wardrobe.set(w,new Map())
 const cache=wardrobe.get(w)
 if(!cache.has(id)){
  const task=gesture(id).then(blob=>{
   const file=new w.File([blob],id+'.glb',{type:'model/gltf-binary'})
   const fitted=Promise.resolve(w.__api.prepareGesture?.(file))
   fitted.catch(()=>cache.delete(id))
   return {file,fitted}
  }).catch(error=>{cache.delete(id);throw error})
  cache.set(id,task)
 }
 return cache.get(id)
}
export async function prepareMoves(w,ids,current=()=>true){
 for(const id of new Set(ids)){
  if(!current())return
  if(!isGesture(id))continue
  try{
   if(!w)await gesture(id)
   else await (await outfit(w,id)).fitted
  }catch{} // Foreground play retries the failed take or keeps the previous pose.
 }
}
export function cancelMove(w){if(w)requests.delete(w)}

// Resolve to the showroom's duration in seconds, or 0 if a later cue won.
export async function playMove(w,id){
 if(!library.has(id)&&!isGesture(id))throw RangeError('등록되지 않은 동작 '+id)
 const token={}
 requests.set(w,token)
 if(library.has(id))return w.__api.swapMotion(id)
 const {file,fitted}=await outfit(w,id)
 await fitted
 if(requests.get(w)!==token)return 0
 return w.__api.swapMotion(file)
}

// A full-length dance, individual takes and a cue sheet can share the same live rig.
const expressions=['두 팔로 환영','상품 소개','건네기','어깨 으쓱','놀람','고개 젓기','끄덕임','잠깐만요','안도','약속','환호','인사','손 흔들기']
const acting=[...gestures].map((move,i)=>({
 id:move,label:expressions[i],solo:true,steps:[{move,ms:move==='present'?5000:4000,yaw:0}]
}))
const act=(move,yaw=0,cut='wide')=>({move,yaw,cut,ms:timing[move]||(move==='present'?5000:4000)})
const scene=(id,label,...steps)=>({id,label,steps,scripted:true})
export const programme=[
 ['댄스',shows.concat([
  show('문워크',step('moonwalk',-.62)),show('살사 Ⅱ',step('salsa2',.1)),
  show('발레 아치',step('ballet_arch',-.32))
 ])],
 ['기획 공연',[
  scene('market-night','야시장 오프닝',act('welcome'),act('m_turn',.21),act('moonwalk',-.78,'side'),act('breakdance_jumptwist',.09,'floor'),act('win'),act('bow')),
  scene('last-dumpling','마지막 만두',act('offer',-.28),act('wonder',.18),act('deny'),act('shrug'),act('relief'),act('agree',-.17),act('farewell')),
  scene('charleston-duel','발끝 대결',act('charleston_fancy'),act('charleston_duet',.24,'side'),act('breakdance_footwork',-.18,'floor'),act('win'),act('bow')),
  scene('ballet-night','달빛 커튼콜',act('ballet_glissade',.17),act('ballet_arch',-.49,'side'),act('ballet_pirouette'),act('ballet_arabesque',.36),act('bow'),act('farewell'))
 ]],
 ['제스처',acting]
]
// Change emphasis with the second phrase in the actual recorded line.
export const emphasis={
 headline:[.54,'present',-.18],fold:[.52,'agree',-.16],share:[.5,'offer',0],
 red:[.46,'offer',-.29],sauce:[.5,'halt',-.12],bowl:[.43,'present',-.17],
 solo:[.55,'offer',-.2],second:[.43,'offer',-.12],pair:[.45,'wonder',-.18],
 compare:[.47,'present',-.21],handoff:[.58,'farewell',0],rhythm:[.64,'win',0],
 match:[.45,'offer',-.24],platter:[.58,'agree',0],encore:[.44,'farewell',0]
}

// Deal one take per scroll, without replacement. Short pauses inside one fling
// do not restart a GLB. After a dance, leave time for a recognisable phrase.
export function walkingShow(random=Math.random){
 const takes=[
  ['m_run',-.84,0],['charleston_fancy',-.1,2250],['m_walk',-.71,450],
  ['moonwalk',.86,2450],['salsa2',-.23,2350],['charleston_duet',.31,2000],
  ['breakdance_jumptwist',0,2750],['ballet_glissade',-.21,2300]
 ]
 let deck=[],last=''
 return ()=>{
  if(!deck.length){
   deck=takes.slice()
   for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
   }
   if(deck.at(-1)[0]===last)deck.reverse()
  }
  const [move,yaw,hold]=deck.pop()
  last=move
  return {move,yaw,hold}
 }
}
