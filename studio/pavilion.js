import {station,makeCounter,setDish} from './counter.js?v=table66'
import {meal} from './dish.js?v=table66'
import {hanok,floorY} from './hanok.js?v=room65'
import {getMesh,modelPose} from '../ui/objects.js?v=room65'

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const rooms=new WeakMap()
function build(w){
 const {THREE:T,model,cam}=w.__dbg
 let scene=model
 while(scene.parent)scene=scene.parent
 if(!scene.isScene||!cam.isPerspectiveCamera)throw Error('Unknown showroom')
 const room=hanok(T),table=new T.Group(),tray=new T.Group()
 makeCounter(T,table,tray,floorY)
 table.name='Walnut counter'
 tray.name='Turntable'
 // The ledger of models is tied to the lifetime of this embedded showroom.
 const world=new T.Group()
 world.name='MXCM culinary stage 65'
 world.add(room,table,tray)
 const floor=room.getObjectByName('Pavilion • stone').geometry
 const original=floor.attributes.color.array.slice()
 let lastX,lastRadius,lastZ
 // Attenuate the actual floor vertices below the pedestal. No screen-space decal.
 function contact(x,z,radius){
  if(Math.abs(lastX-x)<.01&&Math.abs(lastRadius-radius)<.012&&Math.abs(lastZ-z)<.022)return
  lastX=x;lastZ=z;lastRadius=radius
  const {position,color}=floor.attributes
  const spread=1/Math.max(.072,radius*radius*.55)
  for(let i=0;i<position.count;i++){
   const d=((position.getX(i)-x)**2+(position.getZ(i)-z)**2)*spread
   const value=d<5?1-.94*Math.exp(-d):1
   color.setXYZ(i,original[3*i]*value,original[3*i+1]*value,original[3*i+2]*value)
  }
  color.needsUpdate=true
 }
 return {T,scene,cam,world,room,table,tray,contact,cache:new Map(),target:new T.Vector3()}
}

