// Moving pieces share one camera and shadow map. World coordinates are in metres.
import {village} from '../ui/village.js?v=street60'
const tau=Math.PI*2, {cos,sin}=Math
const blue='11504a',gold='f1ba59',wine='a3211f',vermilion='ed4923',dark='072f31',paper='fff4d2'
const rgb=new Map()
function colour(code){
 if(!rgb.has(code))rgb.set(code,code.match(/../g).map(x=>parseInt(x,16)/255))
 return rgb.get(code)
}
function normal(a,b,c){
 const [u,v,w]=b.map((x,i)=>x-a[i]),[x,y,z]=c.map((x,i)=>x-a[i])
 const n=[v*z-w*y,w*x-u*z,u*y-v*x],len=Math.hypot(...n)||1
 return n.map(x=>x/len)
}
export async function stage(){
 const world=village(),arr=[]
 let part=0
 function tri(a,b,c,color,material=0,d){
  const n=normal(a,b,c),col=colour(color)
  for(const p of d?[a,b,c,a,c,d]:[a,b,c])arr.push(...p,...n,...col,part,material)
 }
 function block(x,y,z,w,h,l,color,m=0){
  const points=[]
  for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1])points.push([x+a*w/2,y+b*h/2,z+c*l/2])
  for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])tri(points[a],points[b],points[c],color,m,points[d])
 }
 function surface(fn,cols,rows,color,material=0){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=i/cols,b=(i+1)/cols,c=j/rows,d=(j+1)/rows
   tri(fn(a,c),fn(b,c),fn(b,d),color,material,fn(a,d))
  }
 }
 function ball(x,y,z,w,h,d,col,m=0){
  surface((u,v)=>[x+w*cos(u*tau)*sin(v*Math.PI),y-h*cos(Math.PI*v),z+d*sin(tau*u)*sin(Math.PI*v)],16,8,col,m)
 }
 function band(y,h,inset,color,m=0){
  for(const s of [-1,1]){
   block(0,y,s*(4.55+inset),12.97+inset*2,h,.07,color,m)
   block(s*(6.45+inset),y,0,.07,h,9.14+inset*2,color,m)
  }
 }
 // Four lacquered panels. The gold edging bends about the same hinges as its panel.
 part=10
 block(0,-.68,0,12.94,.22,9.16,dark)
 band(-.64,.075,.01,gold,5)
 for(const s of [-1,1]){
  part=s===1?11:12
  block(0,1.55,s*4.5,12.92,4.24,.14,blue,4)
  for(const y of [-.36,-.2,3.22])block(0,y,s*4.58,12.93,y===-.36?.068:.03,.03,gold,5)
  for(const x of [-6.17,6.17])block(x,1.55,s*4.59,.044,3.55,.02,gold,5)
  block(-3.72,1.6,s*4.6,1.30,4.46,.06,wine,6)
  for(const x of [-4.29,-3.15])block(x,1.6,s*4.64,.035,4.42,.03,gold,5)
  part=s===1?13:14
  block(s*6.39,1.55,0,.14,4.24,8.88,blue,4)
  for(const y of [-.36,-.2,3.22])block(s*6.47,y,0,.035,.044,8.95,gold,5)
  block(s*6.48,1.55,-.37,.055,4.28,1.22,wine,6)
  for(const z of [-.89,.15])block(s*6.52,1.55,z,.02,4.27,.034,gold,5)
 }
 part=11
 for(const s of [-1,1]){
  for(let k=0;k<3;k++){
   const x=1.35+s*(2.05+.37*k)
   const r=k===0?.115:.065
   tri([x-r,1.51,4.65],[x,1.51+r*1.7,4.65],[x+r,1.51,4.65],gold,5,[x,1.51-r*1.7,4.65])
  }
  block(1.35+s*3.61,1.51,4.6,1.13,.035,.04,gold,5)
 }
 // The same actual 16-piece cast seal as on the company page, now mounted in the scene.
 const file=await fetch('../assets/mxcm/mxcm-seal.glb').then(r=>{if(!r.ok)throw Error('seal');return r.arrayBuffer()})
 const len=new DataView(file).getUint32(12,true)
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,len)))
 function access(i){
  const a=gltf.accessors[i],b=gltf.bufferViews[a.bufferView],offset=28+len+(a.byteOffset||0)+(b.byteOffset||0)
  return a.componentType===5123?new Uint16Array(file,offset,a.count):new Float32Array(file,offset,3*a.count)
 }
 const seal=[]
 for(const mesh of gltf.meshes)for(const prim of mesh.primitives){
  const pos=access(prim.attributes.POSITION),ns=access(prim.attributes.NORMAL)
  const col=colour(['ffb237','ffdf85','de7a1c','fff3af'][prim.material])
  for(const i of access(prim.indices)){
   const j=i*3
   seal.push(1.35+pos[j]*.97,1.50+pos[j+1]*.97,4.71+pos[j+2]*.97,ns[j],ns[j+1],ns[j+2],...col,11,5)
  }
 }
 part=15
 block(0,3.97,0,13.22,1.12,9.46,'0d423e',4)
 block(0,4.53,0,12.99,.08,9.26,'1a6053',4)
 band(3.46,.13,.165,gold,5);band(4.42,.04,.165,gold,5)
 for(const s of [-1,1]){
  block(0,4.595,s*4.35,12.41,.025,.052,gold,5)
  block(s*6.19,4.595,0,.052,.025,8.72,gold,5)
  block(-3.72,3.97,s*4.765,1.32,1.15,.06,vermilion,6)
  block(s*6.654,3.97,-.37,.07,1.175,1.24,vermilion,6)
  for(const a of [-1,1]){
   block(-3.72+.57*a,3.97,s*4.81,.033,1.17,.03,gold,5)
   block(s*6.70,3.97,-.37+.52*a,.015,1.15,.036,gold,5)
  }
 }
 block(0,4.65,-.37,13.34,.10,1.24,vermilion,6)
 block(-3.72,4.72,0,1.32,.12,9.57,'f04828',6)
 for(const a of [-1,1]){
  block(0,4.715,-.37+.52*a,13.34,.03,.038,gold,5)
  block(-3.72+.57*a,4.79,0,.033,.02,9.54,gold,5)
 }
 // Woven loops and two bias-cut tails, stitched with a narrow gilt selvedge.
 function silk(fn){
  surface(fn,48,6,'ee4126',6)
  for(const edge of [.045,.94])surface((u,v)=>{const [x,y,z]=fn(u,edge+v*.016);return [x,y+.014,z+.007]},48,1,gold,5)
 }
 for(const s of [-1,1]){
  silk((u,v)=>{
   const k=u*tau,a=v-.5
   return [-3.72+s*(.20+1.37*(1-cos(k))+.14*a*sin(k)),5.13+.63*(1-cos(k))+.74*sin(k)+.28*sin(k*2)*a,-.37+.54*s*sin(k)+a*(.7+.63*(1-cos(k)))]
  })
  silk((u,v)=>[-3.72+s*(.18+2.0*u+.6*sin(u*3)+(v-.5)*.98),5.01+.33*sin(6*u)**2+.14*v,-.2+3.46*u-.38*Math.abs(v-.5)*u**8])
 }
 ball(-3.72,5.31,-.37,.62,.62,.68,'ed4622',6)
 ball(-3.72,5.36,-.37,.28,.69,.735,gold,5)
 // A pair of nested bamboo steamers on the street table.
 const parcelCount=arr.length/11
 part=20
 block(0,.42,2.98,3.68,.13,1.94,'a74624')
 for(const x of [-1.55,1.55])for(const z of [2.24,3.7])block(x,.21,z,.12,.4,.12,'592d1c')
 for(const s of [-1,1]){
  part=20
  const cx=.88*s
  for(const [r,y,h,col] of [[.79,.49,.38,'c77e34'],[.795,.535,.05,'f7c274'],[.793,.818,.056,'fbd596'],[.74,.49,.38,'b46a26']]){
   surface((u,v)=>[cx+r*cos(u*tau),y+v*h,2.98+r*sin(u*tau)],48,1,col)
  }
  surface((u,v)=>[cx+(.74+v*.052)*cos(u*tau),.87,2.98+(.74+v*.052)*sin(u*tau)],48,1,'ffe3aa')
  for(let i=0;i<48;i++){
   const rim=a=>[cx+.75*cos(a*tau/48),.72,2.98+.75*sin(a*tau/48)]
   tri([cx,.72,2.98],rim(i),rim(i+1),'bc8748')
  }
  for(let i=-6;i<=6;i++){
   const w=Math.sqrt(.735**2-(i*.105)**2)*2
   block(cx,.73,2.98+i*.105,w,.02,.084,'eec27e')
  }
  for(let i=0;i<6;i++){
   part=s===-1?21:22
   const a=i*tau/6,x=cx+.477*cos(a),z=2.98+.477*sin(a)
   surface((u,v)=>{
    const b=u*tau+v*.33,r=.216*sin(Math.PI*v**.74)*(1+.136*Math.cos(9*b-v*3)*v)
    return [x+cos(b)*r,.72+.334*v+.033*Math.cos(b*9)*v*(1-v),z+sin(b)*r]
   },27,9,'fff0c5',7)
   ball(x,1.039,z,.049,.04,.054,'f5cb89')
  }
 }
 const servingCount=arr.length/11-parcelCount
 part=23
 // Pop-up shop with a striped canopy, folding trestles and two wrapped orders.
 for(const s of [-1,1])block(2.95+1.28*s,1.12,2.47,.09,2.20,.09,'834932')
 block(2.95,.46,2.65,2.89,.84,1,'106257')
 block(2.95,.876,2.65,2.96,.11,1.10,'d69250')
 for(let k=0;k<12;k++){
  const x=1.47+k*.27,col=k%2?'fff0cb':'ce3b26'
  block(x,2.25,2.57,.27,.10,1.52,col)
  block(x,2.095,3.29,.27,.30,.09,col)
 }
 for(let k=0;k<4;k++){
  const x=1.99+.64*k
  block(x,1.11,2.77,.5,.34,.57,'f4d398')
  block(x,1.11,2.77,.084,.35,.58,'d64127')
 }
 const geo=new Float32Array(world.length+arr.length+seal.length)
 geo.set(world);geo.set(arr,world.length);geo.set(seal,world.length+arr.length)
 return {geo,parcelCount,servingCount,marketCount:world.length/11,boxCount:arr.length/11,sealCount:seal.length/11}
}
