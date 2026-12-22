import {catalog} from './catalog.js?v=core61'

// The visitor's words never leave the page. Only a public SKU can cross a route.
export const won=n=>n.toLocaleString('ko-KR')+'원'
export function remember(sku){
 if(catalog.some(p=>p.sku===sku))try{sessionStorage.setItem('mxcm:last',sku)}catch{}
}
export function recent(){
 try{return catalog.find(p=>p.sku===sessionStorage.getItem('mxcm:last')&&p.available)}catch{}
}
export function recommend(query,qty=[],list=catalog){
 const q=query.normalize('NFKC').replace(/\s/g,'').toLowerCase()
 const active=list.map((p,i)=>({...p,i})).filter(p=>p.available)
 const matches=active.filter(p=>[p.short,p.name,p.sku].some(k=>q.includes(k.toLowerCase().replace(/\s/g,''))))
 const budget=q.replace(/(^|[^\d.])(?:일)?만원/,(_,prefix)=>prefix+'1만원').match(/(\d+(?:\.\d+)?)만(?:원)?|(\d+)천원|([\d,]+)원/)
 const max=budget?(budget[1]?+budget[1]*10000:budget[2]?+budget[2]*1000:Number(budget[3].replaceAll(',',''))):Infinity
 const within=active.filter(p=>p.price<=max)
 const choose=(p,why)=>({p,why})
 const pick=(model,why)=>within.filter(p=>p.model===model).slice(0,1).map(p=>choose(p,why))
 const fromBag=active.filter(p=>qty[p.i])
 if(/알레르|원산지|유통기한|품절|재고|배송비|환불|반품|언제도착|영양|칼로리|보관/.test(q))
  return {text:'판매처에서 최신 상품 표시와 배송·반품 조건을 확인해 주세요.',choices:matches.map(p=>choose(p,'판매처 확인'))}
 if(/비교|차이|전체|모두/.test(q)||matches.length>1)
  return {text:'한 팩 또는 한 봉 기준입니다. 판매처에서 배송비도 비교하세요.',choices:within.filter(p=>matches.length<2||matches.some(m=>m.sku===p.sku)).map(p=>choose(p,p.intro))}
 let choices=[]
 if(/같이|곁들|궁합|조합|어울/.test(q)){
  const picked=matches.length?matches:fromBag
  const first=picked[0]?.model
  const extra=first==='rice'?'mandu':first==='mandu'?'rice':null
  choices=extra?pick(extra,extra==='rice'?'만두와 함께 먹기 좋은 매콤한 쌀떡볶이예요.':'매콤한 떡볶이에 곁들이기 좋은 손만두예요.'):[...pick('rice','두 사람이 나눠 먹는 한 팩'),...pick('mandu','한 알씩 곁들이는 손만두')]
 }else if(matches.length)choices=matches.filter(p=>p.price<=max).map(p=>choose(p,p.intro))
 else if(/혼|한명|1인|국물|국밥|따뜻|소고기|국$/.test(q))choices=pick('soup','한 팩씩 데워 먹는 1인분 메뉴예요.')
 else if(/둘|2인|두명|떡|매콤|매운/.test(q))choices=pick('rice','쌀떡과 소스를 분리 포장한 2인분이에요.')
 else if(/만두|간식|여섯/.test(q))choices=pick('mandu','한 봉에 여섯 알씩 담은 손만두예요.')
 else if(/저렴|제일싼|가성비|추천|뭐먹/.test(q)||Number.isFinite(max))
  choices=[...within].sort((a,b)=>a.price-b.price).slice(0,Number.isFinite(max)?3:1).map(p=>choose(p,p.intro))
 return {text:choices.length?'이 메뉴는 어떠세요?':Number.isFinite(max)?'그 예산에 맞는 메뉴가 없어요.':'혼밥, 두 사람, 간식, 가격 비교처럼 물어보세요.',choices}
}