export function culinarySet(stage,plate){
 const frame=document.getElementById('frame'),actor=document.getElementById('performer')
 let s,live=false,guest,asset,product,oldBefore,down,stamp=0,request=0
 let yaw=0,pitch=0,angle=0,destination=0,choice=null,manualPitch=0,viewKey=''
 const zoom=document.getElementById('dishView')
 function detail(on){
  if(on===stage.hasAttribute('data-detail'))return
  stage.toggleAttribute('data-detail',on)
  zoom.setAttribute('aria-pressed',String(on))
  zoom.textContent=on?'배우 보기':'음식 확대'
 }
 zoom.onclick=()=>{choice=!stage.hasAttribute('data-detail');detail(choice)}
 function draw(renderer,scene,cam,target){
  oldBefore.call(this,renderer,scene,cam,target)
  if(!s||cam!==s.cam)return
  const shot=stage.dataset.shot,aspect=cam.aspect
  const pose=modelPose(plate.querySelector('canvas'))
  const t=guest.__lipT
  const close=asset&&pose&&(choice??(!reduced.matches&&shot==='product'&&t>2.20))
  const face=(frame.dataset.view==='face'||choice===false&&shot==='host')&&!close
  detail(!!close)
  const anchor=station(aspect)
  const tight=Math.max(1,1/aspect*.88)
  const height=(close?(aspect>1.4?.76:.972):face?1.58:shot==='close'?2.48:1.85)*tight
  const dist=height/(2*Math.tan(cam.fov*Math.PI/360))
  const cy=close?(aspect>1.4?.43:.392):face?.391:shot==='close'?.454:.425
  const cx=close?(aspect<1.3?.415:.422):face?.749:shot==='close'?.695:.727
  const y=close?anchor.top+.121:face?-.324:shot==='close'?floorY+.935:-.535
  const drift=reduced.matches?0:Math.sin(performance.now()*.00047)*.014
  yaw=reduced.matches||down?destination:yaw+(destination-yaw)*.21
  const a=yaw+drift
  const b=close?clamp(.832+manualPitch+pitch,.42,1.34):clamp((face?.107:shot==='close'?.12:.246)+pitch+manualPitch*.20,.035,.44)
  const xz=dist*Math.cos(b)
  s.target.set(close?anchor.x:0,y,close?anchor.z:0)
  cam.position.set(s.target.x+xz*Math.sin(a),y+dist*Math.sin(b),s.target.z+xz*Math.cos(a))
  cam.lookAt(s.target)
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
  cam.projectionMatrix.elements[8]=1-2*cx
  cam.projectionMatrix.elements[9]=2*cy-1
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  if(asset&&pose){
   setDish(asset,s.table,s.tray,anchor,floorY,pose.a)
   s.contact(anchor.x,anchor.z,.425)
   s.tray.updateMatrixWorld(true);s.table.updateMatrixWorld(true)
   // Carry the existing pointer target with the projected dish as the view changes.
   const mid=s.target.set(anchor.x,anchor.top+.13,anchor.z)
   const distance=mid.distanceTo(cam.position)
   const v=mid.project(cam)
   const px=Math.round((1+v.x)*50),py=Math.round((1-v.y)*50)
   const size=Math.round(100*.56*dist/(height*distance))
   const key=px+','+py+','+size
   if(viewKey!==key){
    viewKey=key
    stage.style.setProperty('--px',px+'%')
    stage.style.setProperty('--py',py+'%')
    stage.style.setProperty('--span',size+'%')
   }
  }
  stamp++
  if(stamp===1)stage.dataset.room='hanok3d'
 }
 function sync(){
  if(!live||!guest||!stage.moveBefore||!guest.__dbg?.THREE||actor.classList.contains('beside')||
     actor.closest('dialog')||document.body.classList.contains('host-off'))return detach()
  if(s)return
  try{
   if(!rooms.has(guest))rooms.set(guest,build(guest))
   s=rooms.get(guest);stamp=0;viewKey=''
   s.table.visible=s.tray.visible=false
   stage.moveBefore(frame,document.getElementById('night'))
   stage.dataset.mount='3d'
   oldBefore=s.scene.onBeforeRender
   s.scene.onBeforeRender=draw
   s.scene.add(s.world)
   loadDish()
  }catch(err){console.warn('3D studio',err);detach()}
 }
 function loadDish(){
  if(!s||!product)return
  const world=s,which=product,id=++request
  if(!s.cache.has(which))s.cache.set(which,getMesh(which).then(data=>meal(world.T,data)).catch(err=>{
   world.cache.delete(which);throw err
  }))
  s.cache.get(which).then(model=>{
   if(s!==world||id!==request)return
   if(asset)s.tray.remove(asset)
   asset=model;asset.name='Meal • '+which
   s.tray.add(asset)
   s.table.visible=s.tray.visible=true
   plate.dataset.shared=which
  }).catch(err=>console.warn('3D dish',err))
 }
 function detach(){
  request++
  if(s){
   if(s.scene.onBeforeRender===draw)s.scene.onBeforeRender=oldBefore
   s.scene.remove(s.world)
   if(asset)s.tray.remove(asset)
   s.cam.updateProjectionMatrix()
   s=null;asset=null
  }
  if(frame.parentNode===stage)actor.moveBefore(frame,document.getElementById('actorHit'))
  delete stage.dataset.room;delete stage.dataset.mount;delete plate.dataset.shared
  down=null;detail(false)
 }
 stage.addEventListener('pointerdown',e=>{
  if(!s||e.button!==0||e.target.closest('a,button,select,#airSale'))return
  down=[e.clientX,e.clientY,yaw,pitch]
  stage.setPointerCapture(e.pointerId)
 })
 stage.addEventListener('pointermove',e=>{
  if(!s||!down)return
  destination=clamp(down[2]-(e.clientX-down[0])*.0035,-.36,.36)
  pitch=clamp(down[3]+(e.clientY-down[1])*.0015,-.105,.155)
 })
 stage.addEventListener('lostpointercapture',()=>{down=null})
 let dragDish
 plate.addEventListener('pointerdown',e=>{if(s){dragDish=[e.clientY,manualPitch];choice=stage.hasAttribute('data-detail')}})
 plate.addEventListener('pointermove',e=>{if(dragDish)manualPitch=clamp(dragDish[1]+(e.clientY-dragDish[0])*.004,-.38,.49)})
 plate.addEventListener('lostpointercapture',()=>{dragDish=null})
 const switchView=document.getElementById('roomAngle')
 const home=()=>{angle=manualPitch=pitch=destination=0;switchView.textContent='3D 시점'}
 switchView.onclick=()=>{
  angle=(angle+1)%3
  destination=[0,.25,-.23][angle]
  pitch=[0,.045,.016][angle]
  switchView.textContent=['3D 시점','반대편','정면'][angle]
 }
 stage.addEventListener('dblclick',e=>{if(!e.target.closest('a,button,select,#airSale'))home()})
 new MutationObserver(()=>{if(live)sync()}).observe(actor,{attributes:true,attributeFilter:['class']})
 new MutationObserver(()=>{if(live)sync()}).observe(document.body,{attributes:true,attributeFilter:['class']})
 return {
  host(w){if(w!==guest){detach();guest=w}sync()},
  enter(id){product=id;live=true;sync()},
  leave(){
   live=false;detach();home();yaw=0;dragDish=null
   // Switching dishes re-enters the studio in this same action.
   queueMicrotask(()=>{if(!live)choice=null})
  }
 }
}
