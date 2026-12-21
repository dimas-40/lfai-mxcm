// The existing Parksy showroom owns the GLB, suit rig, motion cache and transitions.
// Durations are the final keyframe of motion-bank.json?fit=28, before the return loop.
// Its motion-capture attribution is in /lfai-webgl/stage/showroom/body/NOTICE.md.
const timing={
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
const blobs=new Map()
const requests=new WeakMap()
function gesture(id){
 if(!blobs.has(id)){
  const url='/lfai-webgl/stage/showroom/performance/'+id+'.glb?v=28'
  const load=fetch(url,{credentials:'omit'}).then(response=>{
   if(!response.ok)throw Error('동작을 불러올 수 없습니다. '+id)
   return response.blob()
  }).catch(error=>{blobs.delete(id);throw error})
  blobs.set(id,load)
 }
 return blobs.get(id)
}

// Resolve to the showroom's duration in seconds, or 0 if a later cue won.
export async function playMove(w,id){
 if(!library.has(id)&&!gestures.has(id))throw RangeError('등록되지 않은 동작 '+id)
 const token={}
 requests.set(w,token)
 if(library.has(id))return w.__api.swapMotion(id)
 const data=await gesture(id)
 if(requests.get(w)!==token)return 0
 return w.__api.swapMotion(new w.File([data],id+'.glb',{type:'model/gltf-binary'}))
}
