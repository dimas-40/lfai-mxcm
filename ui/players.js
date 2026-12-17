// Local 3D cast. Nodes, primitives and transforms come from the MIT Three.js core.
// Metres, +Y up, +Z towards the audience. Never load scripts from cast files.
import {Object3D,Matrix3,Vector3,BoxGeometry,SphereGeometry,CylinderGeometry,TorusGeometry} from './three.js'

const ball=new SphereGeometry(1,12,8), small=new SphereGeometry(1,8,6)
const cube=new BoxGeometry(2,2,2),tube=new CylinderGeometry(1,1,2,10)
const ring=new TorusGeometry(.78,.18,6,16)
const coal='342233',gold='ffae2c',cream='fff0c9',red='ce3825',jade='097565',skin='ffbf82'
const pi=Math.PI
function node(parent,x=0,y=0,z=0){
 const o=new Object3D()
 o.position.set(x,y,z)
 parent?.add(o)
 return o
}
function shape(parent,geo,color,x,y,z,w,h=w,d=w){
 const o=node(parent,x,y,z)
 o.scale.set(w,h,d)
 o.geometry=geo
 o.tint=color.match(/../g).map(v=>parseInt(v,16)/255)
 return o
}
function bun(parent,x,y,z,scale){
 const group=node(parent,x,y,z)
 group.scale.setScalar(scale)
 shape(group,ball,'ffedbd',0,0,0,.45,.32,.38)
 for(let i=-3;i<=3;i++){
  shape(group,small,i%2?'ffe1a1':'fff0c2',i*.088,.23-.009*i*i,0,.1,.145,.135).rotation.z=-i*.27
 }
 return group
}
function keeper(head){
 shape(head,ball,skin,0,0,0,.415,.408,.397)
 shape(head,ball,coal,0,.1,-.065,.438,.416,.417)
 for(const s of [-1,1]){
  shape(head,small,skin,.405*s,-.01,0,.089,.117,.096)
  shape(head,small,coal,.345*s,.17,.154,.087,.175,.09)
  shape(head,small,coal,.146*s,.106,.37,.09,.021,.023).rotation.z=s*-.16
 }
 shape(head,small,skin,0,-.06,.393,.058,.051,.055)
 shape(head,ball,jade,0,.332,-.03,.463,.274,.44)
 shape(head,tube,'0c504c',0,.247,0,.475,.05,.464)
 shape(head,ball,jade,0,.232,.296,.454,.045,.325)
 shape(head,small,gold,0,.422,.393,.091,.091,.035)
 shape(head,small,red,0,.62,-.045,.062,.04,.055)
}
function dumpling(head){
 bun(head,0,0,0,1.24)
 for(const s of [-1,1]){
  shape(head,small,s>0?'55aa39':jade,.065*s,.54,0,.079,.153,.052).rotation.z=s*-.8
  shape(head,small,'89431f',.15*s,.09,.43,.068,.015,.018).rotation.z=-s*.18
 }
}
export const cast={keeper,dumpling}
function build(makeHead){
 const root=node(), torso=node(root,0,.82),head=node(torso,0,.67)
 const chef=makeHead===keeper
 const coat=chef?jade:red,hand=chef?skin:cream
 shape(torso,ball,coat,0,-.035,0,.334,.399,.24)
 shape(torso,cube,cream,0,-.122,.194,.211,.201,.046)
 shape(torso,small,chef?red:jade,0,-.115,.246,.088,.087,.015)
 shape(torso,small,'ffda79',0,-.11,.263,.041,.043,.015)
 shape(torso,tube,chef?red:jade,0,.24,0,.25,.073,.243)
 shape(torso,small,gold,.11,.195,.211,.095,.053,.073)
 makeHead(head)
 const eyes=[],legs=[],arms=[]
 for(const s of [-1,1]){
  const front=chef?.368:.438
  eyes.push(shape(head,small,coal,s*.15,-.014,front,.04,.065,.026))
  shape(head,small,'fffdfa',s*.15+.01,.008,front+.022,.011)
  shape(head,small,'ef805e',s*.253,-.095,front-.06,.069,.039,.031)
  const foot=node(root,s*.15,.09)
  shape(foot,ball,'3b2933',0,0,.035,.119,.085,.178)
  shape(foot,small,'e99945',0,.016,.14,.098,.047,.069)
  legs.push({foot,leg:shape(root,tube,'244757',0,0,0,.098,.22,.098)})
  const palm=node(root)
  shape(palm,small,hand,0,0,0,.105,.112,.1)
  shape(palm,small,hand,-s*.073,.046,.052,.046,.06,.048)
  arms.push({palm,upper:shape(root,tube,coat,0,0,0,.104,.15,.104),
    lower:shape(root,tube,hand,0,0,0,.074,.15,.074)})
 }
 const mouth=shape(head,ball,'531d23',0,-.16,chef?.369:.42,.093,.045,.032)
 const bite=bun(arms[0].palm,.024,.118,.005,.287)
 const bag=node(arms[1].palm,0,-.4,.03)
 shape(bag,cube,'dc8c37',0,-.033,0,.245,.24,.15)
 shape(bag,cube,'ffcc64',0,.192,0,.26,.049,.16)
 shape(bag,ring,'763b20',0,.25,.106,.18,.22,.12)
 shape(bag,small,red,0,-.05,.161,.103,.112,.01)
 for(let j=-1;j<2;j++)shape(bag,small,j?'61ac4d':jade,j*.095,.28,-.04,.074,.158,.073).rotation.z=-j*.4
 const mic=node(arms[0].palm,.01,.049,0)
 shape(mic,tube,coal,0,0,0,.043,.19,.044)
 shape(mic,ball,'617681',0,.186,0,.106)
 shape(mic,tube,gold,0,.094,0,.066,.02,.066)
 const sparks=[]
 for(const s of [-1,1]){
  const star=node(root)
  shape(star,small,'ffcc39',0,0,0,.04,.153,.045)
  shape(star,small,'ffff8a',0,0,0,.11,.04,.05)
  sparks.push(star)
 }
 const up=new Vector3(0,1,0),dir=new Vector3()
 function joint(o,a,b){
  dir.subVectors(a,b)
  o.scale.y=dir.length()/2+.025
  o.position.copy(a).lerp(b,.5)
  o.quaternion.setFromUnitVectors(up,dir.normalize())
 }
 const shoulder=new Vector3(),elbow=new Vector3(),hip=new Vector3()
 function pose({time,x,z,turn,walk,stride,sing,taste,shop,jaw,beat,holding}){
  const bounce=sing*(.5-.5*Math.cos(beat))
  const rise=.055*walk*Math.abs(Math.sin(stride))+.056*bounce
  root.position.set(x,.044,z)
  root.rotation.y=turn
  torso.position.y=.82+rise
  torso.rotation.z=sing*Math.sin(beat*.5)*.12
  head.rotation.x=.11*taste-.055*Math.cos(time*4)
  head.rotation.y=.14*sing*Math.sin(beat*.5)
  mouth.scale.y=.018+.077*Math.max(jaw,taste)
  mouth.scale.x=.075+.018*jaw
  bite.visible=holding
  bite.scale.setScalar(.287*(1-.55*taste))
  bag.visible=shop>.03
  mic.visible=sing>.01
  for(let i=0;i<2;i++){
   const s=i*2-1, swing=s*walk*Math.sin(stride)
   const {leg,foot}=legs[i],{palm,lower,upper}=arms[i]
   foot.position.set(s*.156,.091+.1*Math.max(0,s*walk*Math.cos(stride)),swing*.198)
   hip.set(s*.145,.53+rise,0)
   joint(leg,hip,foot.position)
   shoulder.set(s*.25,.981+rise,0)
   const lift=i?shop:Math.max(taste,sing)
   palm.position.set(s*(.381+.22*lift),.595+rise+.093*Math.abs(swing),.13-swing*.25+.12*lift)
   if(i===0){
    palm.position.x+=lift*(sing?.434:.54)
    palm.position.y+=lift*(sing?.476:.611)
    palm.position.z+=lift*.31
   }else{
    palm.position.y+=.36*shop+sing*(.65+.25*Math.sin(beat))
    palm.position.x+=sing*.22
    palm.position.z+=.15*shop
   }
   elbow.copy(shoulder).lerp(palm.position,.54)
   elbow.x+=s*(.066+.145*lift)
   elbow.y-=.07+.106*lift
   elbow.z+=.045
   joint(upper,shoulder,elbow)
   joint(lower,elbow,palm.position)
   eyes[i].scale.y=(time%3.12<.1||taste>.83)?.011:.063
   const spark=sparks[i]
   spark.position.set(s*(.68+.05*Math.sin(time*4)),1.68+.18*Math.sin(time*5+s),.07)
   spark.scale.setScalar(Math.max(bounce,shop,taste))
   spark.visible=spark.scale.x>.08
  }
  root.updateMatrixWorld()
 }
 return {root,pose}
}

