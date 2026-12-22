// The same-origin showroom keeps its original rig, camera and motion mixer.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function lens(node){
 let w,angle=0,automatic=0,shot='full',manual=false
 function rotate(r){
  angle=r
  w?.__api.yaw(angle)
  node.dataset.yaw=angle.toFixed(3)
 }
 function direct(r,view=shot){
  automatic=r;shot=view
  if(!w||manual)return
  if(node.dataset.view!==view){w.__api.bodyView(view);node.dataset.view=view}
  rotate(r)
 }
 function zoom(scale,x){
  if(!w)return
  manual=true
  const old=w.__api.getZoom(),value=clamp(old*scale,1,4)
  const frame=node.querySelector('iframe').getBoundingClientRect()
  // Use the stage's focal zoom so a pinch around the face stays on the face.
  const clientX=clamp(x==null?.5:(x-frame.left)/frame.width,.47,.53)*w.innerWidth
  const clientY=w.innerHeight*(node.dataset.view==='face'?.44:node.dataset.view==='upper'?.22:.108)
  w.document.getElementById('c')?.dispatchEvent(new w.WheelEvent('wheel',{
   deltaY:-Math.log(value/old)/.0015,clientX,clientY,cancelable:true
  }))
  if(Math.abs(w.__api.getZoom()-value)>.001)w.__api.zoom(value)
  node.dataset.zoom=value.toFixed(2)
 }
 function reset(){
  manual=false
  w?.__api.zoom(1)
  node.dataset.zoom='1'
  direct(automatic,shot)
 }
 return {attach(win){w=win;delete node.dataset.view;reset()},direct,reset,zoom,factor:()=>w?.__api.getZoom()||1,
  turn(delta){manual=true;rotate(angle+delta)}}
}

export function gestures(hit,camera,actions){
 hit.addEventListener('contextmenu',e=>e.preventDefault())
 const fingers=new Map()
 let base,used=false,dragging=false,hold,tap,first=0
 function resize(scale,x,y){
  const old=camera.factor()
  const remainder=actions.resize(scale,old,x,y)
  camera.zoom(remainder,x)
 }
 const point=e=>({x:e.clientX,y:e.clientY})
 function read(){
  const [a,b]=fingers.values()
  if(!b)return a
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.max(3,Math.hypot(b.x-a.x,b.y-a.y))}
 }
 function stopHold(){clearTimeout(hold);dragging=false}
 function begin(e){
  if(e.button!==0||fingers.size>=2)return
  if(!fingers.size&&!hit.contains(e.target))return
  if(fingers.size&&e.pointerType!=='touch')return
  // A second finger can land beyond the silhouette. Keep it out of the market camera.
  if(fingers.size){e.stopPropagation();e.preventDefault()}
  clearTimeout(tap)
  hit.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,point(e))
  base=read()
  if(fingers.size===1){
   used=false
   actions.begin()
   if(actions.movable())hold=setTimeout(()=>{dragging=true;used=true;actions.lift()},420)
  }else{stopHold();used=true}
 }
 document.addEventListener('pointerdown',begin,true)
 hit.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,point(e))
  const next=read(),dx=next.x-base.x,dy=next.y-base.y
  if(!used&&Math.hypot(dx,dy)<5)return
  if(!used&&!next.length&&Math.abs(dy)>Math.abs(dx)&&actions.movable()){dragging=true;actions.lift()}
  used=true;clearTimeout(hold)
  if(next.length)resize(next.length/base.length,next.x,next.y)
  else if(dragging)actions.drag(dx,dy)
  else camera.turn(dx*.016)
  base=next
 }
 function end(e){
  if(!fingers.delete(e.pointerId))return
  stopHold()
  if(e.type!=='pointerup')used=true
  if(fingers.size){base=read();return}
  actions.end()
  if(used){first=0;return}
  const now=performance.now()
  if(first&&now-first<340){first=0;reset()}
  else{first=now;tap=setTimeout(()=>{first=0;actions.tap()},345)}
 }
 const reset=()=>{camera.reset();actions.home()}
 hit.onpointerup=hit.onpointercancel=hit.onlostpointercapture=end
 hit.onclick=e=>{if(!e.detail&&!e.pointerType)actions.tap()}
 hit.onkeydown=e=>{
  const key=e.key
  if(!['ArrowLeft','ArrowRight','+','=','-','0','Home'].includes(key))return
  e.preventDefault()
  actions.wake()
  if(key==='Home'||key==='0')reset()
  else if(key.startsWith('Arrow'))camera.turn(key==='ArrowLeft'?-.26:.26)
  else resize(key==='-'?.8:1.25)
 }
 hit.addEventListener('wheel',e=>{
  e.preventDefault();actions.wake()
  resize(Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)
 },{passive:false})
 return reset
}
