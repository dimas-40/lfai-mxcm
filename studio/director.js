import {catalog} from '../commerce/catalog.js?v=core61'
// The host takes cues only from this tab. The director has no storage or network client.
export const dishes=['rice','mandu','soup']
const names=catalog.slice(0,3).map(p=>p.short)
const recipes={
 mandu:['fold','share'],rice:['red','sauce'],soup:['bowl','solo']
}
const gestures={
 headline:'welcome',second:'welcome',welcomeBack:'welcome',fold:'offer',share:'wonder',bowl:'offer',
 solo:'agree',red:'present',sauce:'offer',compare:'agree',handoff:'bow',pair:'offer',match:'offer',
 platter:'win',closeup:'present',put:'agree',turn:'offer',tour:'present',studio:'pledge',parcel:'present',
 pick:'wonder',seal:'present',aisle:'present',rhythm:'win',encore:'bow'
}
const cue=(key,shot='full',yaw=0)=>({key,shot,move:gestures[key]||'offer',yaw})
export function createDirector(){
 let last,away=false,returned=false
 const seen=new Map(),bag=new Map(),curious=new Map()
 const has=id=>bag.get(id)>0
 function basket(qty){bag.clear();catalog.forEach((p,i)=>bag.set(p.model,(bag.get(p.model)||0)+(qty[i]||0)))}
 function observe(id){
  if(!dishes.includes(id))return
  last=id;seen.set(id,(seen.get(id)||0)+1)
 }
 function select(){
  if(has('rice')&&!has('mandu'))return 'mandu'
  if(has('mandu')&&!has('rice'))return 'rice'
  return last||dishes.find(has)||'mandu'
 }
 function pairing(d){
  if(has('rice')&&has('mandu')&&d!=='soup')return 'platter'
  if(d==='rice'&&has('mandu'))return 'pair'
  if(d==='mandu'&&has('rice'))return 'match'
 }
 function script(choice,party){
  if(party===1||party===2){
   const one=party===1,d=one?'soup':'rice',index=dishes.indexOf(d)
   returned=false
   observe(d)
   return {id:d,index,name:names[index],cuts:[
    cue(one?'solo':'red','host'),cue(one?'bowl':'sauce','product',-.35),
    cue('closeup','pair',-.21),cue('compare','close')
   ]}
  }
  const chosen=catalog.find(p=>p.sku===choice)
  const d=chosen?.model||(dishes.includes(choice)?choice:select())
  const index=chosen?catalog.indexOf(chosen):dishes.indexOf(d)
  const next=pairing(d),[dish,note]=recipes[d]
  const first=returned?'welcomeBack':next||(!choice&&dishes.some(has)?'second':'headline')
  returned=false
  observe(d)
  return {
   id:d,index,name:catalog[index].short,
   cuts:[cue(first,'host'),cue(dish,'product',-.36),cue(note,'pair',-.16),
    cue(curious.has(d)?'compare':'handoff','close',0)]
  }
 }
 function respond(key,why='look',product){
  if(key==='put'){
   if(has('mandu')&&has('rice'))return cue('platter')
   return cue('put')
  }
  if(!dishes.includes(key))return cue(key)
  const prior=seen.get(key)||0
  observe(key)
  if(why==='turn'){
   const turns=(curious.get(key)||0)+1
   curious.set(key,turns)
   return cue(turns%2?recipes[key][1]:'turn','full',-.26)
  }
  if(why==='detail')return cue(curious.has(key)?'compare':recipes[key][0],'full',-.37)
  if(why==='return'||returned){returned=false;return cue('welcomeBack')}
  const line=pairing(key)||(has(key)?'compare':prior%3===1?recipes[key][0]:prior%3===2?recipes[key][1]:key)
  return cue(line,'full',-.18)
 }
 return {basket,script,respond,select,
  leave(){away=true},
  returnToStore(){if(!away)return false;away=false;returned=true;return true}
 }
}
