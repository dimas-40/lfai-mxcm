// Distant ridgelines and the roofs below the floating parcel are painted once per viewport.
export function paintSky(canvas){
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 let seed
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 function draw(){
  seed=3487
  const w=canvas.clientWidth,h=canvas.clientHeight,pixel=Math.min(devicePixelRatio,2),mobile=w<761
  canvas.width=w*pixel;canvas.height=h*pixel;ctx.scale(pixel,pixel)
  const x=w*(mobile?.89:.81),y=h*(mobile?.14:.246),r=Math.min(w,h)*(mobile?.042:.067)
  function circle(x,y,r,fill){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
  }
  function glow(x,y,r,hex){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#'+hex+'bb');g.addColorStop(.23,'#'+hex+'3e');g.addColorStop(1,'#'+hex+'00');circle(x,y,r,g)
  }
  const bg=ctx.createLinearGradient(0,0,0,h)
  ;['#061a27','#133947','#296163','#d28e5d','#0a2b36'].forEach((c,i)=>bg.addColorStop([0,.44,.62,.80,1][i],c))
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  for(let i=0;i<w*h/4100;i++){
   const a=random()*w,b=random()*h*.68
   circle(a,b,.33+random()**4*1.3,'rgba(255,229,174,'+(.24+random()*.6)+')')
  }
  glow(x,y,r*4.6,'ffb46c')
  const moon=ctx.createLinearGradient(0,y-r,0,y+r)
  moon.addColorStop(0,'#ffebbc');moon.addColorStop(1,'#ffb66c');circle(x,y,r,moon)
  ctx.strokeStyle='#ffdaa54a';ctx.lineWidth=.85
  for(const scale of [1.2,1.29]){ctx.beginPath();ctx.arc(x,y,r*scale,.22,5.88);ctx.stroke()}
  for(let i=0;i<9;i++){
   const a=x+(random()-.5)*r*5,b=y+r*(.35+random()*.54)
   ctx.fillStyle='#ffd1933c';ctx.beginPath();ctx.ellipse(a,b,r*(.42+random()),.5+random()*1.7,0,0,7);ctx.fill()
  }
  const slope=w*.09
  for(let k=0;k<4;k++){
   ctx.beginPath()
   ctx.moveTo(-1,h)
   for(let i=-1;i<=Math.ceil(w/5);i++){
    const a=i*5
    const b=h*(.56+k*.064)+Math.min(98,h*.11)*(Math.sin(a/slope+k*2.3)*.52+Math.cos(a/slope*1.7-k*2)*.22+Math.sin(a/slope*4+k*3)*.07)+random()*3
    ctx.lineTo(a,b)
   }
   ctx.lineTo(w,h);ctx.closePath()
   ctx.fillStyle=['#71908065','#437275aa','#234e57eb','#133844'][k];ctx.fill()
   ctx.strokeStyle='#ffd19932';ctx.lineWidth=1.25;ctx.stroke()
  }
  function house(x,y,u,tone){
   ctx.save();ctx.translate(x,y);ctx.scale(u,u)
   ctx.fillStyle=tone
   ctx.fillRect(-42,-1,84,210)
   ctx.beginPath()
   ctx.moveTo(-59,-6);ctx.quadraticCurveTo(-32,0,-19,-25)
   ctx.lineTo(-25,-29);ctx.quadraticCurveTo(0,-25,25,-29)
   ctx.lineTo(19,-25);ctx.quadraticCurveTo(32,0,59,-6)
   ctx.lineTo(47,4);ctx.quadraticCurveTo(0,10,-47,4);ctx.closePath();ctx.fill()
   ctx.strokeStyle='#e0b07952';ctx.lineWidth=.85;ctx.stroke()
   for(let a=-32;a<36;a+=14){
    if(random()<.36)continue
    ctx.fillStyle=random()>.35?'#fba355b8':'#cc63387d'
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)ctx.fillRect(a+i*3,9+j*6,2,5)
   }
   ctx.restore()
  }
  for(let k=0;k<3;k++){
   let x=0
   while(x<w+130){
    const u=(.62+random()*.68)*(mobile?.76:1.25)
    const y=h*(.80+k*.065)+Math.sin(x/w*5+k)*22+random()*26
    house(x,y,u,['#12343d','#0a2731','#071d27'][k]);x+=u*88
   }
  }
  const fog=ctx.createLinearGradient(0,h*.72,0,h)
  fog.addColorStop(0,'#061d2900');fog.addColorStop(1,'#051823fb')
  ctx.fillStyle=fog;ctx.fillRect(0,0,w,h)
  const shade=ctx.createLinearGradient(0,0,w,0)
  shade.addColorStop(0,'#051824e8');shade.addColorStop(.42,'#081d27a5');shade.addColorStop(.74,'#091e2805');shade.addColorStop(1,'#06172533')
  if(!mobile){ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)}
  for(let i=0;i<(mobile?12:32);i++){
   const x=random()*w,b=(.56+random()*.37)*h
   glow(x,b,11+random()*8,'f58c31');circle(x,b,random()*1.5+.65,'#ffda80')
  }
 }
 draw();new ResizeObserver(draw).observe(canvas)
}
