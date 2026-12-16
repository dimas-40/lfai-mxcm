// A small market block, in local metres. Normals are derived per face.
export function village(){
  const data=[], palette=new Map()
  const c=(hex)=>{
    if(!palette.has(hex))palette.set(hex,hex.match(/../g).map(v=>parseInt(v,16)/255))
    return palette.get(hex)
  }
  const wood='965234',oak='cc8550',walnut='613b30',tile='305860',ridge='4b7070',
    brick='cb4430',red='ec573a',cream='fff3cf',white='fffaf0',glass='174854',
    green='087765',mint='59b493',mustard='f6b441',coal='29373b'
  const tau=Math.PI*2
  function face(a,b,d,col,f){
    const [u,v,w]=b.map((n,i)=>n-a[i]),[i,j,k]=d.map((n,i)=>n-a[i])
    const x=v*k-w*j,y=w*i-u*k,z=u*j-v*i,L=Math.hypot(x,y,z)||1
    const normal=[x/L,y/L,z/L]
    const rgb=c(col)
    for(const p of f?[a,b,d,a,d,f]:[a,b,d])data.push(...p,...normal,...rgb)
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
  box(0,-.37,0,12.46,.5,8.66,'cbab7c')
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
      round(x+s*1.09,1.7,z+1.96,.146,.222,.143,'ff7e35',10,5)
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
  stall(-4.12,-1.65,2.96,brick)
  stall(-1.05,-1.72,2.96,green)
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
    box(x,h*.5+.16,z,w,h,2.55,col)
    for(let j=0;j<3;j++){
      box(x+w/2+.014,1.46,z-.81+.82*j,.05,1.23,.6,glass)
      box(x+w/2+.04,1.6,z-.81+.82*j,.065,.052,.63,cream)
    }
    for(const s of [-1,1]){
      box(x+s*w*.225,1.36,z+1.294,w*.412,2.04,.07,glass)
      box(x+s*w*.225,1.85,z+1.34,w*.415,.061,.08,cream)
      box(x+s*w*.225,1.36,z+1.34,.05,2.04,.08,cream)
    }
    box(x,h+.07,z,w+.32,.24,2.78,white)
    box(x,h+.24,z,w+.2,.19,2.7,green)
    box(x,h+.35,z,w-.12,.044,2.37,mint)
    box(x-.45,h+.62,z,.77,.48,.73,white)
    for(let j=0;j<6;j++)box(x-.72+j*.11,h+.88,z,.05,.05,.45,glass)
    box(x,h-.22,z+1.48,w+.12,.19,.81,mustard,.14)
  }
  shop(2.06,-2.55,2.53,3.67,'e6bd8c')
  shop(4.52,-1.33,2.11,2.77,'f5e6bb')
  for(let i=0;i<3;i++)box(1.34+i*.72,3,-1.245,.52,.58,.05,glass)
  for(let i=0;i<3;i++)crate(3.68+.62*i,.423,.61)
  crate(4.16,.924,.61)
  crate(.47,.43,.54)
  tree(-5.54,-3.34,1.08)
  tree(.58,-3.41,1.37,'548c4c')
  tree(5.4,-3.41,1.32)
  tree(5.67,.43,.84)
  tree(.9,.14,.78)
  for(const x of [-5.91,-2.71,3.34,5.86]){
    box(x,1.25,1.27,.064,2.2,.064,coal)
    box(x,2.28,1.27,.24,.39,.24,'ffc859')
    box(x,2.5,1.27,.33,.085,.33,coal)
    box(x,.368,1.27,.182,.39,.181,coal)
  }
  // Small refrigerated van and hand-loaded cartons.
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
    box(tx+1.767,.85,z+s*.45,.13,.177,.3,cream)
    box(tx+1.553,1.349,z+s*.77,.149,.26,.103,coal)
    for(const x of [-1.16,1.15]){
      round(tx+x,.39,z+s*.65,.36,.365,.193,'222d32',14,9)
      round(tx+x,.39,z+s*.783,.19,.196,.085,'e4e4df')
    }
  }
  box(tx+1.804,.57,z,.22,.155,1.41,'cedbd5')
  for(let i=0;i<3;i++)box(tx-.88+.25*i,1.346,z+.74,.158,.3+.24*(i%2),.06,i===1?brick:green)
  return new Float32Array(data)
}
