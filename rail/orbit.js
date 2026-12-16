import {objects,edges,route} from './ontology.js'

// Preserve the original 46-point Fibonacci shell. Bind the nine principal
// objects to separated places on its front face and distribute the rest.
const anchors=[9,14,30,11,35,32,19,24,29]
const spotsLeft=Array.from({length:46},(_,k)=>k).filter(k=>!anchors.includes(k))
const xyz=Array.from({length:46},(_,i)=>{
  const k=i<9?anchors[i]:spotsLeft[i-9]
  const y=1-(k+.5)/46*2,r=Math.sqrt(1-y*y),a=k*2.39996,R=.91+((k*37)%7)*.024
  return [Math.cos(a)*r*R,y*R,Math.sin(a)*r*R]
})
const rgb=objects.map(o=>o.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),tau=Math.PI*2
const hex=v=>Math.round(v).toString(16).padStart(2,'0')
const graticule=[]
for(let j=1;j<18;j++){
  const phi=Math.PI*j/18,r=Math.sin(phi),n=Math.round(90*r)
  for(let k=0;k<n;k++){
    const lon=tau*k/n
    graticule.push([Math.cos(lon)*r,Math.cos(phi),Math.sin(lon)*r])
  }
}
const $=id=>document.getElementById(id)
// 사용자가 명시적으로 연 3D 쇼케이스 — OS 동작 줄이기와 무관하게 항상 움직입니다.
const reduce={matches:false,addEventListener(){}}

