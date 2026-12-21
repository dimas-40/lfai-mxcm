// Position the tail next to the visible actor, even while the container is moving.
// Shop, broadcast and the parcel game use different containing blocks.
export function dialogue(label,actor,frame,area){
 let raf=0,last=''
 function tick(){
  raf=0
  if(label.hidden){last='';return}
  raf=requestAnimationFrame(tick)
  const a=actor.getBoundingClientRect(),p=label.offsetParent?.getBoundingClientRect()
  if(!p||!a.width)return
  const r=area?.getBoundingClientRect()
  const left=Math.max(0,r?.left||0)+11,right=Math.min(innerWidth,r?.right||innerWidth)-11
  const high=Math.max(0,r?.top||0)+9,low=Math.min(innerHeight,r?.bottom||innerHeight)-10
  const zoom=Number(frame.dataset.zoom)||1
  const upper=frame.dataset.view==='upper'
  const signature=[a.left,a.top,a.width,a.height,p.left,p.top,left,right,high,low,zoom,upper,label.textContent].join('/')
  if(last===signature)return
  last=signature
  const mid=a.left+a.width/2, y=a.top+a.height*(upper?.26:.16)
  const gap=Math.min(a.width*.5,a.height*(upper?.24:.136)*zoom)+12
  const toLeft=mid-left>right-mid
  const room=(toLeft?mid-left:right-mid)-gap
  // In tight quarters leave the whole head free and use the lower third.
  const stage=document.getElementById('stage')
  const sale=stage?.dataset.program==='sale'&&!actor.classList.contains('beside')
  const side=!sale&&room>=Math.min(150,(right-left)*.34)
  label.style.maxInlineSize=Math.min(side?room:right-left,side?302:sale&&innerWidth>720?350:420)+'px'
  const w=label.offsetWidth,h=label.offsetHeight
  const x=side?toLeft?mid-gap-w:mid+gap:mid-w*.5
  const deck=stage?.getBoundingClientRect()
  const target=sale?deck.bottom-deck.height*.155-h:side?y-h*.32:a.top+a.height*(zoom>1.25?.82:.61)
  const top=Math.max(high,Math.min(low-h,target))
  label.style.left=(Math.max(left,Math.min(right-w,x))-p.left)+'px'
  label.style.top=(top-p.top)+'px'
  label.style.setProperty('--tail',Math.max(11,Math.min(h-22,y-top))+'px')
  label.dataset.tail=side?toLeft?'right':'left':top<y?'down':'up'
 }
 function update(){if(!raf&&!label.hidden)tick()}
 new MutationObserver(update).observe(label,{attributes:true,attributeFilter:['hidden'],childList:true})
 update()
}
