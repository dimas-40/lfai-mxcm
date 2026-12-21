// Original unbranded interchangeable-lens camera for the studio shortcut.
// Run with Node to rebuild the same indexed position/normal/pigment stream.
import {writeFileSync} from 'node:fs'
const vertices=[],indices=[]
const body=0x37373a,rubber=0x242326,metal=0x77767a,brass=0xc89850
function face(a,b,c,d,paint,key){
 const [x,y,z]=b.map((v,i)=>v-a[i]),[i,j,k]=c.map((v,i)=>v-a[i])
 const n=[y*k-z*j,z*i-x*k,x*j-y*i],len=Math.hypot(...n)
 if(len<1e-7)return
 const o=vertices.length
 for(const p of [a,b,c,d])vertices.push([p,n.map(v=>Math.round(v*127/len)),paint,key])
 indices.push(o,o+1,o+2,o,o+2,o+3)
}
function shell(x,y,z,w,h,t,r,col,m=145){
 const ring=[]
 for(const [a,b,l] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let j=0;j<=4;j++){
  const phi=Math.PI/2*(l+j/4)
  ring.push([x+a*(w/2-r)+r*Math.cos(phi),y+b*(h/2-r)+r*Math.sin(phi)])
 }
 for(let i=0;i<ring.length;i++){
  const q=ring[i],v=ring[(i+1)%ring.length]
  face([...q,z-t/2],[...v,z-t/2],[...v,z+t/2],[...q,z+t/2],col,m)
  for(const s of [-1,1]){
   const a=z+s*t/2
   face([x,y,a],[...q,a],[...v,a],[x,y,a],col,m)
  }
 }
}
function lathe(x,y,z,profile,col,m=181,axis='z',steps=48){
 const point=([h,r],i)=>{
  const a=i*Math.PI*2/steps,u=Math.cos(a)*r,v=Math.sin(a)*r
  return axis==='z'?[x+u,y+v,z+h]:[x+u,y+h,z+v]
 }
 for(let j=1;j<profile.length;j++)for(let i=0;i<steps;i++){
  const lo=profile[j-1],hi=profile[j]
  face(point(lo,i),point(lo,i+1),point(hi,i+1),point(hi,i),col,m)
 }
}
shell(0,0,-.285,1.55,.87,.48,.094,body)
shell(-.53,-.014,-.13,.49,.88,.63,.135,rubber)
shell(.17,.405,-.293,.55,.358,.46,.104,body)
shell(.17,.592,-.294,.32,.026,.27,.007,metal,189)
shell(.17,.41,-.549,.392,.248,.083,.052,rubber)
shell(.17,.41,-.599,.307,.18,.035,.04,0x151f2c)
shell(.05,-.03,-.551,1.1,.71,.079,.034,0x15161a)
shell(.05,-.03,-.596,.985,.634,.022,.015,0x203747,251)
for(const x of [-.57,.58]){
 lathe(x,.43,-.28,[[0,.145],[.078,.145],[.089,.131],[.089,0]],rubber,139,'y',32)
 lathe(x,.49,-.28,[[0,.147],[.009,.147]],metal,163,'y',32)
}
lathe(-.527,.39,.048,[[0,.112],[.062,.112],[.079,.084],[.079,0]],metal,181,'y',24)
lathe(-.527,.47,.048,[[0,.075],[.022,.069],[.022,0]],0xac2720,149,'y',24)
for(const x of [-.795,.795])shell(x,.288,-.31,.068,.12,.13,.023,metal,175)
shell(.594,.309,-.034,.178,.074,.05,.015,brass,217)
const lens=(sections,color=body,key=143)=>lathe(.126,-.037,0,sections,color,key)
lens([[-.1,.425],[.009,.434],[.066,.434],[.113,.372]],metal,185)
lens([[.08,.406],[.15,.377],[.205,.415],[.37,.415],[.397,.395],[.52,.395],[.538,.431],[.69,.431],[.7,.38],[.665,.326],[.63,.281],[.575,.21],[.575,0]],rubber)
for(const [z,r] of [[.128,.392],[.403,.404],[.46,.404],[.539,.436],[.668,.437],[.691,.423]])
 lens([[z,r],[z+.012,r]],z===.539?brass:metal,z===.539?217:170)
for(const [z,r,count] of [[.215,.417,9],[.55,.432,6]])for(let i=0;i<count;i++){
 const k=z+i*.017
 lens([[k,r],[k+.006,r+.004],[k+.011,r]],0x404146,140)
}
lens([[.632,.29],[.664,.242],[.684,.165],[.694,.075],[.698,0]],0x1a384d,251)
const out=Buffer.alloc(8+20*vertices.length+4*indices.length)
out.writeUInt32LE(vertices.length);out.writeUInt32LE(indices.length,4)
let offset=8
for(const [p,n,col,m] of vertices){
 for(const v of p){out.writeFloatLE(v,offset);offset+=4}
 for(const v of n)out.writeInt8(v,offset++)
 out[offset++]=127
 out.writeUIntBE(col,offset,3);offset+=3;out[offset++]=m
}
for(const i of indices){out.writeUInt32LE(i,offset);offset+=4}
writeFileSync(new URL('../studio/objects/studio.mesh',import.meta.url),out)
