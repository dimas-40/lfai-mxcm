import {mountSeal} from '../ui/brand3d.js?v=street60'
import {navigation,currentArea} from '../ui/navigation.js?v=street60'
import {mountShop} from './shop.js?v=world62'
import {presenter} from './host.js?v=core61'
import {paintSky} from './sky.js?v=street60'
import {orders,packCounts} from './packing.js?v=core61'

const $=id=>document.getElementById(id)
const order=orders[1], total=packCounts[1]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Old keeper invitations now open the original Parksy actor.
const invite=/^#open\/(delivery|popup)\/(parksy|dumpling|keeper)$/.exec(location.hash)
let route=invite?.[1]||'delivery', actor=invite?.[2]==='dumpling'?'dumpling':'parksy', state='gift',filled=0
let staticFilm=false,playing=false,automatic=false,autoTimer,muted=true,sound,paused=reduced.matches
let waitingForActor=0,camera,still=false,clock=0,elapsed=0,animation=0,shot='',lastBeat=-1
const sky=$('dusk'),world=$('world'),body=document.body
const host=presenter()
mountSeal($('endSeal'))
const shop=mountShop(overlay,()=>{automatic=false;busy=false;clearTimeout(advance);clearTimeout(arrival);go('choose')})
navigation(shop,overlay)
const character=()=>actor==='parksy'?'MC 맥스':'만두 대장'
const channel=()=>route==='delivery'?'새벽배송':'백화점 팝업'
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const btn=(doIt,title,style='primary')=>'<button class="'+style+'" data-do="'+doIt+'">'+title+'</button>'
const link=(to,title)=>'<a href="'+to+'">'+title+' ↗</a>'
const more=(action,title)=>btn(action,title,'bare')
const next=title=>title+' '+icon('arrow')
const scenes={gift:0,town:1,kitchen:2,choose:3,cast:4,film:4,end:5}
function changeView(name){
 shot=name
 camera?.scene(name,{route,actor})
}
function say(message){$('notice').textContent=message}
function note(n,delay=0,hold=.5){
 if(!sound||muted||document.hidden)return
 const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+delay
 o.type='sine';o.frequency.value=220*Math.pow(2,n/12)
 g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(.094,t+.015)
 g.gain.exponentialRampToValueAtTime(.00001,t+hold)
 o.connect(g);g.connect(sound.destination);o.start(t);o.stop(t+hold+.02)
}
function chime(){
 for(const [i,n] of [5,10,12,17].entries())note(n,i*.125,.81)
}
$('soundBtn').onclick=()=>{
 if(!window.AudioContext)return
 sound??=new AudioContext()
 muted=!muted
 if(!muted){sound.resume();chime()}
 if(!playing)host.show(state,route,muted?null:sound,true)
 $('soundBtn').setAttribute('aria-pressed',String(!muted))
 $('soundBtn').innerHTML=icon(muted?'muted':'sound')
}
if(!window.AudioContext)$('soundBtn').hidden=true
$('mc').onclick=()=>{
 if(muted&&window.AudioContext){$('soundBtn').click();return}
 if(host.active()){host.close();return}
 host.show(state==='end'?'dance':state,route,sound,true)
}
function motion(){
 body.classList.toggle('paused',paused)
 $('movement').setAttribute('aria-pressed',String(!paused))
 $('movement').setAttribute('aria-label',paused?'움직임 재생':'움직임 정지')
 $('movement').querySelector('i').textContent=paused?'▶':'Ⅱ'
 camera?.pause(paused);host.pause(paused)
}
$('movement').onclick=()=>{paused=!paused;motion();if(playing){clock=performance.now();updateFilm()}}
motion()
function overlay(){
 const visible=document.hidden||!!document.querySelector('dialog[open]')
 camera?.suspend(visible);host.suspend(visible)
 if(visible){clearTimeout(autoTimer);cancelAnimationFrame(animation)}
 else if(pending){const next=pending;pending=null;next()}
 else if(playing){clock=performance.now();updateFilm()}
 else schedule()
}
document.addEventListener('visibilitychange',overlay)
for(const [trigger,name,close] of [['give','invite','dismiss']]){
 const dialog=$(name)
 if($(trigger))$(trigger).onclick=()=>{dialog.showModal();overlay()}
 $(close).onclick=()=>dialog.close()
 dialog.onclose=overlay
}
function show(title,headline,desc,actions,links,view){
 $('chapter').textContent=title;$('headline').innerHTML=headline
 $('body').innerHTML=desc
 $('choices').innerHTML=actions
 $('links').innerHTML=links+(automatic?more('stop','자동 관람 중지'):'')
 world.setAttribute('aria-label',title+'. 드래그하거나 방향키로 회전. '+({gift:'Enter로 상자 열기',town:'Enter로 찜기 열기',kitchen:'Enter로 여섯 개 담기'}[state]||''))
 for(const [i,li] of [...$('steps').children].entries()){
  if(i===scenes[state])li.setAttribute('aria-current','step')
  else li.removeAttribute('aria-current')
 }
 $('again').hidden=$('steps').hidden=state==='gift'
 $('motto').hidden=state!=='gift'
 $('story').classList.toggle('playing',playing)
 $('captions').hidden=!playing
 body.dataset.scene=state
 $('endSeal').hidden=state!=='end'
 if(view)changeView(view)
}
function schedule(){
 clearTimeout(autoTimer)
 if(!automatic||playing||document.hidden||document.querySelector('dialog[open]'))return
 const cmd={town:'cook',kitchen:'fill',choose:'delivery',cast:'parksy'}[state]
 if(cmd)autoTimer=setTimeout(()=>act(cmd,true),state==='town'?4700:state==='kitchen'?(filled?1500:3200):4300)
}
function go(page){
 clearTimeout(arrival)
 cancelAnimationFrame(animation);clearTimeout(autoTimer);say('')
 state=page;playing=page==='film'
 currentArea(['choose','cast','film','end'].includes(page)?'studio':'game')
 if(page==='cast'||page==='choose'||(page==='gift'&&invite&&actor==='parksy'))host.prime()
 host.feature(playing&&actor==='parksy')
 const sent=invite&&state==='gift'&&!history.state?.reset
 switch(page){
  case 'gift':
   filled=0;automatic=false
   show(sent?'나에게 도착한 장터 초대장':'첫 번째 이야기　·　손만두 열두 개',
    sent?'당신에게 온<br><em>시장 한 상자.</em>':'상자를 열면<br><em>시장</em>이 열립니다.',
    sent?character()+'의 공연이 담겼어요.<br>상자를 열어 '+channel()+' 이야기를 만나보세요.':'전통시장의 맛을, 문 앞까지.<br>손만두 열두 개가 도착할 곳을 직접 정해 보세요.',
    btn(sent?'unwrap':'open',icon('present')+next('상자 열기')),sent?more('reset','내 이야기 만들기'):more('auto','자동으로 보기')+more('shop','바로 장보기'),'gift')
   break
  case 'town':
   show('01　·　메뉴 발굴','오늘의 주인공은<br><em>시장 손만두.</em>',
    '전통시장 점주와 함께 집에서도 같은 맛을 낼 수 있는 메뉴를 찾습니다. 오늘은 손만두 열두 개를 준비합니다.',
    btn('cook',next('찜기 열기')),link('../company.html#b1','점포와 일하는 법'),'town')
   break
  case 'kitchen':
   show('02　·　포장　　'+filled*order.size+' / '+order.amount+'개',filled?'한 봉 더 담으면<br><em>열두 개.</em>':'여섯 개씩<br><em>두 봉지.</em>',
    '한 봉지에 여섯 개가 들어갑니다. 찜기를 눌러 검수가 끝난 손만두를 담아 보세요.',
    btn('fill',next(filled?'나머지 여섯 개 담기':'여섯 개 담기')),link('../company.html#b2','생산과 품질관리'),filled?null:'kitchen')
   break
  case 'choose':
   show(directEntry==='studio'?'광고 스튜디오　·　판매 채널':'03　·　판매 채널','이 만두를<br><em>어디로</em> 보낼까요?',
    '집으로 보낼 때는 보냉과 도착 시간을, 매장에서 팔 때는 진열과 시식 동선을 먼저 정합니다.',
    btn('delivery','새벽배송')+btn('popup','백화점 팝업','secondary'),link('../company.html#channel','판매 채널 네 곳 보기'),'town')
   break
  case 'cast':
   show('04　·　'+channel()+' 광고','우리 가게의<br><em>주인공을 골라요.</em>',
    '선택한 배우와 판매 방식으로 7.5초짜리 세로 광고를 연출합니다. 가상의 장터에서만 재생돼요.',
    btn('parksy','디지털 배우 MC 맥스')+btn('dumpling','만두 대장','secondary'),more('choose','판매처 바꾸기'),route==='delivery'?'delivery':'popup')
   break
  case 'film':
   show('04　·　'+channel(),'지금 상영 중<br><em> '+character()+'</em>',
    '손만두 열두 개가 '+(route==='popup'?'백화점 팝업 매대에 오릅니다.':'새벽 배송차에 실립니다.'),
    btn('skip','결과 보기','secondary'),more('cast','배우 바꾸기'),'film')
   elapsed=0;lastBeat=-1;clock=performance.now();waitingForActor=clock+15000
   staticFilm=paused
   if(paused){paused=false;motion()}
   updateFilm()
   break
  case 'end':
   automatic=false
   show('05　·　이야기 완성',route==='delivery'?'새벽 첫 상자,<br><em>문 앞에 도착.</em>':'첫 손님을 맞는<br><em>오늘의 매대.</em>',
    '손만두 12개 · 6개들이 2봉 · '+channel()+'<br>'+character()+'의 공연을 초대장에 담았습니다.',
    btn('buy','구매처 보기')+btn('pack','두 봉 담기','secondary')+btn('give',icon('present')+'초대장 만들기','secondary'),
    more('film','다시 보기')+more('choose','다른 결말')+link('../company.html#mission','출고 게임')+link('../company.html?topic='+(route==='popup'?'sales':'shop')+'#contact',route==='popup'?'행사 문의':'입점 문의'),route==='popup'?'popup':'door')
   break
 }
 if(page!=='film'&&staticFilm){staticFilm=false;paused=true;motion()}
 if(!playing||actor!=='parksy')host.show(state,route,muted?null:sound)
 if(page!=='gift'&&!automatic) $('headline').focus({preventScroll:true})
 if(page!=='film'&&window.scrollY>20)window.scrollTo(0,0)
 schedule()
}
function updateFilm(){
 cancelAnimationFrame(animation)
 if(!playing||document.hidden||document.querySelector('dialog[open]'))return
 const now=performance.now()
 if(actor==='parksy'&&host.preparing()&&now<waitingForActor){
  clock=now
  $('line').textContent='무대를 준비하고 있어요'
  if(!paused)animation=requestAnimationFrame(updateFilm)
  return
 }
 if(!paused)elapsed+=Math.max(0,now-clock)
 clock=now
 if(elapsed>=7500){go('end');chime();return}
 const i=Math.floor(elapsed/2500)
 const lines=[character()+'의<br>오늘 한 끼','정성껏 빚은<br>손만두 열두 개',route==='popup'?'오늘, 매장에서<br>만나요.':'시장 한 상자,<br>문 앞까지.']
 if($('line').innerHTML!==lines[i])$('line').innerHTML=lines[i]
 const j=Math.floor(elapsed/312.5)
 if(j!==lastBeat){
  lastBeat=j
  note([5,10,12,17,15,12,10,5,8,12,15,20,17,15,12,10,5,10,12,17,22,17,12,10][j])
 }
 $('captions').querySelector('i').style.transform='scaleX('+elapsed/7500+')'
 camera?.seek(elapsed/1000)
 if(!paused)animation=requestAnimationFrame(updateFilm)
}
let busy=false,advance,arrival,pending=null
function proceed(fn){
 if(document.hidden||document.querySelector('dialog[open]'))pending=fn
 else fn()
}
function act(cmd,tour=false){
 clearTimeout(autoTimer)
 if(!tour&&cmd!=='auto')automatic=false
 if(cmd==='shop'){shop.open();return}
 if(cmd==='buy'){shop.detail(1);return}
 if(cmd==='pack'){shop.pack(route,character(),total);return}
 if(cmd==='stop'){$('links').querySelector('[data-do=stop]')?.remove();return}
 if(cmd==='reset'){
  clearTimeout(advance);clearTimeout(arrival);busy=false
  history.replaceState({reset:true},'',location.pathname)
  route='delivery';actor='parksy';go('gift');return
 }
 if(busy)return
 note(10)
 if(cmd==='open'||cmd==='auto'||cmd==='unwrap'){
  if(state!=='gift')return
  automatic=cmd==='auto';chime();go('town')
  if(cmd==='unwrap'){
   $('links').innerHTML=more('reset','내 이야기 만들기')
   $('choices').innerHTML=btn('film','공연 시작')
   arrival=setTimeout(()=>proceed(()=>{if(state==='town')go('film')}),reduced.matches?250:2400)
  }
 }else if(cmd==='cook'&&state==='town'){
  filled=0;go('kitchen')
 }else if(cmd==='fill'&&state==='kitchen'&&filled<total){
  camera?.fill(filled);filled++
  note(17,.10)
  if(filled===total){
   busy=true;$('choices').querySelector('button').disabled=true
   $('chapter').textContent='02　·　포장　　12 / 12개';$('headline').innerHTML='두 봉지<br><em>준비 완료.</em>'
   advance=setTimeout(()=>proceed(()=>{busy=false;go('choose')}),900)
  }else go('kitchen')
 }else if(cmd==='popup'||cmd==='delivery'){route=cmd;go('cast')}
 else if(cmd==='parksy'||cmd==='dumpling'){actor=cmd;go('film')}
 else if(cmd==='skip')go('end')
 else if(cmd==='give')give()
 else if(['film','choose','cast'].includes(cmd))go(cmd)
}
$('again').onclick=()=>act('reset')
$('story').addEventListener('click',e=>{
 const button=e.target.closest('[data-do]')
 if(button)act(button.dataset.do)
})
function give(){
 const dest=new URL('./',location.href)
 dest.hash='open/'+route+'/'+actor
 $('url').value=dest.href
 $('invitation').textContent='손만두 열두 개 · '+character()+' · '+channel()
 $('copied').textContent=''
 $('share').hidden=!navigator.share
 $('invite').showModal();overlay()
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('url').value);$('copied').textContent='초대 링크를 복사했습니다.'}
 catch{$('url').select();$('copied').textContent='선택한 링크를 복사하세요.'}
}
$('share').onclick=async()=>{
 try{await navigator.share({title:'맥스커머스 · 상자 속 장터',text:$('invitation').textContent,url:$('url').value})}
 catch(e){if(e.name!=='AbortError')$('copied').textContent='링크 복사를 이용해 주세요.'}
}
function receive(key,value){
 if(key==='engine'){
  $('engine').textContent=value
  still=value==='정지 화면'
  body.classList.toggle('live',!still)
  $('hint').hidden=still
 }
 if(key==='tap'){
  const cmd=state==='gift'?(invite&&!history.state?.reset?'unwrap':'open'):state==='town'?$('choices').querySelector('button').dataset.do:state==='kitchen'?'fill':null
  if(cmd)act(cmd)
 }
}
const directEntry=new URLSearchParams(location.search).get('start')
if(directEntry==='studio'&&!invite)go('choose')
else go('gift')
shop.fromLink()
paintSky(sky)
import('./director.js?v=core61').then(m=>m.direct(world,receive)).then(d=>{
 camera=d;motion()
 camera.scene(shot,{route,actor,instant:shot!=='town'})
 for(let i=0;i<filled;i++)camera.fill(i)
 overlay()
}).catch(error=>{console.warn('3D',error);receive('engine','정지 화면')})
