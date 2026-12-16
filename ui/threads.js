import {objects,edges,route} from '../rail/ontology.js'

// Project the nine families of the commerce graph behind the market in its camera loop.
export function weave(scene,canvas){
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 const tau=Math.PI*2
 scene.addEventListener('projection',({detail:{angle,clock,night,view}})=>{
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(1.5,devicePixelRatio)
  if(!w||!h)return
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
  const wide=w>920
  const nodes=objects.map(({i,group})=>{
   const ring=Math.floor(i/9),t=group*tau/9+angle*.2+.61+Math.sin(clock*.14)*.14
   const off=t+ring*2.39,rad=ring===0?0:.12+ring*.032
   const x=Math.cos(t)+rad*Math.cos(off),y=Math.sin(t)+rad*Math.sin(off)
   const z=1+.09*Math.sin(t+angle)+.07*Math.sin(off+clock*.3)
   return [w*((wide?.668:.5)+x*z*(wide?.32:.48)),h*(.38+y*z*.33),z]
  })
  const line=night>.48?'#9bdada':'#4f826e',signal=night>.48?'#ffcf7c':'#ad6224'
  ctx.lineWidth=.9
  edges.forEach(([a,b],i)=>{
   const [x,y]=nodes[a],[u,v]=nodes[b],active=a===route[view]||b===route[view]
   ctx.globalAlpha=active?.65:(a<9&&b<9?.35:.22)
   ctx.strokeStyle=active?signal:line
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
   if(i%3===0||active){
    const t=(clock*.14+i*.72)%1
    ctx.globalAlpha=.8
    ctx.fillStyle=signal
    ctx.beginPath();ctx.arc(x+(u-x)*t,y+(v-y)*t,1.8,0,tau);ctx.fill()
   }
  })
  nodes.forEach(([x,y,z],i)=>{
   const bright=i===route[view]
   ctx.globalAlpha=bright?.94:i<9?.7:.47
   ctx.strokeStyle=ctx.fillStyle=i<9?signal:line
   ctx.beginPath();ctx.arc(x,y,(i<9?3.5:2.2)*z,0,tau);ctx.fill()
   if(i<9){ctx.beginPath();ctx.arc(x,y,(bright?12:7)*z,0,tau);ctx.stroke()}
  })
 })
}