// Flatten the small articulated actor only. Static street vertices stay on the GPU.
export function players(){
 const actors=Object.fromEntries(Object.entries(cast).map(([id,make])=>[id,build(make)]))
 let max=0
 for(const {root} of Object.values(actors)){
  let count=0
  root.traverse(o=>{if(o.geometry)count+=o.geometry.index.count})
  max=Math.max(max,count)
 }
 const data=new Float32Array(max*11),n=new Matrix3(),p=new Vector3(),v=new Vector3()
 let offset
 function write(o){
  const g=o.geometry
  if(!g)return
  n.getNormalMatrix(o.matrixWorld)
  const {position,normal}=g.attributes,idx=g.index.array
  for(let j=0;j<idx.length;j++){
   const i=idx[j]
   p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld)
   v.fromBufferAttribute(normal,i).applyMatrix3(n).normalize()
   p.toArray(data,offset);v.toArray(data,offset+3)
   data[offset+6]=o.tint[0];data[offset+7]=o.tint[1];data[offset+8]=o.tint[2]
   data[offset+9]=-2
   offset+=11
  }
 }
 return {capacity:data.byteLength,frame(id,state){
  const actor=actors[id]
  actor.pose(state)
  offset=0
  actor.root.traverseVisible(write)
  return data.subarray(0,offset)
 }}
}
