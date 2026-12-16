import {products} from './content.js'
import {geometry,textureFor,renderer} from './porcelain.js'

const notes=[
 [['쌀떡과 양념의 배합','떡의 굵기와 양념 배합비를 정해 시제품별로 매운맛과 식감을 비교합니다.'],['조리 후의 탄력','가열 시간을 달리해 떡이 퍼지는 정도와 양념의 농도를 기록합니다.'],['소스 분리 포장','쌀떡과 소스를 따로 밀봉하고, 두 사람이 한 번에 조리할 분량으로 묶습니다.'],['자사몰 · 2인분 한 팩','한 팩씩 주문할 수 있도록 구성하고, 묶음 배송에 따른 단위당 배송비를 계산합니다.']],
 [['만두피와 소의 균형','만두피 두께와 한 알에 들어가는 소의 무게를 기록합니다. 시제품마다 두 값의 비율을 비교합니다.'],['쪄낸 뒤의 식감','찐 만두의 주름과 가장자리를 살펴봅니다. 피가 터진 수량과 조리 시간을 함께 기록합니다.'],['여섯 알씩 두 봉','한 봉에 여섯 알을 나눠 담고 밀봉 상태를 확인합니다. 운송 시험 뒤에는 피가 갈라진 수량을 셉니다.'],['오픈마켓 · 두 봉 한 묶음','판매 수수료와 배송비를 뺀 뒤 한 주문에서 얼마가 남는지 계산합니다. 주문 실습에서 열 묶음의 정산을 확인하세요.']],
 [['소고기와 무의 비율','한 그릇에 담는 소고기와 무의 무게를 정하고 국물과 건더기의 비율을 맞춥니다.'],['다시 데운 국물의 맛','조리 직후와 재가열 후의 간을 비교하고 고기와 무의 식감이 유지되는지 확인합니다.'],['한 그릇씩 밀봉','한 팩당 내용량을 정하고 파우치를 밀봉합니다. 포장 가장자리와 접합부의 누수를 검사합니다.'],['오프라인 매장 · 1인분','매대 깊이와 진열 수량을 기준으로 포장 크기를 정하고 매장별 재고와 반품 수량을 대조합니다.']]
]
// References on each dish in object space. Two screen coordinates locate each label.
const anchors=[
 [[-.33,.04,-.33],[.39,.03,-.11],[-.28,.03,.38],[.52,0,.36]],
 [[-.48,.13,-.065],[.46,.13,-.063],[-.30,.137,.46],[.32,.14,.47]],
 [[-.22,.036,-.12],[.20,.11,-.08],[-.47,0,.34],[.46,.03,.41]]
]
const labels=[['원재료',.114,.155,2],['조리',.898,.204,3],['포장',.118,.816,4],['판매',.883,.775,5]]
const names=['쌀떡볶이','손만두','소고기국']
const $=id=>document.getElementById(id)
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))

