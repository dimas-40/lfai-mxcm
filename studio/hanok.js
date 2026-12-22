// The suit solver puts the sole contact plane at -1.66 metres.
// Build one indexed surface per finish. No sky card or image planes.
export const floorY=-1.66

export function hanok(T){
 const room=new T.Group()
 room.name='MXCM • Hanok pavilion'
 room.position.y=floorY
 const batch=new Map(),color=new T.Color(),n=new T.Vector3(),v=new T.Vector3()
 const finishes={
  wood:[.56,.04],brass:[.32,.68],stone:[.75,.065],silk:[.81,0],
  ceramic:[.23,.21],light:null,amber:null
 }
 let seed=65
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const cube=new T.BoxGeometry(),axis=new T.Vector3(0,0,1)
 const M=new T.Matrix4(),q=new T.Quaternion(),N=new T.Matrix3()
 const pos=new T.Vector3(),scale=new T.Vector3()
 function add(g,kind,col,x,y,z,w=1,h=1,d=1,roll=0){
  if(!batch.has(kind))batch.set(kind,{p:[],n:[],c:[],i:[]})
  const b=batch.get(kind),off=b.p.length/3,a=g.attributes
  color.setHex(col)
  M.compose(pos.set(x,y,z),q.setFromAxisAngle(axis,roll),scale.set(w,h,d))
  N.getNormalMatrix(M)
  for(let j=0;j<a.position.count;j++){
   v.fromBufferAttribute(a.position,j).applyMatrix4(M)
   n.fromBufferAttribute(a.normal,j).applyNormalMatrix(N)
   b.p.push(v.x,v.y,v.z);b.n.push(n.x,n.y,n.z)
   // Soft contact at the floor and pools of light under the eaves.
   const wood=kind==='wood',wall=kind==='silk',ground=kind==='stone'
   const fall=(.82+.18*Math.min(1,Math.max(0,v.y*3)))
   const pool=Math.exp(-((v.x+1.18)**2)/2.6)
   let gain=1
   if(wood)gain=fall*(.7+.27*rnd()+.18*n.y)
   if(wall)gain=fall*(.57+.94*Math.exp(-((v.x+.22)**2)/2.6-((v.y-1.8)**2)/2.1))
   if(ground)gain=.46+.11*rnd()+.42*pool+.35*Math.exp(-((v.x+.02)**2+(v.z*.8)**2)*.67)
   if(ground){
    gain*=.35+.65*Math.min(1,Math.max(0,(v.z+2.34)*1.45))
    gain*=1-.49*Math.exp(-((v.x*.85)**2+(v.z*.97)**2)*3.2)
   }
   if(kind==='ceramic')gain*=.78+.17*n.y+.16*n.z
   b.c.push(color.r*gain,color.g*gain,color.b*gain)
  }
  for(let j=0;j<g.index.count;j++)b.i.push(off+g.index.getX(j))
 }
 const box=(x,y,z,w,h,d,c,k='wood',roll=0)=>add(cube,k,c,x,y,z,w,h,d,roll)
 const gold=0xc39158,oak=0x724128,ebony=0x311f1b,black=0x161c26
 function turn(x,y,z,profile,c,k='ceramic',segments=32){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments)
  add(g,k,c,x,y,z);g.dispose()
 }
 function ring(x,y,z,r,thick,c,kind='brass'){
  const g=new T.TorusGeometry(r,thick,8,96)
  add(g,kind,c,x,y,z);g.dispose()
 }
 // Dark tiles with rebated joints. The rig's contact projections rest on top.
 box(0,-.09,0,40,.12,25,0x151b26,'stone')
 const tile=new T.BoxGeometry(.816,.072,.816,7,1,7)
 for(let i=-15;i<=12;i++)for(let j=-4;j<=7;j++){
  const grey=[0x414956,0x424c5b,0x414957,0x414852][Math.floor(rnd()*4)]
  if(i>=-7&&i<=2&&j>=-3&&j<=2)add(tile,'stone',grey,i*.82,-.036,j*.82)
  else box(i*.82,-.036,j*.82,.816,.072,.816,grey,'stone')
 }
 tile.dispose()
 // Back wall, inset blue silk, vertical hardwood panelling, layered beams.
 box(-1,2,-2.94,24,4.4,.18,0x14202a,'silk')
 const panel=new T.BoxGeometry(7.1,3.6,.12,32,12,1)
 add(panel,'silk',0x22384b,-.85,1.87,-2.76);panel.dispose()
 for(const x of [-8.6,-6.45,-4.32,-2.35,1.02,3.12,5.4]){
  box(x,1.82,-2.44,.185,3.64,.31,oak)
  box(x-.096,1.75,-2.345,.016,3.26,.027,gold,'brass')
  for(let j=0;j<9;j++)box(x-.084+j*.021,1.8,-2.281,.0016+rnd()*.003,3.39,.003,j%2?0x4b2b1e:0x815137)
  box(x,.11,-2.44,.235,.22,.34,0x383536,'stone')
  for(const [height,width] of [[2.85,.24],[2.94,.38],[3.05,.52]])box(x,height,-2.41,width,.083,.41,oak)
 }
 for(const start of [-8.58,-6.43,-4.27,1.09,3.18]){
  for(let i=0;i<23;i++){
   const x=start+.11+i*.076
   box(x,1.52,-2.58,.044,2.97,.14,i%3===0?0x915a37:oak)
   box(x+.018,1.52,-2.501,.005,2.97,.015,0xae7952)
  }
 }
 for(const y of [.085,2.82,3.17,3.52]){
  box(-1,y,-2.57,22,.15,.39,oak)
  box(-1,y+.074,-2.36,22,.013,.024,gold,'brass')
 }
 box(-1,.17,-2.48,22,.014,.06,0xffbc6b,'amber')
 box(-1,3.94,0,26,.12,18,ebony)
 for(let i=-20;i<=18;i++)box(i*.44,3.64,0,.13,.27,13,oak)
 for(const z of [-1.86,-.54,1.2,3.4])box(0,3.43,z,24,.22,.2,ebony)
 // Solid bronze moon and raised mountain inlay on the back wall.
 ring(-.76,1.57,-2.61,1.12,.019,gold)
 ring(-.76,1.57,-2.62,1.158,.005,0xe6aa66)
 for(let j=0;j<3;j++){
  const points=[]
  for(let i=0;i<27;i++){
   const x=i/26
   points.push(new T.Vector3(-2.23+3.15*x,.38+.065*j+.32*Math.sin(4*x+.45*j)**2+.085*Math.cos(23*x+j),-2.53+.015*j))
  }
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),70,.006,5,false)
  add(g,'brass',gold,0,0,0);g.dispose()
 }
 // Side niches, hand-turned celadon and porcelain.
 for(const [x,z] of [[-3.32,-2.14],[2.07,-2.14],[-5.42,-2.16]]){
  box(x,1.49,z-.17,1.63,2.74,.13,0x1b2835,'silk')
  for(const dx of [-.83,.83])box(x+dx,1.48,z,.068,2.78,.48,ebony)
  for(let j=0;j<4;j++){
   const y=.3+j*.66
   box(x,y,z,1.7,.071,.46,oak)
   box(x,y-.036,z+.14,1.54,.014,.042,0xffcb84,'amber')
   for(let k=0;k<3;k++){
    const xx=x+(k-1)*.48
    const tall=(k+j)%3!==0
    turn(xx,y+.036,z,tall?[[0,0],[.09,0],[.111,.035],[.145,.12],[.15,.19],[.125,.245],[.054,.302],[.054,.37],[.063,.38],[.052,.38],[.04,.33],[0,.31]]:[[0,0],[.09,0],[.09,.04],[.16,.095],[.193,.177],[.182,.177],[.145,.105],[.085,.07],[0,.06]],
     [0x91b2a8,0xe8d8bb,0x573325,0x517e7f][(k+j)%4])
   }
  }
 }
 function lamp(x,y,z,r){
  const shape=[]
  for(let j=0;j<=16;j++){
   const a=Math.PI*(j/16-.5)*.86
   shape.push([Math.cos(a)*r,r*Math.sin(a)*1.17])
  }
  turn(x,y,z,shape,0xffda96,'light')
  for(let j=1;j<16;j++){
   const [radius,h]=shape[j]
   turn(x,y+h,z,[[radius+.002,-.003],[radius+.002,.003]],0xbd8547,'brass',24)
  }
  for(const s of [-1,1])turn(x,y+s*r*1.14,z,[[0,-.02],[.07,-.02],[.07,.02],[0,.02]],0x483022,'brass')
  box(x,(y+3.65)*.5,z,.01,3.65-y,.01,ebony)
 }
 for(const args of [[-1.87,2.32,-1.54,.21],[-2.21,2.61,-1.89,.119],[1.02,2.2,-1.38,.166],[-4.18,2.18,-.78,.22],[-5,2.66,-.94,.16],[3.2,2.3,-.8,.18]])lamp(...args)
 // Deep freestanding slatted side wings to reveal parallax as the camera turns.
 for(const x of [-7.35,4.45]){
  for(let i=0;i<32;i++)box(x,1.56,-2+i*.15,.18,3.12,.054,i%2?oak:ebony)
  for(const y of [.09,2.99])box(x,y,.38,.21,.16,5.2,ebony)
 }
 cube.dispose()
 for(const [kind,b] of batch){
  const g=new T.BufferGeometry()
  for(const [k,a] of [['position',b.p],['normal',b.n],['color',b.c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
  g.setIndex(b.i)
  const f=finishes[kind]
  const material=f?new T.MeshStandardMaterial({vertexColors:true,roughness:f[0],metalness:f[1]}):
   new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const mesh=new T.Mesh(g,material)
  mesh.name='Pavilion • '+kind
  room.add(mesh)
 }
 return room
}
