import {steps} from './content.js?v=core61'
import {article} from '../parcel/shop.js?v=world62'
import {packCounts} from '../parcel/packing.js?v=core61'

const $=id=>document.getElementById(id)
const choices=[
 ['점주와 무엇부터 정할까요?', ['상호 사용과 공급 조건','광고 게시 일정'],0,'점포 이름과 조리법의 사용 범위를 점주와 먼저 합의해야 합니다.'],
 ['주문 수량을 맞추려면 몇 팩이 필요할까요?',[],1,'주문 수량을 한 팩의 양으로 나눠 보세요.'],
 ['포장이 끝났습니다. 어떤 기록을 남길까요?',['총 판매 금액','생산 번호와 입고 수량'],1,'어느 생산분이 출고됐는지 나중에 찾을 수 있어야 합니다.'],
 ['새벽배송 주문이 들어왔어요. 먼저 할 일은?',['배송 권역과 가용 재고 확인','주문을 배송 완료로 표시'],0,'주문을 보낼 수 있는지 확인한 뒤 해당 생산분의 재고를 배정합니다.'],
 ['송장 번호가 비었습니다. 어떻게 할까요?',['담당자 확인 후 번호를 채우고 출고','그대로 출고하고 정산'],0,'송장이 없으면 배송 상태를 확인하기 어렵습니다. 번호를 확인하고 진행하세요.']
]
export function mission(select,shop){
 const box=$('mission'),title=$('taskTitle'),hint=$('taskHint'),actions=$('taskOptions')
 let index=-1,sku=-1,retries=0
 function offset(){
  box.scrollIntoView({block:'center',behavior:'instant'})
  title.focus({preventScroll:true})
 }
 function action(label,fn){
  const el=document.createElement('button')
  el.type='button';el.textContent=label;el.onclick=fn
  actions.append(el)
 }
 function render(){
  actions.replaceChildren();hint.textContent=''
  $('taskRestart').hidden=index<0
  const product=article[sku],count=packCounts[sku]
  if(index<0){
   $('taskPhase').textContent='출고 게임'
   title.textContent='오늘 보낼 상품을 골라 주세요.'
   for(const [i,p] of article.entries())action(p.name,()=>{sku=i;index=0;render()})
  }else if(index===steps.length){
   $('taskPhase').textContent='5 / 5　·　출고 완료'
   title.textContent=product.name+' '+count+product.pack+' 출고 성공'
   hint.textContent='다시 시도한 횟수 '+retries+'회 · 가상 출고입니다. 상품을 열어 장바구니에 담을 수 있어요.'
   action('상품 보기',()=>shop.detail(sku))
   if(sku===1)action('광고 만들기',()=>location.assign('parcel/?start=studio'))
  }else{
   select(index)
   $('taskPhase').textContent=(index+1)+' / 5　'+steps[index][0]+'　·　'+product.name
   const [prompt,labels,right,why]=choices[index]
   title.textContent=index===1?product.amount+product.unit+' 주문, 한 '+product.pack+'에 '+product.size+product.unit+'입니다. 몇 '+product.pack+'일까요?':prompt
   const options=index===1?[(count-1)+product.pack,count+product.pack]:labels
   for(const [i,label] of options.entries())action(label,()=>{
    if(i!==right){
     retries++
     hint.textContent='다시 골라 보세요. '+(index===1?product.size+product.unit+'씩 나누면 '+(count-1)+product.pack+'으로는 '+product.size+product.unit+'이 부족합니다.':why)
     return
    }
    index++;render()
   })
  }
  offset()
 }
 function start(){
  box.hidden=false;index=-1;sku=-1;retries=0;render()
 }
 $('taskStart').onclick=start
 $('taskRestart').onclick=start
 $('taskClose').onclick=()=>{box.hidden=true;$('taskStart').focus()}
 const visit=()=>{if(location.hash==='#mission')start()}
 addEventListener('hashchange',visit)
 visit()
}