// Projected billboards share screen coordinates with hit testing. Each
// instance represents a point light, a segment, or a moving data pulse.
const capacity=1024
const shader=`
struct Out { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) c:vec4f, @location(2) attr:vec4f }
@vertex fn vs(@builtin(vertex_index) vi:u32,@location(0) p:vec4f,@location(1) c:vec4f,@location(2) a:vec4f)->Out{
 let pt=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[vi];
 let direction=p.zw-p.xy;
 let n=direction/max(length(direction),0.0001);
 let across=vec2f(-n.y,n.x);
 let pixel=select(p.xy+pt*a.x*4.0,mix(p.xy,p.zw,pt.x*.5+.5)+across*pt.y*a.x,a.y<0.0);
 let xy=(pixel/a.zw*2.0-1.0)*vec2f(1.0,-1.0);
 return Out(vec4f(xy,0.0,1.0),pt,c,a);
}
@fragment fn fs(o:Out)->@location(0) vec4f{
 let col=o.c.rgb;
 if(o.attr.y<0.0){
   let d=abs(o.uv.y);
   let strength=exp(-d*d*55.0)+0.17*exp(-d*d*4.0);
   return vec4f(col*strength*o.c.a,0);
 }
 let xy=o.uv*4.0;
 let r=length(xy);
 var glow=col*(.39*exp(-r*r*.28)+.4*exp(-r*r*1.62));
 if(r<1.0){
   let n=vec3f(xy,sqrt(max(0.,1.-r*r)));
   let light=normalize(vec3f(-.42,-.57,.68));
   let spec=pow(max(0.,dot(n,light)),30.);
   let edge=pow(1.-n.z,1.2);
   let rim=exp(-pow(abs(r-.91)*19.,2.));
   let glass=pow(max(0.,dot(n,normalize(vec3f(.32,.85,.38)))),7.);
   let body=col*(.19+.3*n.z+.22*n.y+.66*edge+.77*glass);
   let core=vec3f(1.35)*spec+vec3f(.55)*rim+col*exp(-r*r*9.)*.48;
   glow=select(body+core,vec3f(.4)+col*1.4,o.attr.y<.5);
 }
 return vec4f(glow*o.c.a,0.);
}`
async function webgpu(canvas,lost){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)return
  const device=await adapter.requestDevice()
  device.lost.then(lost)
  const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const module=device.createShaderModule({code:shader})
  // Accumulate light in a black layer. Screen blending preserves the dark field.
  const sum={operation:'add',srcFactor:'one',dstFactor:'one'}
  const pipe=await device.createRenderPipelineAsync({layout:'auto',
    vertex:{module,entryPoint:'vs',buffers:[{arrayStride:48,stepMode:'instance',attributes:[0,1,2].map(i=>({shaderLocation:i,format:'float32x4',offset:i*16}))}]},
    fragment:{module,entryPoint:'fs',targets:[{format,blend:{color:sum,alpha:sum}}]}})
  const buf=device.createBuffer({size:capacity*48,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
  let busy=false
  return (data,n)=>{
    if(busy)return false
    device.queue.writeBuffer(buf,0,data,0,n*12)
    const enc=device.createCommandEncoder(),pass=enc.beginRenderPass({colorAttachments:[{
      view:context.getCurrentTexture().createView(),loadOp:'clear',clearValue:[0,0,0,0],storeOp:'store'
    }]})
    pass.setPipeline(pipe);pass.setVertexBuffer(0,buf);pass.draw(6,n);pass.end()
    device.queue.submit([enc.finish()]);busy=true
    device.queue.onSubmittedWorkDone().then(()=>{busy=false},lost)
    return true
  }
}

export function orbit(root,events){
  const under=$('kgUnder'),canvas=$('kgGL'),fallback=$('kgFallback')
  const ctx=under.getContext('2d'),alt=fallback.getContext('2d')
  let w=0,h=0,dpr=1,small=false,cx=0,cy=0,rad=0,live=false
  let yaw=0,pitch=0,zoom=1,time=0,spin=false,target=null,trace=false,selected=6,hover=-1
  let raf=0,last=0,dirty=true,drawGPU,attempted=false,failed=false
  let spots=[],hits=[],impulse=-10
  let cosY=1,sinY=0,cosP=1,sinP=0
  let wave=new Map()
  const labels=objects.map(o=>{
    const el=document.createElement('div')
    el.className='kg-label';el.hidden=true;el.style.setProperty('--o',o.color)
    const text=document.createTextNode(o.i<9?o.label:o.name),meta=document.createElement('span')
    el.append(text,meta);$('kgLabels').append(el)
    return {el,meta,text}
  })
  const data=new Float32Array(capacity*12)
  const routeEdge=(a,b)=>route.some((v,i)=>v===a&&route[i+1]===b)
  function request(){dirty=true;if(live&&!raf)raf=requestAnimationFrame(frame)}
  function resize(){
    if(!live)return
    w=root.clientWidth;h=root.clientHeight
    if(w<1||h<1)return
    small=w<590;dpr=Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h)))
    const width=Math.round(w*dpr),height=Math.round(h*dpr)
    for(const c of [under,canvas,fallback]){
      if(c.width!==width)c.width=width
      if(c.height!==height)c.height=height
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);alt.setTransform(dpr,0,0,dpr,0,0)
    cx=w*.5;cy=small||h<430?h*.494+3:h*.475+7
    rad=Math.min(w*(small ? .41 : .391),Math.max(76,small||h<430?(h-99)*.49:(h-109)*.51))
    if(h<360)cy+=17
    request()
  }
  new ResizeObserver(resize).observe(root)
  function project(v){
    const [x,y,z]=v,rx=cosY*x+sinY*z,d=cosY*z-sinY*x
    const ry=cosP*y+sinP*d,rz=cosP*d-sinP*y
    const k=1/(1-.19*rz)
    return {x:cx+rx*rad*k*zoom,y:cy-ry*rad*(small ? .93 : .81)*k*zoom,z:rz,k}
  }
  function point(v,i){
    const p=project(v)
    const hub=i<9,big=i===selected||i===hover
    const size=clamp(rad/290,.74,1.32)*(big?15:hub?9.6:4.1)*p.k
    return {...p,size,i,hub,big}
  }
  function ring(x,y,a,b,color,start=0,end=tau,width=1){
    ctx.beginPath();ctx.ellipse(x,y,a,b,0,start,end);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function glow(x,y,rx,ry,color,alpha){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
    const g=ctx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(.34,color+'6e');g.addColorStop(1,color+'00')
    ctx.fillStyle=g;ctx.globalAlpha*=alpha;ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  function dial(R,floor){
    const a=R*.88,b=a*(small ? .153 : .119)
    glow(cx,floor,a*1.23,b*1.8,'#20eda2',.27)
    glow(cx,floor,a*.49,b*.54,'#41fbbe',.62)
    glow(cx,floor,a*.75,2.6,'#afffe7',.74)
    glow(cx,floor,a*.13,5,'#dffff1',.8)
    for(const [s,alpha] of [[.37,'6f'],[.5,'48'],[.81,'54'],[.95,'aa'],[1,'54'],[1.14,'47'],[1.29,'28']]){
      ring(cx,floor,a*s,b*s,'#6affcf'+alpha)
    }
    for(let k=0;k<6;k++){
      const t=k*tau/6+time*.115
      ring(cx,floor,a*.95,b*.95,'#8dffdbd0',t,t+.28,1.8)
      ring(cx,floor,a*1.14,b*1.14,'#48ffd191',-t,-t+.63,1.2)
    }
    ctx.beginPath()
    for(let i=0;i<180;i++){
      const t=i*tau/180,x=a*Math.cos(t),y=b*Math.sin(t),m=i%5===0?1.109:1.056
      ctx.moveTo(cx+x*1.01,floor+y*1.01);ctx.lineTo(cx+x*m,floor+y*m)
    }
    ctx.strokeStyle='#9cffdb88';ctx.lineWidth=.9;ctx.stroke()
    // Light reflected by the floor and dust rising through the projection.
    const height=R*.86
    const fade=ctx.createLinearGradient(0,floor,0,floor-height)
    fade.addColorStop(0,'#52ffc045');fade.addColorStop(1,'#32ffc300')
    ctx.beginPath()
    ctx.moveTo(cx-a*.2,floor);ctx.lineTo(cx+a*.2,floor)
    ctx.lineTo(cx+a*.66,floor-height);ctx.lineTo(cx-a*.66,floor-height)
    ctx.fillStyle=fade;ctx.fill()
    ctx.beginPath()
    for(let k=0;k<23;k++){
      const x=Math.sin(98*k+2.57)*a*.23
      ctx.moveTo(cx+x,floor);ctx.lineTo(cx+x*3,floor-height)
    }
    ctx.strokeStyle=fade;ctx.lineWidth=.75;ctx.stroke()
    ctx.fillStyle='#9dffda'
    ctx.save()
    const alpha=ctx.globalAlpha
    for(let k=0;k<96;k++){
      const u=(time*(.11+.017*(k%6))+.618*k)%1
      const x=Math.cos(73.13*k)*a*(.34+.5*u)
      ctx.globalAlpha=alpha*(1-u)*.75
      ctx.fillRect(cx+x,floor-u*height,1.2,1.5+k%3)
    }
    ctx.restore()
  }
  // Paired coolant and heat trails echo the chamber's air streams. Only the
  // straight segments between objects represent ontology relations.
  function trail(R,dir,angle,color){
    const a=R*(small?1.22:1.31),b=R*.39
    ctx.save();ctx.translate(cx,cy);ctx.rotate(-dir*.4)
    ctx.globalAlpha*=small ? .75 : .95
    ring(0,0,a,b,color+'50',0,tau,.85)
    ctx.setLineDash([1.7,5])
    ring(0,0,a*1.021,b*1.035,color+'79',0,tau,.8)
    ctx.setLineDash([])
    // Short gradient arcs follow the curvature through each turn.
    const n=5,step=dir*2.1/n
    for(let i=0;i<n;i++){
      const t=angle-step*i,u=t-step,f=1-i/n
      const tail=ctx.createLinearGradient(a*Math.cos(t),b*Math.sin(t),a*Math.cos(u),b*Math.sin(u))
      tail.addColorStop(0,color+hex(230*f*f))
      tail.addColorStop(1,color+hex(230*(f-1/n)**2))
      const start=Math.min(t,u),end=Math.max(t,u)
      ctx.save();ctx.globalAlpha*=.25
      ring(0,0,a,b,tail,start,end,6*f+.5)
      ctx.restore()
      ring(0,0,a,b,tail,start,end,.65+1.25*f)
    }
    for(let k=1;k<=3;k++){
      const t=angle-dir*k*.12
      ring(0,0,a-1.65*k,b-1.95*k,color+'8b',Math.min(t,t-dir*1.17),Math.max(t,t-dir*1.17),.65)
    }
    const x=Math.cos(angle)*a,y=Math.sin(angle)*b
    glow(x,y,24,18,color,.78);glow(x,y,8,7,'#fffdf3',.94)
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,2.1,0,tau);ctx.fill()
    ctx.restore()
  }
  function reference(){
    ctx.clearRect(0,0,w,h)
    const R=rad*zoom,ry=R*(small ? .974 : .855)
    // Keep the floor visible when the user brings a specific object closer.
    const baseR=rad*Math.min(1.06,zoom)
    const space=small||h<430?12:51
    const floor=Math.min(h-space-baseR*(small ? .17 : .135),cy+baseR*(small?1.08:.9))
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    if(trace)ctx.globalAlpha=.34
    glow(cx,cy,R*1.23,ry*1.32,'#039877',.3)
    dial(baseR,floor)
    ctx.save()
    ctx.translate(cx,cy);ctx.scale(1,ry/R)
    const shell=ctx.createRadialGradient(0,0,0,0,0,R*1.045)
    shell.addColorStop(0,'#38ffbb00');shell.addColorStop(.83,'#3ffec409')
    shell.addColorStop(.975,'#67ffd320');shell.addColorStop(1,'#67ffd300')
    ctx.fillStyle=shell;ctx.fillRect(-R*1.05,-R*1.05,R*2.1,R*2.1)
    ctx.restore()
    ring(cx,cy,R*1.037,ry*1.037,'#78ffd638')
    ctx.setLineDash([2,7]);ring(cx,cy,R*1.064,ry*1.064,'#8fffe34a');ctx.setLineDash([])
    // A faint graticule shares the same perspective and rotation as the nodes.
    ctx.beginPath()
    for(const v of graticule){
      const p=project(v)
      const s=p.z>0?1.2:.65
      ctx.rect(p.x,p.y,s,s)
    }
    ctx.fillStyle='#8fffe355';ctx.fill()
    trail(R,1,time*.37-.24,'#ff9848')
    trail(R,-1,Math.PI-.38-time*.32,'#4dc6ff')
    ctx.restore()
    for(const id of new Set([selected,hover])){
      const v=spots[id]
      if(!v)continue
      const {x,y,size:r}=v,col=objects[id].color
      glow(x,y,r*4.6,r*4.6,col,.25)
      ring(x,y,r+5,r+5,col+'cf',0,tau,1.2)
      ring(x,y,r+11,r+11,col+'65')
      for(let i=0;i<4;i++){
        const a=time*.42+i*Math.PI/2
        ring(x,y,r+11,r+11,col,a,a+.47,2.3)
        ring(x,y,r+15,r+15,col+'a3',-a,-a+.18,1.1)
      }
    }
    const u=(time-impulse)/.84
    if(u<1&&!reduce.matches){
      const {x,y,size}=spots[selected],r=size+9+R*.56*u
      ring(x,y,r,r,objects[selected].color+hex(180*(1-u)**2),0,tau,1.5)
    }
  }
  // Propagate a selection to its neighbours, then one more hop. This is
  // independent of the small continuous pulses that show edge direction.
  function illuminate(source){
    impulse=reduce.matches?-10:time
    wave=new Map([[source,0]])
    for(let hop=0;hop<2;hop++){
      for(const [a,b] of edges){
        if(trace&&!routeEdge(a,b))continue
        if(wave.get(a)===hop&&!wave.has(b))wave.set(b,hop+1)
        if(wave.get(b)===hop&&!wave.has(a))wave.set(a,hop+1)
      }
    }
  }
  function render(){
    const focus=hover>=0?hover:selected
    const links=new Set([focus])
    for(const [a,b] of edges){if(a===focus)links.add(b);if(b===focus)links.add(a)}
    cosY=Math.cos(yaw);sinY=Math.sin(yaw)
    cosP=Math.cos(pitch);sinP=Math.sin(pitch)
    spots=xyz.map(point)
    const sorted=spots.slice().sort((a,b)=>a.z-b.z)
    const gpu=!!drawGPU
    let count=0
    function emit(x,y,X,Y,color,opacity,size,kind){
      const [r,g,b]=color
      if(gpu){
        data.set([x,y,X,Y,r,g,b,opacity,size,kind,w,h],12*count++)
      }else{
        const col=[r,g,b].map(v=>Math.round(v*255)).join(',')
        alt.globalAlpha=clamp(opacity,0,1)
        if(kind<0){
          alt.strokeStyle='rgb('+col+')';alt.lineWidth=size*.21
          alt.beginPath();alt.moveTo(x,y);alt.lineTo(X,Y);alt.stroke()
        }else{
          const l=alt.createRadialGradient(x,y,0,x,y,size*3.85)
          const color='rgba('+col+','
          l.addColorStop(0,kind?'rgb('+col+')':'white')
          l.addColorStop(.19,color+(kind?'.58)':'.95)'))
          l.addColorStop(.24,color+'.99)');l.addColorStop(.27,color+'.28)');l.addColorStop(1,color+'0)')
          alt.fillStyle=l;alt.fillRect(x-4*size,y-4*size,8*size,8*size)
          if(kind){
            alt.strokeStyle='rgba(230,255,249,.84)';alt.lineWidth=1.15
            alt.beginPath();alt.arc(x,y,size*.96,0,tau);alt.stroke()
            alt.fillStyle='rgba(255,255,255,.96)'
            alt.beginPath();alt.arc(x-size*.4,y-size*.47,size*.21,0,tau);alt.fill()
          }
        }
      }
    }
    if(!gpu){alt.clearRect(0,0,w,h);alt.globalCompositeOperation='lighter'}
    const age=reduce.matches?10:time-impulse
    function pulse(A,B,t,color,power,size){
      if(t<0||t>1)return
      const dx=B.x-A.x,dy=B.y-A.y,x=A.x+dx*t,y=A.y+dy*t
      const length=Math.min(t,Math.min(.19,54/Math.max(1,Math.hypot(dx,dy))))
      if(size>1.7){
        for(let i=0;i<3;i++){
          const f=length*i/3,g=length*(i+1)/3
          emit(x-dx*f,y-dy*f,x-dx*g,y-dy*g,color,power*(.85-i*.28),size*2.8,-1)
        }
      }
      emit(x,y,0,0,color,power,size,0)
    }
    edges.forEach(([a,b],idx)=>{
      // Stop light at the glass surface. Intersecting bright links would
      // otherwise wash out a hub with many neighbours.
      const u=spots[a],v=spots[b],dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy)
      const ra=u.size*.93,rb=v.size*.93
      if(len<=ra+rb)return
      const A={x:u.x+dx*ra/len,y:u.y+dy*ra/len}
      const B={x:v.x-dx*rb/len,y:v.y-dy*rb/len}
      const near=trace?routeEdge(a,b):(a===focus||b===focus)
      const z=(u.z+v.z+2)/4
      const opacity=near ? (h<360 ? .73 : .92) : trace ? .055 : .14+.35*z
      const col=near?rgb[trace?a:focus]:[.32,.84,.72]
      emit(A.x,A.y,B.x,B.y,col,opacity,near?(h<360?4.6:6.3):3.6,-1)
      const da=wave.get(a),db=wave.get(b)
      if(age<1.26&&Math.abs(da-db)===1&&(!trace||near)){
        const hop=Math.min(da,db),t=age/.63-hop
        pulse(da<db?A:B,da<db?B:A,t,rgb[selected],hop ? .87 : 1,hop?2.7:3.9)
      }else if(near||(!trace&&idx%3===0)){
        const t=(idx*.618+time*(near ? .32 : .12))%1
        pulse(A,B,t,col,near?1:.56,near?2.35:1.4)
      }
    })
    for(const p of sorted){
      const bright=p.big||(trace?route.includes(p.i):links.has(p.i))
      const k=bright?1:(trace ? .14 : .45+.32*p.z+(p.hub ? .23 : .08))
      const t=age-.63*wave.get(p.i)
      const flash=t>=0&&t<.42?(1-t/.42)**2:0
      emit(p.x,p.y,0,0,rgb[p.i],k+(1-k)*flash,p.size*(1+.36*flash),p.hub||p.big?1:0)
    }
    if(gpu&&!drawGPU(data,count))return false
    reference();annotate(focus,links)
    return true
  }
  function annotate(focus,links){
    hits=[]
    const visible=new Set()
    const order=[focus,selected,...route,...objects.slice(0,9).map(o=>o.i)]
    for(const i of new Set(order)){
      const p=spots[i],o=objects[i],picked=i===focus||i===selected
      if(!picked&&h<280)continue
      if(!picked&&(trace&&!route.includes(i)||p.z<-.53))continue
      const {el,meta}=labels[i]
      const detail=h>335&&(picked||(!small&&p.z>.03))
      const value=detail?(picked?o.code+' · ':'')+o.value:''
      if(meta.textContent!==value)meta.textContent=value
      el.classList.toggle('picked',picked)
      const L=Math.max((i<9?o.label:o.name).length*14+5,Array.from(value).reduce((v,c)=>v+(c.charCodeAt(0)>127?11:6.7),1))
      const H=detail?34:18,gap=p.size+(picked?21:9),y=p.y-H/2
      const right=[p.x+gap,y],left=[p.x-gap-L,y]
      const options=p.x>cx?[right,left]:[left,right]
      options.push([p.x-L/2,p.y+gap],[p.x-L/2,p.y-gap-H])
      let where
      for(const [x,a] of options){
        if(x<11||x+L>w-11||a<Math.min(67,h*.19)||a+H>h-48)continue
        if(hits.some(r=>x<r.x+r.w+14&&x+L+14>r.x&&a<r.y+r.h+12&&a+H+12>r.y))continue
        if(spots.some(q=>q.i!==i&&(q.hub||q.big||q.z>0&&!picked)&&q.x+q.size+4>x&&q.x-q.size-4<x+L&&q.y+q.size+3>a&&q.y-q.size-3<a+H))continue
        where={i,x,y:a,w:L,h:H};break
      }
      if(!where&&picked){
        where={i,x:clamp(p.x+gap,10,w-L-10),y:clamp(y,70,h-50-H),w:L,h:H}
      }
      if(!where)continue
      visible.add(i);hits.push(where);el.hidden=false
      el.style.opacity=picked||links.has(i)||trace?'1':p.z<0?'.69':'.9'
      el.style.transform='translate('+Math.round(where.x)+'px,'+Math.round(where.y)+'px)'
    }
    labels.forEach(({el},i)=>{if(!visible.has(i))el.hidden=true})
  }
  function frame(now){
    raf=0
    if(!live||document.hidden)return
    const dt=Math.min(.075,(now-last)/1000)
    if(!dirty&&dt<.032){raf=requestAnimationFrame(frame);return}
    last=now
    if(!reduce.matches)time+=dt
    if(target){
      const k=reduce.matches?1:1-Math.exp(-dt*7)
      yaw+=(target.yaw-yaw)*k;pitch+=(target.pitch-pitch)*k
      if(Math.abs(target.yaw-yaw)+Math.abs(target.pitch-pitch)<.002)target=null
    }else if(spin&&hover<0)yaw+=dt*.091
    if(w&&h)dirty=!render()
    if(target||spin||dirty||!reduce.matches)raf=requestAnimationFrame(frame)
  }
  function pick(x,y){
    const label=hits.find(r=>x>=r.x-4&&x<=r.x+r.w+4&&y>=r.y-4&&y<=r.y+r.h+4)
    if(label)return label.i
    let best=-1,d=Infinity
    for(const p of spots){
      const distance=Math.hypot(x-p.x,y-p.y)
      const cost=distance-.22*p.size-p.z*1.4
      if(distance<Math.max(small?21:14,p.size+6)&&cost<d){best=p.i;d=cost}
    }
    return best
  }
  const points=new Map()
  let drag
  function xy(e){const rect=root.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
  const distance=()=>{const [a,b]=points.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
  function clearHover(){hover=-1;root.style.cursor='';request()}
  root.onpointerdown=e=>{
    const [x,y]=xy(e)
    root.setPointerCapture(e.pointerId);points.set(e.pointerId,[x,y])
    events.touch();target=null;clearHover()
    if(points.size===1)drag={x,y,yaw,pitch,id:pick(x,y)}
    if(points.size===2)drag={moved:true,zoom,d:distance()}
  }
  root.onpointermove=e=>{
    const [x,y]=xy(e)
    if(!points.has(e.pointerId)){
      if(e.pointerType==='mouse'){
        const i=pick(x,y)
        if(i!==hover){hover=i;root.style.cursor=i<0?'':'pointer';request()}
      }
      return
    }
    points.set(e.pointerId,[x,y])
    if(!drag)return
    if(points.size>1){zoom=clamp(drag.zoom*distance()/Math.max(1,drag.d),.68,2.1);request();return}
    if(!drag||drag.x===undefined)return
    if(Math.hypot(x-drag.x,y-drag.y)>5)drag.moved=true
    if(drag.moved){yaw=drag.yaw+(x-drag.x)*.007;pitch=clamp(drag.pitch-(y-drag.y)*.007,-1.54,1.54);request()}
  }
  root.onpointerup=e=>{
    points.delete(e.pointerId)
    if(drag&&!drag.moved&&drag.id>=0)events.choose(drag.id)
    if(!points.size)drag=null
  }
  root.onpointercancel=e=>{points.delete(e.pointerId);drag=null}
  root.onpointerleave=clearHover
  function scale(k){zoom=clamp(zoom*k,.68,2.1);request()}
  root.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))},{passive:false})
  document.addEventListener('visibilitychange',request)
  reduce.addEventListener('change',()=>{impulse=-10;request()})
  function useFallback(){
    drawGPU=null;failed=true
    $('kgEngine').textContent='3D';canvas.hidden=true;fallback.hidden=false;request()
  }
  return {
    start(){
      live=true;resize()
      if(!attempted){
        attempted=true
        webgpu(canvas,useFallback).then(g=>{
          if(!g||failed)return
          drawGPU=g;canvas.hidden=false;fallback.hidden=true
          $('kgEngine').textContent='WebGPU';request()
        }).catch(useFallback)
      }
      request()
    },
    stop(){live=false;cancelAnimationFrame(raf);raf=0;points.clear();drag=null;hover=-1},
    spin(v){spin=v;if(v)target=null;request()},
    trace(v){trace=v;request()},
    select(i,orient){
      selected=i;hover=-1;illuminate(i)
      if(orient){
        const [x,y,z]=xyz[i]
        const a=Math.atan2(-x,z)-yaw
        target={yaw:yaw+Math.atan2(Math.sin(a),Math.cos(a)),pitch:Math.atan2(-y,Math.hypot(x,z))}
      }
      request()
    },
    reset(){yaw=0;pitch=0;zoom=1;hover=-1;target=null;request()},resize,scale
  }
}
