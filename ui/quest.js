import {steps,products} from './content.js'
import {orders,packCounts} from './packing.js'
import {mount} from './gpu.js'

const $=id=>document.getElementById(id)
const icons=['shop','plan','box','bag','van']
const svg=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`
const button=(action,text,primary=false)=>`<button data-action="${action}" class="${primary?'next':'choice'}">${text}</button>`
const previewButton='<button class="choice" data-show>'+svg('tune')+'장터 공연</button>'
const go=(action,text)=>button(action,text+svg('arrow'),true)

export function explore(){
 const scene=$('scene'), talk=$('talk'), sound=$('soundBtn')
 let audio, play=false, stage=-1, menu=0, preview=-1, counts=packCounts
 new ResizeObserver(()=>{
  $('business').style.setProperty('--talk-height',talk.parentElement.offsetHeight+'px')
 }).observe(talk.parentElement)
 const pins=steps.map(([title],i)=>{
  const pin=document.createElement('button')
  pin.innerHTML=svg(icons[i])+'<span>'+title+'</span>'
  pin.setAttribute('aria-label',title+' 단계')
  $('markers').append(pin)
  return pin
 })
 $('stamps').innerHTML=icons.map(name=>`<i>${svg(name)}</i>`).join('')
 function ring(correct=true){
  if(!play)return
  for(const [i,hz] of (correct?[523,659,784]:[392,330]).entries()){
   const at=audio.currentTime+i*.075,osc=audio.createOscillator(),vol=audio.createGain()
   osc.frequency.value=hz
   osc.connect(vol).connect(audio.destination)
   vol.gain.setValueAtTime(.055,at)
   vol.gain.exponentialRampToValueAtTime(.0001,at+.26)
   osc.start(at);osc.stop(at+.28)
  }
 }
 sound.hidden=!window.AudioContext
 sound.onclick=()=>{
  audio??=new AudioContext()
  audio.resume()
  play=!play
  sound.innerHTML=svg(play?'sound':'mute')
  sound.setAttribute('aria-pressed',String(play))
  sound.title=play?'효과음 끄기':'효과음 켜기'
  ring()
 }
 function say(label,title,hint,actions){
  talk.innerHTML=`<div class="line"><strong>${label}</strong><h2>${title}</h2><p>${hint}</p></div><div class="answers">${actions}</div>`
 }
 function puzzle(){
  const o=orders[menu], n=counts[menu], subject=o.pack==='팩'?'팩이':'봉이'
  const questions=[
   null,
   [`${o.name} ${o.amount}${o.unit}, 몇 ${subject} 필요할까요?`,`한 ${o.pack}에 ${o.size}${o.unit}씩 담아요.`,
    [n-1,n,n+1].map(k=>k+o.pack),1,`${o.amount}${o.unit}을 ${o.size}${o.unit}씩 나눠 보세요.`],
   ['어느 생산분을 쓸까요?',`검수를 마친 ${o.name} ${n}${subject} 필요해요.`,
    [`검수 완료 ${n}${o.pack}`,`검수 대기 ${n+1}${o.pack}`],0,'검수 대기 중인 물건은 판매할 수 없어요.'],
   ['어디에서 주문이 들어왔을까요?',products[menu][4]+' 주문을 찾아보세요.',
    ['자사몰','오픈마켓','오프라인'],menu,'주문서에 적힌 판매처를 다시 확인해 주세요.'],
   ['마지막으로 배송차를 출발시켜요!','발송 뒤에도 배송 경로를 확인할 수 있어야 해요.',
    ['바로 출발','운송장 등록'],1,'배송을 추적하려면 운송장 번호가 필요해요.']
  ]
  return questions[stage]
 }
 function draw(){
  const done=Math.max(0,stage), active=preview>=0?preview:Math.max(0,stage)
  $('score').textContent=done+' / 5'
  pins.forEach((pin,i)=>{
   pin.setAttribute('aria-pressed',String(i===active))
   $('stamps').children[i].classList.toggle('earned',i<done)
  })
  const next=stage<0?'탐험 시작':stage===5?'결과 보기':'미션 계속'
  if(preview>=0){
   const [name,title,body,node]=steps[preview]
   say('장터 안내 · '+name,title,body,`<button class="choice" data-onto="${node}">관계 보기</button>`+go('resume',next))
  }else if(stage<0){
   say('장터지기 호야','어서 와요, 맥스 장터에!','메뉴를 고르고 배송까지, 도장 다섯 개를 모아 보세요.',previewButton+go('resume','탐험 시작'))
  }else if(stage===0){
   say('01 · 발굴','어떤 메뉴를 보낼까요?','오늘의 주문을 골라 주세요.',orders.map((o,i)=>button(i,`<img src="assets/${o.image}.webp" alt="">${o.name}`)).join(''))
  }else if(stage===5){
   const o=orders[menu]
   say('장터지기 호야 · 5 / 5','배송 완료! 장터 도장을 다 모았어요.',`${o.name} ${counts[menu]}${o.pack}이 무사히 도착했어요.`,
    previewButton+go('replay','다시 하기'))
  }else{
   const [title,hint,choices]=puzzle()
   say(`0${stage+1} · ${steps[stage][0]}`,title,hint,choices.map((s,i)=>button(i,s)).join(''))
  }
  scene.dispatchEvent(preview>=0||stage>0&&stage<5?
   new CustomEvent('frame-stage',{detail:preview>=0?preview:stage}):new Event('overview'))
 }
 function inspect(i){
  if(i===0&&stage<0)stage=0
  preview=i===stage||i===preview?-1:i
  draw()
 }
 talk.addEventListener('click',e=>{
  const target=e.target.closest('[data-action]')
  if(!target)return
  const action=target.dataset.action
  if(action==='resume'||action==='replay'){
   preview=-1
   if(stage<0||action==='replay')stage=0
  }else{
   if(stage===0)menu=Number(action)
   else if(Number(action)!==puzzle()[3]){
    talk.querySelector('p').textContent=puzzle()[4]
    target.classList.add('wrong')
    ring(false)
    return
   }
   stage++
  }
  ring()
  draw()
  if(!e.detail)talk.querySelector('button')?.focus()
 })
 scene.addEventListener('packing',e=>{counts=e.detail})
 mount(scene,pins,inspect)
 draw()
 return inspect
}