export function serve(){
 const root=$('tabletop'),canvas=$('porcelain'),orbit=$('orbit'),ctx=orbit.getContext('2d')
 const picks=$('picks'),pins=$('points'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let gl,started=false,visible=false,raf=0,last=0,elapsed=0,play=!reduce.matches,drag
 let dish=1,node=0,mesh,yaw=0,tilt=1,goal=0,pitch=1,drawn=false,lightX=-.52,lightY=.58
 const cache=new Map()
 const refresh=()=>{if(visible&&!raf&&!document.hidden&&!document.querySelector('dialog[open]'))raf=requestAnimationFrame(frame)}
 function toggle(on){
  play=on
  $('dishPlay').textContent=on?'Ⅱ':'▷'
  $('dishPlay').setAttribute('aria-label',on?'접시 움직임 멈춤':'접시 자동 회전 시작')
  refresh()
 }
 function select(i,focus=true){
  node=i
  Array.from(pins.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const [heading,body]=notes[dish][i]
  $('narrative').innerHTML=`<small>0${i+1}　${labels[i][0]} <i></i> ${products[dish][0]}</small><h3>${heading}</h3><p>${body}</p>`
  $('dishMap').dataset.onto=labels[i][3]
  if(focus&&drawn){
   const [x,,z]=anchors[dish][i]
   goal=Math.atan2(x,z)*.34
   pitch=.82
   if(reduce.matches){yaw=goal;tilt=pitch}
   elapsed=0
  }
  refresh()
 }
 function reset(){
  goal=0;pitch=mesh.rad;elapsed=0
  lightX=-.52;lightY=.58
  if(reduce.matches){yaw=goal;tilt=pitch}
  refresh()
 }
 function fallback(){
  gl=null;drawn=false;toggle(false)
  root.classList.remove('rendered')
  $('dishEngine').textContent='메뉴 사진'
  $('dishHint').textContent='사진 위 지점을 선택하세요'
  $('dishPlay').hidden=$('dishReset').hidden=true
  canvas.tabIndex=-1
  refresh()
 }
 async function choose(i){
  dish=i;drawn=false
  Array.from(picks.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  $('dishName').textContent=products[i][1]
  canvas.setAttribute('aria-label',names[i]+' 입체 모형. 드래그하거나 방향키로 돌려보세요.')
  root.classList.remove('rendered')
  root.style.setProperty('--dish','url("'+new URL(textureFor(i),document.baseURI).href+'")')
  if(!cache.has(i))cache.set(i,geometry(i))
  mesh=cache.get(i)
  reset();yaw=0;tilt=pitch;select(0,false)
  if(!gl)return
  const img=new Image()
  img.src=textureFor(i)
  try{
   await img.decode()
   if(i!==dish||!gl)return
   gl.load(img,mesh)
   drawn=true
   $('dishEngine').textContent=gl.engine+' 3D'
   $('dishHint').textContent='끌어서 회전 · 지점 선택'
   refresh()
  }catch{if(i===dish)fallback()}
 }
 async function init(){
  started=true
  try{gl=await renderer(canvas,fallback)}catch{}
  if(!gl){fallback();return}
  choose(dish)
 }
 function frame(time){
  raf=0
  if(!visible||document.hidden||document.querySelector('dialog[open]'))return
  if(time-last<32){refresh();return}
  const dt=Math.min((time-last)/1000,.08);last=time
  const w=canvas.clientWidth,px=Math.min(1280,Math.round(w*devicePixelRatio))
  if(!w||!mesh)return
  if(play&&drawn&&!drag)elapsed+=dt
  const ease=drag||reduce.matches?1:1-Math.exp(-dt*6.4)
  yaw+=(goal-yaw)*ease;tilt+=(pitch-tilt)*ease
  const y=drawn?yaw+.26*Math.sin(.63*elapsed):0,t=drawn?tilt-.14*Math.sin(.78*elapsed):mesh.rad
  const c=Math.cos(y),s=Math.sin(y),u=Math.cos(t),v=Math.sin(t),scale=.742
  if(drawn){
   if(gl.paint(px,new Float32Array([c,s,u,v,...mesh.base,scale,lightX,lightY,1,0]))===false){
    refresh();return
   }
   root.classList.add('rendered')
  }
  if(orbit.width!==px)orbit.width=orbit.height=px
  ctx.setTransform(px/w,0,0,px/w,0,0)
  ctx.clearRect(0,0,w,w)
  function project(x,h,z){
   const a=c*x-s*z,b=s*x+c*z
   return [w*.5*(1+scale*a),w*.5*(1-scale*(u*h-v*b)),v*h+u*b]
  }
  function dot(x,y,r,fill,stroke){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
  }
  for(let j=0;j<3;j++){
   const radius=1.155+j*.054
   const path=a=>project(radius*Math.cos(a),.05+(j===0?0:.40*Math.sin(a*1.0+j*2.27)),radius*Math.sin(a))
   ctx.lineWidth=j===0?1.3:.85
   ctx.setLineDash(j===1?[2,5]:[])
   ctx.strokeStyle=['#ffdf998e','#c6ffe2ad','#ebcf8266'][j]
   ctx.beginPath()
   for(let k=0;k<=144;k++){
    const [x,y,z]=path(k*Math.PI/72)
    if(z<0&&Math.hypot(x/w-.5,y/w-.5)<.374)ctx.moveTo(x,y)
    else ctx.lineTo(x,y)
   }
   ctx.stroke();ctx.setLineDash([])
   for(let k=0;k<6;k++){
    const [x,y,z]=path((k+1)*Math.PI/3+elapsed*(j===1?-.32:.22)+j)
    if(z<0&&Math.hypot(x/w-.5,y/w-.5)<.374)continue
    const r=k===1?4:2
    dot(x,y,2.6*r,'#f7d69624');dot(x,y,r,j===1?'#97efe1':'#ffe0aa')
   }
  }
  labels.forEach(([,a,b],i)=>{
   const [x,y]=project(...anchors[dish][i]),active=i===node,X=a*w,Y=b*w
   const tint=active?'#ffdb8c':'#fff7d9'
   const bendX=X+(x-X)*.53
   ctx.lineWidth=active?2:1.35
   ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(bendX,y);ctx.lineTo(x,y)
   ctx.shadowColor='#10221b';ctx.shadowBlur=4
   ctx.strokeStyle=tint;ctx.stroke()
   dot(x,y,active?10:7,'#16372cba',tint)
   dot(x,y,active?4.6:3.1,tint)
   ctx.shadowBlur=0
   if(active)dot(x,y,15+3*Math.sin(elapsed*2.6),null,'#ffde9488')
   const target=pins.children[i].lastElementChild
   target.style.transform=`translate(${x-X}px,${y-Y}px)`
  })
  if((play&&drawn)||Math.abs(yaw-goal)+Math.abs(tilt-pitch)>.0005)refresh()
 }

 for(const [i,name] of names.entries()){
  const b=document.createElement('button')
  b.textContent=name;b.onclick=()=>choose(i)
  picks.append(b)
 }
 for(const [i,[name,x,y]] of labels.entries()){
  const b=document.createElement('button')
  b.innerHTML=`<span>${name}</span><i aria-hidden="true"></i>`
  b.style.left=x*100+'%';b.style.top=y*100+'%'
  b.onclick=()=>select(i)
  pins.append(b)
 }
 canvas.onpointerdown=e=>{
  if(!drawn||!e.isPrimary)return
  canvas.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY,yaw+.26*Math.sin(.63*elapsed),tilt-.14*Math.sin(.78*elapsed)]
  elapsed=0;goal=yaw=drag[2];pitch=tilt=drag[3]
  toggle(false)
 }
 canvas.onpointermove=e=>{
  if(!drawn||!e.isPrimary)return
  const r=canvas.getBoundingClientRect()
  lightX=(e.clientX-r.left)/r.width*1.6-.8
  lightY=.96-(e.clientY-r.top)/r.height
  if(drag){
   goal=drag[2]-(e.clientX-drag[0])*5/r.width
   pitch=clamp(drag[3]+(e.clientY-drag[1])*2/r.height,.49,1.5)
  }
  refresh()
 }
 canvas.onlostpointercapture=()=>{drag=null;refresh()}
 canvas.onkeydown=e=>{
  if(!drawn||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return
  e.preventDefault();toggle(false);elapsed=0
  if(e.key==='Home'){reset();return}
  goal+=e.key==='ArrowLeft'?.24:e.key==='ArrowRight'?-.24:0
  pitch=clamp(pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0),.49,1.5)
  refresh()
 }
 $('dishPlay').onclick=()=>toggle(!play)
 $('dishReset').onclick=()=>{toggle(false);reset()}
 document.querySelector('.goFood').addEventListener('click',()=>choose(1))
 new ResizeObserver(refresh).observe(root)
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible&&!started)init()
  refresh()
 }).observe(root)
 document.addEventListener('visibilitychange',refresh)
 document.addEventListener('close',refresh,true)
 reduce.addEventListener('change',()=>toggle(!reduce.matches))
 toggle(play);choose(1)
 return choose
}
