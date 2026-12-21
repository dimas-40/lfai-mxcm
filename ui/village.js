import {letters} from './lettering.js'

// Metres. One interleaved stream for the hero, store tour, picking and parcel game.
// Stage ids 0–3 are shops, 4 is the translating truck, -1 is static scenery.
export function village(){
 let stage=-1,used=0,buffer=new Float32Array(11*3*36000),seed=873
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const tau=Math.PI*2,palette=new Map()
 const iron='25292b',timber='895237',oak='ae754a',soot='35231d',silver='aeb5b5',gold='dba258',ivory='fff0cf'
 function face(a,b,c,color,tag,d){
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2]
  const x=v*k-w*j,y=w*i-u*k,z=u*j-v*i,L=Math.hypot(x,y,z)
  if(L<1e-10)return
  if(!palette.has(color))palette.set(color,color.match(/../g).map(q=>parseInt(q,16)/255))
  const rgb=palette.get(color)
  if(used+66>buffer.length){
   const next=new Float32Array(buffer.length*2);next.set(buffer);buffer=next
  }
  for(const p of d?[a,b,c,a,c,d]:[a,b,c]){
   buffer[used++]=p[0];buffer[used++]=p[1];buffer[used++]=p[2]
   buffer[used++]=x/L;buffer[used++]=y/L;buffer[used++]=z/L
   buffer[used++]=rgb[0];buffer[used++]=rgb[1];buffer[used++]=rgb[2]
   buffer[used++]=stage;buffer[used++]=tag
  }
 }
 function box(x,y,z,w,h,d,col,tag=9,rad=0){
  const a=Math.cos(rad),b=Math.sin(rad)
  const p=(i,j,k)=>[x+w*i/2,y+(h*j*a-d*k*b)/2,z+(d*k*a+h*j*b)/2]
  const v=[p(-1,-1,-1),p(1,-1,-1),p(1,1,-1),p(-1,1,-1),p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)]
  for(const [i,j,k,l] of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[7,6,2,3],[0,1,5,4]])face(v[i],v[j],v[k],col,tag,v[l])
 }
 // Loft rings in the XY (axle) or XZ (vertical) plane. Independent tyre/rim profiles.
 function lathe(x,y,z,profile,color,tag,n=12,axis='y'){
  let last
  for(const [j,r] of profile){
   const ring=[]
   for(let i=0;i<n;i++){
    const a=tau*i/n,s=r*Math.sin(a),c=r*Math.cos(a)
    ring.push(axis==='y'?[x+c,y+j,z+s]:[x+c,y+s,z+j])
   }
   if(last)for(let i=0;i<n;i++){
    const k=(i+1)%n
    if(!r)face(last[i],last[k],ring[i],color,tag)
    else face(last[i],ring[i],ring[k],color,tag,last[k])
   }
   last=ring
  }
 }
 function tube(x,y,z,r,h,color,tag=10,n=10,axis='y'){
  lathe(x,y,z,[[-h/2,0],[-h/2,r],[h/2,r],[h/2,0]],color,tag,n,axis)
 }
 function lettering(text,x,y,z,size,col,tag=13,side=1){
  const glyphs=[...text].map(ch=>letters[ch]),s=size/1000
  let dx=-glyphs.reduce((sum,g)=>sum+g[0]+62,0)/2+31
  for(const [width,pts,indices] of glyphs){
   const point=i=>[x+side*(pts[2*i]+dx)*s,y+(pts[2*i+1]-349)*s,z]
   for(let i=0;i<indices.length;i+=3)face(point(indices[i]),point(indices[i+1]),point(indices[i+2]),col,tag)
   dx+=width+62
  }
 }
 function strand(a,b,color,tag=10,r=.007){
  const horizontal=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1])
  const lift=(p,o)=>[p[0]+(horizontal?0:o),p[1]+(horizontal?o:0),p[2]]
  face(lift(a,r),lift(b,r),lift(b,-r),color,tag,lift(a,-r))
  const back=(p,o)=>[p[0],p[1],p[2]+o]
  face(back(a,r),back(b,r),back(b,-r),color,tag,back(a,-r))
 }
 function lantern(x,y,z,col='ffb55c'){
  lathe(x,y,z,[[-.19,.065],[-.142,.126],[-.075,.145],[.075,.145],[.142,.126],[.19,.065]],col,17)
  for(const s of [-1,1])tube(x,y+s*.19,z,.074,.044,iron)
  tube(x,y+.265,z,.011,.139,iron)
 }
 // Dark aggregate and granite curbs. Reflections share the translation of the cargo body.
 box(0,-.33,0,12.58,.66,8.75,'404447',15)
 box(0,-.012,2.72,12.6,.086,2.94,'485159',8)
 for(let i=0;i<21;i++){
  const x=i*.6-6
  for(const z of [1.16,4.25])box(x,.103,z,.594,.202,.22,'949089',15)
  for(let j=0;j<4;j++)box(x,.1,.77-.55*j,.594,.19,.544,['797673','807d79','716f6c'][Math.floor(rand()*3)],15)
  if(i%4===1){
   box(x,.035,1.405,.48,.006,.19,iron,10)
   for(let j=0;j<14;j++)box(x-.21+j*.032,.04,1.405,.012,.008,.178,'626366',10)
  }
 }
 for(const z of [1.64,3.95])box(0,.034,z,12.58,.004,.042,'d9ab58',8)
 for(let i=0;i<7;i++)box(-5.34,.035,1.77+i*.333,1.13,.004,.17,'cec9b9',8)
 function eaves(x,y,z,w){
  // Curved tile courses, upturned ends, rafters and a copper edge.
  box(x,y-.06,z-.68,w,.17,1.48,soot)
  const count=Math.round(w/.137)
  for(let i=0;i<count;i++){
   const t=(i+.5)/count-.5,xx=x+w*t,h=y+.13*Math.pow(2*t,6)
   const c=['34434d','354049','454b50','37454e'][i%4]
   box(xx,h+.16,z-.35,w/count+.001,.073,1.02,c,15,.38)
   box(xx,h+.51,z-1.17,w/count+.001,.079,.86,c,15,.439)
   box(xx,h+.49,z-1.93,w/count+.001,.08,.93,c,15,-.42)
   box(xx,h+.128,z-2.69,w/count+.001,.08,.93,c,15,-.37)
   for(const s of [-1,1]){
    box(xx+.059,h+.24,z+(s<0?-2.61:-.38),.046,.06,1.12,'5f6970',15,.38*s)
    box(xx+.059,h+.58,z+(s<0?-1.89:-1.14),.046,.065,.78,'53616a',15,.427*s)
   }
   tube(xx+.052,h+.04,z+.128,.042,.056,'4b565c',15,8,'z')
   if(i%2===0)box(xx,h-.155,z-.28,.079,.085,.62,oak,9,.19)
  }
  box(x,y+.746,z-1.52,w+.09,.156,.188,'4b5356',15)
  box(x,y-.043,z+.032,w,.04,.05,'af8762',10)
 }
 function stall(id,x,z,w,name,menu,color,levels){
  stage=id
  box(x,1.58,z-1.31,w,2.79,2.39,'553827')
  box(x,1.27,z-.042,w-.21,2.06,.17,'b7814c',14)
  box(x,.456,z+.039,w-.21,.45,.12,soot)
  for(let i=0;i<=12;i++){
   const tx=x+(w-.23)*(i/12-.5)
   box(tx,1.53,z+.07,i%3?.021:.057,1.89,.069,i%3?timber:soot)
  }
  for(const h of [.7,1.64,1.87,2.11])box(x,h,z+.087,w-.17,.035,.06,soot)
  for(const s of [-1,1]){
   const p=x+s*(w/2-.096)
   box(p,1.61,z+.112,.179,2.89,.33,timber)
   box(p,.34,z+.119,.22,.296,.378,'635f59',15)
   tube(p-.073,1.63,z+.293,.035,2.87,'665044',10)
   box(p,1.56,z-1.15,.2,2.84,2.35,soot)
  }
  // Cut canvas valance and projecting signboard
  box(x,2.21,z+.401,w-.113,.053,.926,color,16,.39)
  for(let i=0;i<10;i++){
   const tx=x+(i-4.5)*(w-.115)/10
   box(tx,1.944,z+.827,(w-.12)/10-.007,.223+.016*Math.sin(i),.034,color,16)
   box(tx,1.873,z+.847,(w-.12)/10-.01,.016,.004,'e8ca91',16)
  }
  box(x,2.686,z+.142,w-.083,.597,.41,'3b241a')
  box(x,2.68,z+.355,w-.161,.51,.04,color,16)
  for(const y of [2.433,2.924])box(x,y,z+.391,w-.145,.018,.021,gold,10)
  lettering(name,x,2.68,z+.392,Math.min(.379,(w-.29)/name.length),ivory)
  for(const s of [-1,1])lantern(x+s*(w*.5-.27),1.75,z+.653,id%2?'ffd78b':'ff7641')
  // Warm pass counter, shelves, utensils, trays and steamers
  box(x,.572,z+.526,w-.65,.74,.735,'714027')
  for(let i=-4;i<=4;i++)box(x+i*(w-.68)/9,.57,z+.909,(w-.72)/9-.01,.664,.035,timber)
  box(x,.945,z+.52,w-.53,.079,.88,silver,10)
  box(x,.83,z+.95,w-.67,.018,.019,gold,13)
  box(x,.595,z+.94,1.05,.307,.045,soot)
  lettering(menu,x,.596,z+.968,.178,'fff4d6')
  for(let j=0;j<3;j++){
   const a=x+(j-1)*.501
   if(id===0||id===2){
    const layers=1+(j+id)%3
    for(let i=0;i<layers;i++){
     tube(a,1.057+i*.159,z+.52,.211,.157,'d89852',9,16)
     tube(a,1.101+i*.159,z+.52,.215,.017,timber,9,16)
    }
    tube(a,.995+layers*.159,z+.52,.218,.052,'e8ae66',9,16)
    box(a,1.038+layers*.159,z+.52,.09,.041,.054,timber)
   }else{
    box(a,1.036,z+.51,.478,.112,.61,silver,10)
    for(let k=0;k<14;k++){
     const dx=rand()*.34-.17,dz=rand()*.48-.24
     lathe(a+dx,1.113+rand()*.064,z+.51+dz,[[-.063,.02],[0,.068],[.052,.03],[.07,0]],['ba3f1c','e76a22','a32213','e4ab4c'][k%4],11,6)
    }
   }
  }
  if(levels===2){
   box(x,3.78,z-1.21,w,1.63,2.55,'b49979',15)
   box(x,3.79,z+.072,w-.33,1.15,.125,'fed186',14)
   for(let i=-6;i<=6;i++)box(x+i*(w-.33)/12,3.79,z+.156,i%3?.028:.074,1.22,.066,soot)
   for(const y of [3.24,3.46,4.112,4.34])box(x,y,z+.169,w-.26,.056,.083,timber)
   box(x,3.075,z+.264,w+.055,.131,.678,soot)
   for(let i=-8;i<=8;i++)box(x+i*w/17,3.434,z+.54,.043,.524,.052,timber)
   for(const y of [3.211,3.635])box(x,y,z+.55,w,.07,.094,soot)
  }
  eaves(x,levels===2?4.59:3.2,z+.43,w+.06)
 }
 stall(0,-4.532,-.6,3.13,'한결손만두','손만두','74261d',2)
 stall(1,-1.43,-.61,3.04,'골목분식','떡볶이','274c4b',1)
 stall(2,1.59,-1.55,2.91,'온기국밥','시장국밥','46322b',2)
 stall(3,4.531,-.777,2.96,'맥스커머스','전통시장','204843',1)
 stage=-1
 for(let i=0;i<30;i++){
  const p=t=>[t*.414-6.21,3.96-.5*Math.sin(t*Math.PI/30),.604]
  strand(p(i),p(i+1),iron,10,.009)
  if(i%2===1){
   const [x,y,z]=p(i)
   tube(x,y-.082,z,.01,.168,iron)
   tube(x,y-.176,z,.031,.06,'594431')
   lathe(x,y-.251,z,[[-.056,.014],[-.006,.057],[.05,.025]],'ffdda6',17,8)
  }
 }
 for(const x of [-6.16,6.15]){
  tube(x,2.026,.602,.054,3.907,'4a4744')
  tube(x,.533,.602,.109,.814,iron)
 }
 // Cab-over reefer. The swept A-pillars and the tyre shoulders use separate profiles.
 stage=4
 const tx=-.247,z=2.716,paint='19565b',rubber='14171a',glass='1a303d',enamel='e2dfd6'
 const block=(x,y,d,w,h,t,...args)=>box(x+tx,y,z+d,w,h,t,...args)
 function extrusion(points,r,col,tag,both=true){
  for(const s of [-1,1]){
   const p=points.map(([x,y])=>[x+tx,y,z+r*s])
   for(let i=1;i<p.length-1;i++)face(p[0],p[i],p[i+1],col,tag)
   if(s>0&&both)for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length]
    face(a,b,[b[0],b[1],z-r],col,tag,[a[0],a[1],z-r])
   }
  }
 }
 block(-.06,.469,0,3.81,.242,1.07,iron,10)
 block(-.74,.65,0,2.66,.174,1.46,'495054',10)
 block(-.745,1.511,0,2.633,1.61,1.464,enamel,11)
 block(-.745,2.325,0,2.681,.065,1.517,silver,10)
 block(.704,2.123,0,.285,.344,1.09,'d7d6cd',11)
 for(let i=0;i<7;i++)block(.851,2.049+i*.025,0,.019,.015,.865,'33393c',10)
 block(1.244,.823,0,1.269,.564,1.349,paint,11)
 extrusion([[.637,.92],[1.903,.92],[1.895,1.26],[1.661,1.897],[1.572,1.952],[.735,1.952],[.645,1.872]],.688,paint,11)
 extrusion([[1.905,1.307],[1.682,1.87],[1.717,1.859],[1.939,1.307]],.628,glass,12)
 block(1.139,1.964,0,.959,.061,1.319,paint,11)
 block(1.221,1.996,0,.833,.016,1.03,'326167',11)
 block(1.924,1.281,0,.041,.047,1.257,rubber,10)
 block(1.931,.831,0,.083,.423,.893,iron,10)
 for(let i=0;i<5;i++)block(1.977,.679+i*.075,0,.027,.02,.861,silver,10)
 block(1.936,.522,0,.15,.178,1.434,paint,11)
 block(1.994,.651,0,.042,.117,.426,'eba846',10)
 block(1.958,1.115,0,.018,.059,.554,silver,10)
 block(-2.081,1.519,0,.043,1.619,1.49,'d4d4d2',11)
 block(-2.119,.557,0,.15,.105,1.534,iron,10)
 for(const s of [-1,1]){
  block(-2.118,1.51,s*.349,.043,1.668,.024,iron,10)
  block(-2.15,1.518,s*.341,.04,1.561,.034,silver,10)
  for(const y of [1.034,1.978])block(-2.13,y,s*.657,.04,.086,.192,silver,10)
  block(-2.133,.634,s*.527,.028,.099,.284,'d62f18',13)
  block(1.92,.893,s*.565,.112,.274,.244,silver,10)
  block(1.989,.922,s*.565,.03,.15,.21,'fff1c5',17)
  block(1.982,.781,s*.565,.044,.063,.211,'ffab3a',13)
  block(1.801,.92,s*.703,.14,.049,.02,'ffa437',13)
  block(1.772,1.466,s*.777,.047,.054,.236,iron,10)
  block(1.752,1.595,s*.903,.12,.307,.086,rubber,11)
  block(1.689,1.601,s*.903,.012,.245,.071,silver,12)
  for(const x of [-2.044,.542]){
   block(x,1.521,s*.743,.064,1.607,.051,silver,10)
   for(let i=0;i<7;i++)block(x,.821+i*.218,s*.772,.027,.027,.009,'535959',10)
  }
  for(const y of [.735,2.289])block(-.746,y,s*.747,2.643,.064,.047,silver,10)
  block(-.748,.919,s*.737,2.518,.124,.017,paint,11)
  block(-.748,1.024,s*.737,2.518,.033,.017,'cb683d',11)
  for(let i=0;i<7;i++)block(-1.84+i*.363,.734,s*.777,.139,.03,.008,'ffa441',13)
  lettering('MXCM',tx-.735,1.731,z+s*.739,.455,'18393a',11,s)
  lettering('신선배송',tx-.735,1.322,z+s*.739,.217,'944023',11,s)
  block(.033,.488,s*.579,.697,.301,.304,'899291',10)
  block(.084,.327,s*.619,.973,.05,.242,silver,10)
  block(-1.787,.339,s*.592,.047,.378,.34,rubber,15)
  block(1.149,1.013,s*.699,.916,.394,.018,paint,11)
  block(.876,1.099,s*.72,.177,.042,.04,rubber,10)
  for(const x of [.741,1.654])block(x,1.002,s*.712,.013,.471,.009,'123338',11)
  block(1.216,.869,s*.715,.783,.024,.016,'45777a',11)
  for(const x of [-1.291,1.31]){
   const axle=(profile,c,m=10,n=28)=>lathe(x+tx,.399,z+s*.638,profile.map(([l,r])=>[l*s,r]),c,m,n,'z')
   axle([[-.102,0],[-.102,.324],[-.066,.367],[.073,.367],[.118,.324],[.124,.199],[.124,0]],rubber,15)
   axle([[.125,.286],[.133,.279],[.124,.258]],'303236',15)
   axle([[.127,.211],[.14,.185],[.132,.166],[.13,0]],silver)
   axle([[.132,.148],[.141,.135],[.14,0]],'474d51')
   axle([[.144,.098],[.153,.089],[.156,.057],[.156,0]],'c6cace')
   for(let i=0;i<8;i++){
    const a=tau*i/8
    tube(tx+x+.118*Math.cos(a),.399+.118*Math.sin(a),z+s*.784,.018,.018,silver,10,6,'z')
   }
   for(let i=0;i<15;i++){
    const point=(i,r)=>[tx+x+r*Math.cos(i*Math.PI/15),.399+r*Math.sin(i*Math.PI/15),z+s*.769]
    face(point(i,.379),point(i,.421),point(i+1,.421),x<0?iron:paint,11,point(i+1,.379))
   }
  }
 }
 extrusion([[.742,1.242],[1.724,1.242],[1.735,1.371],[1.565,1.872],[.765,1.872]],.703,rubber,15,false)
 extrusion([[.79,1.292],[1.694,1.292],[1.683,1.396],[1.531,1.831],[.79,1.831]],.71,glass,12,false)
 return buffer.subarray(0,used)
}
