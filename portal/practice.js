// The static site uses this local projection. The installed portal always calls /api/simulation.
export const baseline={qty:10,price:12900,cost:7800,approved:129000,stock:20,packed:1,tracking:1042,freight:3300,days:1,received:1,rate:1000,statement:116100,paid:116100,reserve:3,cap:5000,deadline:2,maxrate:1200,margin:15}
export const fields={
 qty:['주문 수량 (팩)',1,10000],price:['팩당 판매가 (원)',1,1000000],cost:['팩당 원가 (원)',1,1000000],
 approved:['결제 승인액 (원)'],stock:['보유 재고 (팩)',0,100000],packed:['보냉 검수',0,1],tracking:['모의 운송장 번호',1,99999999],freight:['배송비 (원)'],
 days:['배송 소요일',0,365],received:['인도 확인',0,1],rate:['판매 수수료율 (%)',0,10000],
 statement:['판매처 정산서 금액 (원)'],paid:['통장 입금액 (원)'],
 reserve:['최소 잔여 재고 (팩)',0,100000],cap:['배송비 상한 (원)'],deadline:['배송 기한 (일)',0,365],maxrate:['수수료율 상한 (%)',0,10000],margin:['최소 공헌이익률 (%)',0,100]
}
export const flow=[
 ['주문 접수','판매 담당','오픈마켓 주문을 접수하고 메뉴, 수량, 판매가와 상품 원가를 확인합니다.','주문 수량·단가·원가 필수',['qty','price','cost'],'CH-05'],
 ['결제 확인','판매 담당','판매처가 승인한 결제액과 주문 원장을 대조합니다. 대금은 아직 판매처에 있습니다.','승인액과 주문액 일치',['approved'],'C-07'],
 ['재고 배정','물류 담당','먼저 입고한 생산분부터 주문 수량을 예약합니다. 실물은 창고에 남습니다.','배정 후 최소 재고 확보',['stock','reserve'],'P-03'],
 ['검수·출고','출고 담당','보냉 상태와 운송장 번호를 확인합니다. 재고를 운송 중으로 옮기고 배송비를 기록합니다.','검수 통과 · 운송장 필수 · 배송비 상한',['packed','tracking','freight','cap'],'PK-04'],
 ['인도 완료','배송 담당','인도 증빙을 확인하고 상품 매출과 매출원가를 인식합니다. 아직 현금이 들어오지 않은 상태입니다.','인도 확인 · 배송 기한 이내',['received','days','deadline'],'L-06'],
 ['정산 대조','정산 담당','주문액에서 판매 수수료를 뺀 금액과 판매처 정산서를 대조합니다.','수수료율 상한 · 정산 예정액 일치',['rate','statement','maxrate'],'G-44'],
 ['입금·마감','회계 담당','통장 입금액과 판매처 미수금을 대조하고 주문 단위의 이익을 검토합니다.','입금액 일치 · 최소 공헌이익률 충족',['paid','margin'],'C-43']
]
export function local(v){
 const {qty:q,price,cost,stock,freight}=v
 const gross=q*price,goods=q*cost,fee=Math.floor((gross*v.rate+5000)/10000),net=gross-fee,profit=net-goods-freight
 const tests=[true,v.approved===gross,stock-q>=v.reserve,v.packed===1&&freight<=v.cap,v.received===1&&v.days<=v.deadline,v.rate<=v.maxrate&&v.statement===net,v.paid===net&&profit*100>=gross*v.margin]
 const journal=[[],[],[],[['운송 중 재고','상품 재고',goods],['배송비','미지급금',freight]],[['판매처 미수금','상품 매출',gross],['매출원가','운송 중 재고',goods]],[['판매 수수료','판매처 미수금',fee]],[['보통예금','판매처 미수금',net]]]
 let stop=7
 const frames=flow.map((row,i)=>{
   const missing=row[4].filter(k=>v[k]==null)
   if(i<stop&&(missing.length||!tests[i]))stop=i
   const j=Math.min(i,stop-1)
   return {missing,stage:i<stop?'pass':i===stop?'hold':'wait',entries:i<stop?journal[i].filter(r=>r[2]):[],
    available:stock==null?null:stock-(j>=2?q:0),reserved:j===2?q:0,transit:j===3?q:0,delivered:j>=4?q:0,
    receivable:j<4||j===6?0:j===4?gross:net,cash:j===6?net:0}
 })
 return {values:v,stop,frames,gross,goods,fee,net,profit}
}
