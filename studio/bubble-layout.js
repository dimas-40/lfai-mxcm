// CSS pixels. Return only clear positions. The gutter also covers the curved
// tail, so its tip cannot land on an adjacent link.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function bubblePlace(box,face,blocks,sizes){
 let best
 const cx=(face.left+face.right)/2,cy=(face.top+face.bottom)/2
 const room=[face,...blocks].map(r=>({left:r.left-12,right:r.right+12,top:r.top-12,bottom:r.bottom+12}))
 for(const {w,h,limit} of sizes){
  if(w>box.right-box.left||h>box.bottom-box.top)continue
  const xs=[cx-w/2,box.left,box.right-w]
  for(const r of room)xs.push(r.right,r.left-w)
  const positions=new Set(xs.map(x=>clamp(x,box.left,box.right-w)))
  for(const x of positions){
   const intervals=room.filter(r=>r.left<x+w&&r.right>x).sort((a,b)=>a.top-b.top)
   let y0=box.top
   for(let i=0;i<=intervals.length;i++){
    const r=intervals[i],y1=Math.min(box.bottom,r?.top??box.bottom)
    if(y1-y0>=h){
     const y=clamp(cy-h*.47,y0,y1-h)
     const dx=cx-clamp(cx,x,x+w),dy=cy-clamp(cy,y,y+h)
     // Favour wide, short dialogue and a lateral tail. A bubble below
     // the head may cover the actor's body, so choose a side if possible.
     const score=Math.hypot(dx,dy)+Math.abs(x+w*.5-cx)*.13+Math.abs(y+h*.5-cy)*.26+
       (dx===0&&dy<0?83:0)+Math.max(0,h-64)*1.35+Math.max(0,h-w)*3
     if(!best||score<best.score){
      const side=Math.abs(dx)>Math.abs(dy)
      const tail=side?(dx<0?'left':'right'):(dy<0?'up':'down')
      const tip=side?clamp(cy-y,21,h-21):clamp(cx-x,29,w-29)
      best={x,y,w,h,limit,tail,tip,score}
     }
    }
    if(!r)break
    y0=Math.max(y0,r.bottom)
    if(y0+h>box.bottom)break
   }
  }
 }
 return best
}
