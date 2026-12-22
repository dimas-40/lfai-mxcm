import {products} from './content.js?v=core61'
import {mountModels,models,pointModel} from './objects.js?v=core61'

const notes=[
 [['쌀떡과 양념의 배합','떡의 굵기와 양념 배합비를 정해 시제품별로 매운맛과 식감을 비교합니다.'],['조리 후의 탄력','가열 시간을 달리해 떡이 퍼지는 정도와 양념의 농도를 기록합니다.'],['소스 분리 포장','쌀떡과 소스를 따로 밀봉하고, 두 사람이 한 번에 조리할 분량으로 묶습니다.'],['자사몰 · 2인분 한 팩','한 팩씩 주문할 수 있도록 구성하고, 묶음 배송에 따른 단위당 배송비를 계산합니다.']],
 [['만두피와 소의 균형','만두피 두께와 한 알에 들어가는 소의 무게를 기록합니다. 시제품마다 두 값의 비율을 비교합니다.'],['쪄낸 뒤의 식감','찐 만두의 주름과 가장자리를 살펴봅니다. 피가 터진 수량과 조리 시간을 함께 기록합니다.'],['여섯 알씩 두 봉','한 봉에 여섯 알을 나눠 담고 밀봉 상태를 확인합니다. 운송 시험 뒤에는 피가 갈라진 수량을 셉니다.'],['오픈마켓 · 두 봉 한 묶음','판매 수수료와 배송비를 뺀 뒤 한 주문에서 얼마가 남는지 계산합니다. 한 묶음에 열두 개가 들어갑니다.']],
 [['소고기와 무의 비율','한 그릇에 담는 소고기와 무의 무게를 정하고 국물과 건더기의 비율을 맞춥니다.'],['다시 데운 국물의 맛','조리 직후와 재가열 후의 간을 비교하고 고기와 무의 식감이 유지되는지 확인합니다.'],['한 그릇씩 밀봉','한 팩당 내용량을 정하고 파우치를 밀봉합니다. 포장 가장자리와 접합부의 누수를 검사합니다.'],['오프라인 매장 · 1인분','매대 깊이와 진열 수량을 기준으로 포장 크기를 정하고 매장별 재고와 반품 수량을 대조합니다.']]
]
const labels=[['원재료',.114,.155,2],['조리',.898,.204,3],['포장',.118,.816,4],['판매',.883,.775,5]]
const names=['쌀떡볶이','손만두','소고기국']
const $=id=>document.getElementById(id)
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))

export function serve(){
 const root=$('tabletop'),canvas=$('porcelain'),orbit=$('orbit'),ctx=orbit.getContext('2d')
 const picks=$('picks'),pins=$('points'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let dish=1,yaw=-.14,tilt=.76,play=!reduce.matches,drag
 function update(){
  $('dishPlay').textContent=play?'Ⅱ':'▷'
  $('dishPlay').setAttribute('aria-label',play?'회전 정지':'회전 재생')
  pointModel(canvas,yaw,tilt,play)
 }
 function reset(){yaw=-.14;tilt=.76;update()}
 function select(i,focus=true){
  Array.from(pins.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const [heading,body]=notes[dish][i]
  $('narrative').innerHTML=`<small>0${i+1}　${labels[i][0]} <i></i> ${products[dish][0]}</small><h3>${heading}</h3><p>${body}</p>`
  $('dishMap').dataset.onto=labels[i][3]
  if(focus){yaw=[-.51,.44,-.37,.44][i];tilt=i<2?.94:.49;update()}
 }
 function choose(i){
  dish=i
  Array.from(picks.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  $('dishName').textContent=products[i][1]
  canvas.dataset.model=models[i]
  canvas.setAttribute('aria-label',names[i]+' 3D 모형. 드래그하거나 방향키로 회전하세요.')
  root.classList.add('rendered')
  mountModels(root)
  reset();select(0,false)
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
  if(e.button!==0)return
  drag=[e.clientX,e.clientY,yaw,tilt];canvas.setPointerCapture(e.pointerId);play=false;update()
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  yaw=drag[2]-(e.clientX-drag[0])*.017
  tilt=clamp(drag[3]+(e.clientY-drag[1])*.013,-1.4,1.5);update()
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault();play=false
  yaw+=({'ArrowLeft':.15,'ArrowRight':-.15}[e.key]||0)
  tilt+=({'ArrowUp':.12,'ArrowDown':-.12}[e.key]||0)
  update()
 }
 $('dishPlay').onclick=()=>{play=!play;update()}
 $('dishReset').onclick=reset
 new MutationObserver(()=>{$('dishEngine').textContent=canvas.dataset.engine+' 3D'}).observe(canvas,{attributeFilter:['data-engine']})
 $('dishHint').textContent='끌어서 회전 · 지점 선택'
 reduce.addEventListener('change',()=>{play=!reduce.matches;update()})
 document.querySelector('.goFood').addEventListener('click',()=>choose(1))
 choose(1)
 return choose
}
