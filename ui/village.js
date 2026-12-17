// A small market block, in local metres. Normals are derived per face.
export function village({pedestrian=false}={}){
  const data=[], palette=new Map()
  // stage 0..4, -1 = scenery. Material tags drive light and motion in both renderers.
  let stage=-1, light=0
  const lamps=new Set(['ffd269','ff9b39','ffdd87','fff2ad','ff6536'])
  const c=(hex)=>{
    if(!palette.has(hex))palette.set(hex,hex.match(/../g).map(v=>parseInt(v,16)/255))
    return palette.get(hex)
  }
  const wood='965234',oak='cc8550',walnut='613b30',tile='294d52',ridge='436064',
    brick='cb4430',red='ec573a',cream='fff3cf',white='fffaf0',glass='23484c',
    green='087765',mint='59b493',mustard='f6b441',coal='29373b'
  const tau=Math.PI*2
  function face(a,b,d,col,f){
    const [u,v,w]=b.map((n,i)=>n-a[i]),[i,j,k]=d.map((n,i)=>n-a[i])
    const x=v*k-w*j,y=w*i-u*k,z=u*j-v*i,L=Math.hypot(x,y,z)||1
    const normal=[x/L,y/L,z/L]
    const rgb=c(col)
    for(const p of f?[a,b,d,a,d,f]:[a,b,d])data.push(...p,...normal,...rgb,stage,light||(lamps.has(col)?1:col===glass&&stage!==4||col==='d5994a'?2:0))
  }
  function box(x,y,z,w,h,d,col,rad=0){
    const a=Math.cos(rad),b=Math.sin(rad)
    const p=(i,j,k)=>[x+w*i/2,y+(h*j*a-d*k*b)/2,z+(d*k*a+h*j*b)/2]
    const v=[p(-1,-1,-1),p(1,-1,-1),p(1,1,-1),p(-1,1,-1),p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)]
    for(const [i,j,k,l] of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[7,6,2,3],[0,1,5,4]])face(v[i],v[j],v[k],col,v[l])
  }
  function round(x,y,z,rx,ry,rz,col,s=8,n=5){
    const p=(i,j)=>{
      const a=tau*i/s,b=(j/n-.5)*Math.PI
      return [x+rx*Math.cos(a)*Math.cos(b),y+ry*Math.sin(b),z+rz*Math.sin(a)*Math.cos(b)]
    }
    for(let j=0;j<n;j++)for(let i=0;i<s;i++){if(j===n-1)face(p(i,j),p(i,j+1),p(i+1,j),col);else face(p(i,j),p(i,j+1),p(i+1,j+1),col,p(i+1,j))}
  }
  let seed=421
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  function tree(x,z,h=1,col='5b984b'){
    box(x,.8*h,z,.17*h,1.65*h,.2*h,wood)
    round(x,1.87*h,z,.66*h,.9*h,.7*h,col)
    round(x-.38*h,1.63*h,z+.2*h,.47*h,.61*h,.44*h,'86b355')
    round(x+.4*h,1.54*h,z+.18*h,.5*h,.72*h,.48*h,'448457')
    round(x,1.5*h,z+.52*h,.54*h,.48*h,.46*h,'739d42')
    for(const dx of [-.34,.34])round(x+dx,.34,z,.42,.27,.38,'7ba34d')
  }
  // Stepped foundations and individually laid paving stones.
  box(0,-.51,0,12.3,.27,8.5,'58382b')
  box(0,-.405,0,12.49,.064,8.69,'dfa951')
  box(0,-.29,0,12.49,.18,8.69,'875031')
  for(let i=0;i<49;i++){
    for(const sign of [-1,1])box(-6+i*.25,-.28,sign*4.35,.052,.105,.02,'ca9158')
  }
  for(let i=0;i<34;i++)for(const sign of [-1,1])box(sign*6.25,-.28,-4.1+i*.25,.02,.105,.052,'ca9158')
  box(0,-.16,0,12.56,.18,8.76,'e0c19a')
  box(0,-.06,0,12.52,.14,8.72,'789560')
  box(0,.013,2.7,12.54,.04,2.38,'6a787c')
  for(let i=0;i<14;i++)box(-5.85+i*.9,.047,2.7,.49,.014,.045,cream)
  for(let i=0;i<8;i++)box(-4.9,.05,1.76+i*.265,.88,.02,.12,white)
  for(let i=0;i<24;i++){
    const x=-5.98+i*.52
    box(x,.104,4.12,.505,.18,.46,'efe0bf')
    box(x,.118,1.43,.505,.22,.29,'f6e7ca')
  }
  for(let i=0;i<12;i++)for(let j=0;j<6;j++)box(-5.72+i*1.04,.095,-3.85+j*.94,1.035,.16,.93,['f2d7ae','eacda8','f6dbb4'][Math.floor(rand()*3)])
  function roof(x,y,z,w,d,col){
    box(x,y-.155,z,w-.38,.18,d-.28,walnut)
    box(x,y-.211,z,w-.4,.054,d-.29,green)
    for(const f of [-1,1]){
      for(let i=0;i<16;i++){
        const a=x+(w-.49)*(i/15-.5)
        box(a,y-.143,z+f*(d/2-.13),.078,.13,.19,i%2?'de9552':'ac4933')
      }
    }
    const half=w/2,depth=d/2
    function pt(i,j,s){
      const u=i/30,v=j/4
      return [x+(2*u-1)*(half-.54*(1-v)),y+.78*(1-v)**1.65+.22*(2*u-1)**6*(v+.28),z+s*depth*v]
    }
    for(const s of [1,-1]){
      for(let i=0;i<30;i++)for(let j=0;j<4;j++){
        const a=pt(i,j,s),b=pt(i,j+1,s),p=pt(i+1,j+1,s),q=pt(i+1,j,s)
        face(a,b,p,i%2?col:ridge,q)
        const lift=v=>[v[0]+.034,v[1]+.038,v[2]]
        face(a,b,lift(b),tile,lift(a))
        if(j===3){
          const down=v=>[v[0],v[1]-.135,v[2]]
          face(b,p,down(p),walnut,down(b))
          round(...b,.057,.061,.06,col,6,3)
        }
      }
    }
    for(const i of [0,30])for(let j=0;j<4;j++)face(pt(i,j,1),pt(i,j,-1),pt(i,j+1,-1),col,pt(i,j+1,1))
    box(x,y+.8,z,w-.74,.13,.16,col)
    for(const s of [-1,1])box(x+s*(w/2-.43),y+.91,z,.14,.27,.17,ridge)
  }
  function crate(x,y,z,w=.63){
    box(x,y,z,w,.49,w,'bf7946')
    box(x,y+.25,z,.1,.02,w+.01,cream)
    box(x,y,z+w/2,.1,.5,.018,'e4b686')
    box(x-.15,y+.05,z+w/2,.15,.095,.025,white)
  }
  function stall(x,z,h,col){
    const w=2.93
    box(x,h/2+.15,z,w,h,2.55,cream)
    box(x,1.25,z+1.291,2.61,1.87,.1,walnut)
    for(let j=0;j<6;j++)box(x-1.06+.422*j,1.25,z+1.35,.368,1.52,.04,j%2?'b66b36':'d5994a')
    for(let j=0;j<8;j++)box(x+w/2+.01,1.5,z-1.02+j*.28,.08,1.15,.056,wood)
    for(const s of [-1,1]){
      box(x+s*1.37,1.47,z+1.35,.16,2.6,.2,wood)
      box(x+s*1.37,1.7,z+2.02,.067,2.16,.067,wood)
      box(x+s*1.09,1.94,z+1.96,.17,.06,.17,mustard)
      round(x+s*1.09,1.7,z+1.96,.146,.222,.143,'ff6536',10,5)
      box(x+s*1.09,1.47,z+1.96,.14,.06,.14,walnut)
    }
    box(x,h-.25,z+1.3,2.92,.38,.22,col)
    for(let j=0;j<11;j++){
      const a=x+(j-5)*.267
      box(a,2.25,z+1.75,.266,.095,1.07,j%2?white:col,.36)
      box(a,2.02,z+2.24,.266,.185,.072,j%2?white:col)
    }
    box(x,.64,z+1.83,2.54,.88,.86,oak)
    for(let j=0;j<4;j++)box(x,.32+j*.2,z+2.27,2.52,.15,.05,wood)
    for(let j=0;j<4;j++){
      const a=x-.93+j*.62
      box(a,1.06,z+1.91,.58,.24,.75,cream)
      for(let k=0;k<6;k++)round(a-.164+k%3*.16,1.19+rand()*.075,z+1.82+Math.floor(k/3)*.23,.101,.13,.102,[red,'84b844',mustard,'ca4237'][j],6,4)
    }
    roof(x,h+.17,z,3.27,3.14,tile)
  }
  stage=0
  stall(-4.12,-1.65,2.96,brick)
  stage=1
  stall(-1.05,-1.72,2.96,green)
  stage=0
  // Market signboard. Raised Korean lettering is built from wood strips.
  box(-2.58,3.34,-.025,2.25,.86,.17,oak)
  box(-2.58,3.34,.072,2.13,.744,.05,'193e35')
  const stroke=(x,y,w,h)=>box(x,y,.127,w,h,.071,cream)
  for(let i=0;i<6;i++)for(const d of [-1,1])stroke(-3.24+d*i*.035,3.56-i*.075,.082,.095)
  stroke(-2.86,3.34,.07,.557)
  stroke(-2.37,3.568,.403,.061)
  for(let i=0;i<5;i++)for(const d of [-1,1])stroke(-2.37+d*i*.042,3.55-i*.05,.082,.065)
  stroke(-2.04,3.49,.064,.286);stroke(-1.98,3.49,.127,.062)
  for(let i=0;i<16;i++)stroke(-2.25+.169*Math.cos(i*tau/16),3.185+.099*Math.sin(i*tau/16),.071,.06)
  function shop(x,z,w,h,col){
    box(x,h*.5,z,w,h,2.55,col)
    for(let j=0;j<3;j++){
      box(x+w/2+.014,1.46,z-.81+.82*j,.05,1.23,.6,glass)
      box(x+w/2+.04,1.6,z-.81+.82*j,.065,.052,.63,cream)
    }
    for(const s of [-1,1]){
      box(x+s*w*.225,1.36,z+1.294,w*.412,2.04,.07,glass)
      box(x+s*w*.225,1.85,z+1.34,w*.415,.061,.08,cream)
      box(x+s*w*.225,1.36,z+1.34,.05,2.04,.08,cream)
    }
    // Deep eaves, patterned lintel, carved window frames
    for(let i=0;i<8;i++){
      box(x+(i-3.5)*(w/9),1.38,z+1.354,.022,1.93,.04,'b98851')
      box(x+w*.5+.068,1.42,z+(i-3.5)*.27,.033,1.2,.035,oak)
    }
    for(const s of [-1,1]){
      box(x+s*(w*.5-.04),h/2,z+1.31,.14,h,.2,brick)
      box(x+s*(w*.5-.04),.4,z+1.31,.19,.4,.245,'8c8374')
      box(x+s*(w*.5-.04),h-.18,z+1.31,.26,.16,.29,green)
      box(x+s*w*.37,2.29,z+1.64,.135,.41,.135,walnut)
      round(x+s*w*.37,2.08,z+1.64,.169,.24,.169,'ffd269')
    }
    box(x,2.55,z+1.31,w+.13,.14,.18,wood)
    roof(x,h+.075,z,w+.38,2.97,tile)
    box(x,h-.22,z+1.48,w+.12,.19,.81,mustard,.14)
  }
  stage=2
  shop(2.06,-2.55,2.53,3.67,'e6bd8c')
  stage=3
  shop(4.52,-1.33,2.11,2.77,'f5e6bb')
  stage=2
  for(let i=0;i<3;i++)box(1.34+i*.72,3,-1.245,.52,.58,.05,glass)
  stage=3
  for(let i=0;i<3;i++)crate(3.68+.62*i,.423,.61)
  crate(4.16,.924,.61)
  crate(.47,.43,.54)
  stage=-1
  // Tree clusters and shrubs, a carved market gateway and porcelain jars.
  function maple(x,z,h,hues){
    box(x,.69*h,z,.14*h,1.38*h,.14*h,walnut)
    for(let j=0;j<13;j++){
      const t=j*2.399, r=.65*Math.sqrt(j/12)*h
      const height=h*(2.24-j*.05+.22*rand())
      const a=x+r*Math.cos(t),b=z+r*Math.sin(t)
      round(a,height,b,h*(.36+rand()*.21),h*(.32+rand()*.26),.42*h,hues[j%hues.length],7,4)
    }
    for(let i=0;i<4;i++){
      const a=i*tau/4
      for(let k=0;k<5;k++)box(x+Math.cos(a)*k*h*.073,(1.05+.11*k)*h,z+Math.sin(a)*k*h*.073,.11*h,.2*h,.11*h,wood)
    }
    for(let i=0;i<20;i++){
      const t=tau*rand(),r=rand()*.74
      box(x+Math.cos(t)*r,.19,z+Math.sin(t)*r,.076,.014,.067,hues[i%hues.length])
    }
  }
  const mapleRed=['ff983d','ba3e28','db5522','e78227']
  const gold=['ffc84d','dc7625','f9a032','e7982d']
  maple(-5.4,-3.38,1.5,gold)
  maple(5.28,-3.34,1.45,mapleRed)
  maple(.52,-3.4,1.6,gold)
  tree(5.78,.38,.74)
  tree(.94,.06,.71)
  tree(3.56,-3.55,1.05)
  for(let i=0;i<23;i++){
    const x=-5.85+i*.53
    box(x,.571,-4.15,.52,.8,.26,i%2?'d3c5a7':'eddec3')
    box(x,1.015,-4.15,.53,.088,.39,tile)
    box(x,1.10,-4.15,.53,.075,.24,ridge)
  }
  // An open second-storey pavilion rises behind the market sign.
  stage=1
  const px=-2.71,pz=-2.09
  box(px,3.69,pz,3.13,.18,1.66,walnut)
  box(px,3.81,pz,3.24,.085,1.74,green)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const a=px-1.385+j*.92
      box(a,4.3,pz+s*.705,.124,1.1,.13,'b44526')
      box(a,4.61,pz+s*.705,.23,.14,.22,green)
      box(a,4.7,pz+s*.705,.37,.08,.24,oak)
    }
    for(let j=0;j<16;j++)box(px+(j-7.5)*.19,4.01,pz+s*.82,.046,.37,.05,'af3d22')
    box(px,4.16,pz+s*.82,3.13,.065,.079,'c44e29')
    for(const dx of [-1,1]){
      box(px+dx*1.33,4.44,pz+s*.91,.085,.25,.085,coal)
      round(px+dx*1.33,4.37,pz+s*.91,.11,.15,.11,'ff6536')
    }
  }
  roof(px,4.91,pz,3.83,2.35,'27474a')
  for(let i=0;i<11;i++){
    const x=-5.3+i*.535,y=2.71-.30*Math.sin(i*Math.PI/10)
    stage=i<6?0:1
    box(x,y,.567,.538,.025,.033,walnut)
    round(x,y-.16,.567,.101,.139,.103,i%2?'ff6536':'ffdd87',8,4)
    box(x,y-.312,.567,.062,.063,.062,mustard)
  }
  // A copper steamer, baskets and sample platters
  function pot(x,y,z,r,col){
    round(x,y+r*.91,z,r,r,r,col,12,6)
    round(x,y+r*1.68,z,r*.89,r*.22,r*.89,'543930',10,4)
    round(x,y+r*1.83,z,r*.79,r*.16,r*.79,col,10,4)
  }
  function guest(x,z,size,shirt,a,hair){
    const at=(u,y,v)=>[x+(u*Math.cos(a)+v*Math.sin(a))*size,.19+size*y,z+(v*Math.cos(a)-u*Math.sin(a))*size]
    for(const s of [-1,1]){
      box(...at(.093*s,.24,0),.124*size,.4*size,.139*size,coal)
      round(...at(.093*s,.055,.051),.091*size,.067*size,.147*size,walnut,6,4)
      round(...at(.208*s,.597,.048),.069*size,.191*size,.084*size,shirt,7,4)
      round(...at(.208*s,.466,.13),.067*size,.076*size,.071*size,'e5a371',6,4)
    }
    round(...at(0,.567,0),.228*size,.316*size,.18*size,shirt)
    round(...at(0,.955,0),.185*size,.213*size,.176*size,'f1ba85')
    round(...at(0,1.042,-.03),.2*size,.161*size,.2*size,hair,10,5)
    round(...at(0,1.146,-.122),.088*size,.094*size,.09*size,hair,8,4)
    for(const s of [-1,1])round(...at(.073*s,.952,.171),.016,.024,.016,walnut,6,3)
  }
  stage=0
  guest(-3.47,.972,.91,'d09831',3.48,'47332b')
  guest(-4.46,.974,.83,'45766d',2.63,'302a26')
  pot(-5.54,.19,.858,.279,'76402d')
  stage=1
  guest(-.49,.89,.936,'ab442c',3.82,'463228')
  for(let i=0;i<2;i++){
    round(-1.36,1.27+i*.094,.14,.34,.155,.307,'e6ae66',12,4)
  }
  stage=2
  for(let i=0;i<3;i++)pot(1.69+i*.45,.19,-.47,.224,'703824')
  stage=3
  guest(2.98,.813,1.02,'225d55',1.31,'27272a')
  // Each petal is a folded 3D mesh. Its seed drives an independent orbit and descent.
  stage=-1
  for(let i=0;i<52;i++){
    const x=rand()*11.7-5.85,y=rand()*5.3+.32,z=rand()*7-3.62
    const r=.034+rand()*.05
    light=3+rand()
    const a=[x-r,y,z],b=[x+r,y+.022,z]
    face(a,b,[x,y+.035,z+r*.7],gold[i%4])
    face(a,b,[x+.018,y+.04,z-r*.72],mapleRed[i%4])
  }
  light=0

  for(const x of [-5.91,-2.71,3.34,5.86]){
    box(x,1.25,1.27,.064,2.2,.064,coal)
    box(x,2.28,1.27,.255,.39,.255,'ffd269')
    box(x,2.06,1.27,.31,.054,.31,coal)
    for(const s of [-1,1])for(const a of [-1,1])box(x+s*.128,2.28,1.27+a*.128,.026,.402,.026,coal)
    box(x,2.5,1.27,.33,.085,.33,coal)
    box(x,.368,1.27,.182,.39,.181,coal)
  }
  if(pedestrian)return new Float32Array(data)
  // Small refrigerated van and hand-loaded cartons.
  stage=4
  const tx=-.21,z=2.69
  box(tx,.48,z,3.54,.33,1.33,coal)
  box(tx-.64,1.19,z,2.25,1.44,1.45,white)
  box(tx-.64,.75,z,2.27,.28,1.49,green)
  box(tx+.54,1.61,z,.2,.51,.97,'e5dfce')
  for(let j=0;j<5;j++)box(tx+.65,1.45+j*.074,z,.028,.03,.81,tile)
  box(tx+1.19,.915,z,1.19,.86,1.39,green)
  box(tx+1.057,1.473,z,.922,.511,1.34,glass)
  box(tx+1.057,1.771,z,1.01,.11,1.44,mint)
  for(const x of [.613,1.48])box(tx+x,1.503,z,.071,.56,1.39,green)
  for(const s of [-1,1]){
    box(tx+1.767,.85,z+s*.45,.13,.177,.3,'fff2ad')
    box(tx+1.553,1.349,z+s*.77,.149,.26,.103,coal)
    box(tx-.62,1.86,z+s*.74,2.14,.045,.032,green)
    for(const x of [-1.16,1.15]){
      round(tx+x,.39,z+s*.65,.36,.365,.193,'222d32',14,9)
      round(tx+x,.39,z+s*.783,.19,.196,.085,'e4e4df')
    }
  }
  box(tx+1.804,.57,z,.22,.155,1.41,'cedbd5')
  for(let i=0;i<3;i++)box(tx-.88+.25*i,1.346,z+.74,.158,.3+.24*(i%2),.06,i===1?brick:green)
  return new Float32Array(data)
}
