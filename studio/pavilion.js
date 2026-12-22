import {hanok,floorY} from './hanok.js?v=room65'
import {getMesh,modelPose} from '../ui/objects.js?v=room65'

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const rooms=new WeakMap()

// Import the real indexed food asset using the same vertex layout as the storefront.
// Three's WebGPU backend owns these arrays in the showroom's realm.
function meal(T,{pos,indices}){
 const geometry=new T.BufferGeometry()
 const coords=new Float32Array(pos.buffer,pos.byteOffset,pos.byteLength/4)
 const packed=new Int8Array(pos.buffer,pos.byteOffset,pos.byteLength)
 const p=[],n=[],c=[]
 for(let i=0;i<pos.length;i+=20){
  const a=i>>2
  p.push(coords[a],coords[a+1],coords[a+2])
  for(let j=0;j<3;j++){
   n.push(packed[i+12+j]/127)
   const occlusion=pos[i+15]?Math.max(.53,packed[i+15]/127):1
   c.push(Math.pow(pos[i+16+j]/255,2.04)*occlusion*1.12)
  }
 }
 for(const [key,v] of [['position',p],['color',c],['normal',n]])geometry.setAttribute(key,new T.Float32BufferAttribute(v,3))
 geometry.setIndex(Array.from(indices));geometry.computeBoundingBox()
 return new T.Mesh(geometry,new T.MeshStandardMaterial({
  vertexColors:true,metalness:.035,roughness:.43,side:T.DoubleSide
 }))
}

function build(w){
 const {THREE:T,model,cam}=w.__dbg
 let scene=model
 while(scene.parent)scene=scene.parent
 if(!scene.isScene||!cam.isPerspectiveCamera)throw Error('Unknown showroom')
 const room=hanok(T),table=new T.Group(),tray=new T.Group()
 const oak=new T.MeshStandardMaterial({color:0x492414,roughness:.5})
 const jade=new T.MeshStandardMaterial({color:0x173538,roughness:.32})
 const gold=new T.MeshStandardMaterial({color:0xbd8944,metalness:.72,roughness:.31})
 const solid=(parent,y,r,R,h,material)=>{
  const o=new T.Mesh(new T.CylinderGeometry(r,R,h,56),material)
  o.position.y=y
  parent.add(o)
 }
 solid(table,.475,.52,.65,.95,oak)
 // Fluted timber detailing, cut into the rotating plinth.
 const ribs=new T.InstancedMesh(new T.CylinderGeometry(.013,.016,.82,6),gold,32)
 const temp=new T.Object3D()
 for(let i=0;i<32;i++){
  const angle=Math.PI*i/16
  temp.position.set(.586*Math.cos(angle),.475,.586*Math.sin(angle))
  temp.rotation.set(0,-angle,.135,'YXZ')
  temp.updateMatrix();ribs.setMatrixAt(i,temp.matrix)
 }
 table.add(ribs)
 solid(table,.05,.82,.88,.10,jade)
 solid(table,.104,.816,.816,.016,gold)
 solid(table,.923,.73,.51,.075,jade)
 solid(table,.975,1,1,.05,oak)
 solid(table,.964,1.01,1.01,.012,gold)
 solid(tray,0,.62,.58,.12,jade)
 solid(tray,-.04,.63,.61,.045,gold)
 table.name='Walnut pedestal'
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
 let yaw=0,pitch=0,signature='',layout,angle=0,destination=0
 function measure(){
  const view=stage.getBoundingClientRect(),r=plate.getBoundingClientRect()
  if(!view.width||!view.height||!r.width||!r.height)return
  layout={u:(r.left+r.width/2-view.left)/view.width,v:(r.top+r.height/2-view.top)/view.height,
   span:Math.min(r.width*.91,r.height*1.18)/view.height}
 }
 const resize=new ResizeObserver(()=>{if(live)measure()})
 resize.observe(plate);resize.observe(stage)
 plate.addEventListener('transitionend',()=>{if(live)measure()})
 function draw(renderer,scene,cam,target){
  oldBefore.call(this,renderer,scene,cam,target)
  if(!s||cam!==s.cam||!layout)return
  const face=frame.dataset.view==='face'
  const aspect=cam.aspect
  const shot=stage.dataset.shot
  const key=shot+' '+aspect+' '+face
  if(signature!==key){signature=key;measure()}
  const height=face?Math.max(.66,.47/aspect):Math.max(2.58,1.93/aspect)
  const dist=height/(2*Math.tan(cam.fov*Math.PI/360))
  const cy=face?.386:.447
  const y=face?cam.position.y:floorY+.935
  const bend=face?.034:.095
  const drift=reduced.matches?0:Math.sin(performance.now()*.00047)*.018
  yaw=reduced.matches||down?destination:yaw+(destination-yaw)*.21
  const a=yaw+drift+(reduced.matches?0:shot==='pair'?-.046:shot==='product'?.044:0)
  const b=bend+pitch,xz=dist*Math.cos(b)
  s.target.set(0,y,0)
  cam.position.set(xz*Math.sin(a),y+dist*Math.sin(b),xz*Math.cos(a))
  cam.lookAt(s.target)
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
  // Off-axis frustum leaves the left third for the rotating product.
  cam.projectionMatrix.elements[8]=1-2*.75
  cam.projectionMatrix.elements[9]=2*cy-1
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()

  const pose=modelPose(plate.querySelector('canvas'))
  if(asset&&pose){
   const z=face?.085:.40
   const scale=height*(1-z/dist)
   const presenting=shot==='product'&&aspect<1.38
   const radius=layout.span*scale*(face?.455:presenting?.388:.462)
   const x=(layout.u-.75)*aspect*scale-(presenting?.037:0)*scale
   const center=(face?.063:y)+(cy-layout.v+(presenting?-.047:0))*scale+z*Math.tan(bend)
   const tilt=clamp(pose.b,.28,1.14)
   s.tray.scale.setScalar(radius)
   s.tray.rotation.x=tilt
   asset.rotation.y=-pose.a
   s.tray.position.set(x,center,z)
   // Tangency at the pivot. The cradle follows the pitch of the serving plate.
   const seat=-asset.geometry.boundingBox.min.y+.059
   s.tray.position.y-=seat*radius*Math.cos(tilt)
   s.tray.position.z-=seat*radius*Math.sin(tilt)
   asset.position.y=seat
   s.table.position.set(x,floorY,s.tray.position.z)
   s.table.scale.set(radius*.52,s.tray.position.y-floorY,radius*.52)
   s.contact(x,s.tray.position.z,radius)
   s.tray.updateMatrixWorld(true);s.table.updateMatrixWorld(true)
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
   s=rooms.get(guest);stamp=0;signature=''
   s.table.visible=s.tray.visible=false
   stage.moveBefore(frame,document.getElementById('night'))
   stage.dataset.mount='3d'
   oldBefore=s.scene.onBeforeRender
   s.scene.onBeforeRender=draw
   s.scene.add(s.world)
   measure()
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
  down=null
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
 const switchView=document.getElementById('roomAngle')
 const home=()=>{angle=pitch=destination=0;switchView.textContent='3D 시점'}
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
  leave(){live=false;detach();home();yaw=0}
 }
}
