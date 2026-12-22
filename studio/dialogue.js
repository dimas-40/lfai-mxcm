import {bubblePlace} from './bubble-layout.js?v=street60'
const avoid=[
 'button:not(#actorHit)','a[href]','select','summary','input','[role=button]',
 '.mx-top','.stageBar','.showName','.copy h1','.copy p','#airPlate','#airName','#airPack',
 '#airSale .now','#song','.marketNote','.sectionHead','#products .item','#doorways a',
 '#counter','#toast','#shopTitle','.demoLabel','#aisle','#shopStatus','#pilot','footer','.marketSummary','.words','#stageTools','#steps'
].join(',')
function visibleBlocks(root,bounds){
 const out=[]
 for(const el of root.querySelectorAll(avoid)){
  const r=el.getBoundingClientRect()
  if(!r.width||!r.height||r.right<=bounds.left||r.left>=bounds.right||r.bottom<=bounds.top||r.top>=bounds.bottom)continue
  if(el.checkVisibility&&!el.checkVisibility({visibilityProperty:true}))continue
  out.push(r)
 }
 return out
}
function cardRow(grid,y){
 const cards=[...grid.children].filter(el=>!el.classList.contains('speaker-line'))
 const rows=cards.map(el=>({el,top:el.getBoundingClientRect().top})).filter(t=>t.top>=10&&t.top<innerHeight-106)
 rows.sort((a,b)=>Math.abs(a.top-y)-Math.abs(b.top-y))
 return rows[0]?.el
}
export function dialogue(label,actor,frame,area){
 const stage=document.getElementById('stage')
 const lane=document.createElement('div')
 lane.className='speaker-line'
 const home=label.parentNode,next=label.nextSibling
 let raf=0,last='',metrics='',sizes,slotKey=''
 function restore(){
  if(label.parentNode!==home)home.insertBefore(label,next?.parentNode===home?next:null)
  lane.remove()
  lane.removeAttribute('style')
  slotKey='';last='';metrics=''
  delete label.dataset.docked
 }
 // No empty rectangle fits. Allocate actual space, keeping controls clickable
 // and above/below the text. Keep this row stable until the current line ends.
 function alignRow(a){
  // When the actor is standing in the same row, give the text the clear
  // half. On very narrow screens enlarge the row below the face instead.
  const r=lane.getBoundingClientRect(),mid=a.left+a.width*.5
  const left=mid-a.height*.15-r.left-14,right=r.right-mid-a.height*.15-14
  const below=a.top+a.height*.31-r.top+14
  let padding='14px 8px 7px',tail='up',tip='65%'
  if(below>14&&a.top<r.top+96){
   if(Math.max(left,right)>178){
    const inset=Math.ceil(r.width-Math.max(left,right))
    padding=left>=right?'14px '+inset+'px 7px 8px':'14px 8px 7px '+inset+'px'
    tail=left>=right?'right':'left'
    tip='50%'
   }else padding=Math.ceil(below)+'px 8px 7px'
  }
  if(lane.style.padding!==padding)lane.style.padding=padding
  if(label.dataset.tail!==tail)label.dataset.tail=tail
  if(label.style.getPropertyValue('--tip')!==tip)label.style.setProperty('--tip',tip)
 }
 function dock(slot,shop,a){
  if(label.parentNode===lane&&lane.isConnected&&slotKey===slot)return
  restore()
  if(shop)shop.querySelector('#aisle').before(lane)
  else if(area)label.before(lane)
  else if(stage.classList.contains('big'))stage.after(lane)
  else if(actor.classList.contains('beside')){
   const y=Math.max(24,Math.min(innerHeight-118,a.top+a.height*.4))
   const grid=document.getElementById(document.querySelector('#explore').getBoundingClientRect().top<innerHeight*.55?'doorways':'products')
   const card=cardRow(grid,y)
   if(card)card.before(lane)
   else if(grid.getBoundingClientRect().bottom<innerHeight-110)grid.after(lane)
   else grid.before(lane)
  }else stage.after(lane)
  lane.append(label)
  slotKey=slot
  label.dataset.docked='true'
  label.dataset.tail=shop?'down':'up'
  label.style.maxInlineSize=''
  label.style.left=label.style.top=''
  label.style.setProperty('--tip',shop?'82%':'65%')
  if(slot==='card')alignRow(a)
 }
 function tick(){
  raf=0
  if(label.hidden){restore();return}
  raf=requestAnimationFrame(tick)
  const shop=actor.closest('dialog[open]')
  const slot=shop?'shop':area?'gift':stage.classList.contains('big')?'wide':actor.classList.contains('beside')?'card':'stage'
  if(stage.dataset.room&&(slot==='stage'||slot==='wide')){
   if(slotKey)restore()
   const r=stage.getBoundingClientRect(),p=label.offsetParent?.getBoundingClientRect()
   if(!p)return
   delete label.dataset.tail
   label.style.maxInlineSize=Math.min(440,r.width*.455)+'px'
   label.style.left=(r.right-p.left-r.width*.045-label.offsetWidth)+'px'
   label.style.top=(r.top+r.height*.838-p.top-label.offsetHeight)+'px'
   last=''
   return
  }
  if(slotKey){
   if(slot===slotKey&&lane.isConnected){
    if(slot==='card')alignRow(actor.getBoundingClientRect())
    return
   }
   restore()
  }
  const anchor=area?.querySelector('iframe')||actor
  const a=anchor.getBoundingClientRect(),p=label.offsetParent?.getBoundingClientRect()
  if(!p||!a.width||!a.height)return
  const r=(shop||area||(slot!=='card'&&stage))?.getBoundingClientRect?.()
  const box={left:Math.max(0,r?.left??0)+12,right:Math.min(innerWidth,r?.right??innerWidth)-12,
   top:Math.max(0,r?.top??0)+12,bottom:Math.min(innerHeight,r?.bottom??innerHeight)-12}
  const zoom=Number(frame.dataset.zoom)||1,upper=frame.dataset.view==='upper',portrait=frame.dataset.view==='face'
  const mid=a.left+a.width*.5
  const faceWidth=portrait?a.width*.48:Math.min(a.width*.48,a.height*(upper?.225:.115)*zoom)
  const standing=slot==='stage'||slot==='wide'
  const keepClear=portrait?.87:Math.min(.87,Math.max(standing?(upper?.70:.64):0,(upper?.51:.29)*zoom))
  const face={left:mid-faceWidth,right:mid+faceWidth,top:a.top,bottom:a.top+a.height*keepClear}
  const blocks=visibleBlocks(shop||document,box)
  // Protect the presenting hand as well as the head. During the offer the
  // fingertips reach about 40 percent of the actor frame from its centre.
  if(standing&&!portrait&&stage.dataset.program==='sale'&&stage.dataset.shot==='product'){
   blocks.push(new DOMRect(a.left+a.width*.08,a.top+a.height*.16,a.width*.84,a.height*.32))
  }
  // Keep the parcel itself and the point where it opens clear.
  if(area&&r&&r.bottom+100<innerHeight)blocks.push(new DOMRect(r.left+r.width*.19,r.top+r.height*.23,r.width*.62,r.height*.57))
  const signature=[slot,...Object.values(box),...Object.values(face),p.left,p.top,label.textContent,
   ...blocks.flatMap(b=>[b.x,b.y,b.width,b.height])].join('/')
  if(signature===last)return
  last=signature
  const available=Math.floor(box.right-box.left)
  const key=[available,innerWidth,label.textContent,document.fonts?.status].join('/')
  if(key!==metrics){
   metrics=key;sizes=[]
   const side=Math.floor(Math.max(face.left-box.left,box.right-face.right)-14)
   for(const limit of new Set([Math.min(available,344),Math.min(available,264),218,178,150,side])){
    if(limit<128||limit>available||limit>344)continue
    label.style.maxInlineSize=limit+'px'
    const w=label.offsetWidth,h=label.offsetHeight
    if(h<=141&&h<=w*.78+16)sizes.push({w:w+1,h:h+1,limit})
   }
  }
  const fit=bubblePlace(box,face,blocks,sizes)
  const far=fit&&slot==='card'&&Math.abs(fit.y+fit.h/2-face.bottom)>Math.max(192,innerHeight*.29)
  if(!fit||far){dock(slot,shop,a);return}
  label.style.maxInlineSize=fit.limit+'px'
  label.style.left=(fit.x-p.left)+'px'
  label.style.top=(fit.y-p.top)+'px'
  label.style.setProperty('--tip',fit.tip+'px')
  label.dataset.tail=fit.tail
 }
 function update(){
  if(label.hidden){
   cancelAnimationFrame(raf);raf=0
   restore()
  }else{cancelAnimationFrame(raf);tick()}
 }
 new MutationObserver(update).observe(label,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true})
 addEventListener('resize',()=>{if(!label.hidden){restore();metrics=''}})
 update()
 return lane
}
