// F02 has five existing directional lights. Adjust their uniforms only during
// the shopping broadcast. Unknown rigs keep their native light and exposure.
const studio=[
 [0xfff3e6,2.32, .74,.69,1.28],  // warm softbox
 [0xd5e6ff,.83,-1.22,.21,.85],   // sky bounce
 [0xffcb91,1.95,-.92,.62,-.9],   // paper lanterns
 [0xc5deff,1.45,1.04,.7,-1.08],  // edge by the blue wall
 [0xfff5ea,.66,-.45,.28,2.2]
]
const signature=[0xfffaf4,0xd4e0ff,0xfff0e4,0xaac4ff,0xfff5ec]
export function broadcastLights(){
 let previous,active
 function restore(){
  if(!previous)return
  const {scene,lights,ambient}=previous
  scene.environmentIntensity=ambient
  for(const [lamp,intensity,color,position] of lights){
   lamp.intensity=intensity
   lamp.color.copy(color)
   lamp.position.copy(position)
  }
  previous=active=null
 }
 function attach(w){
  if(!w||active===w)return
  restore()
  let scene=w.__dbg?.model
  while(scene?.parent)scene=scene.parent
  if(!scene?.isScene||!Number.isFinite(scene.environmentIntensity))return
  const lamps=scene.children.filter(c=>c.isDirectionalLight)
  if(lamps.length!==signature.length||lamps.some((l,i)=>l.color.getHex()!==signature[i]))return
  previous={scene,ambient:scene.environmentIntensity,
   lights:lamps.map(o=>[o,o.intensity,o.color.clone(),o.position.clone()])}
  active=w
  scene.environmentIntensity=.44
  lamps.forEach((o,i)=>{
   const [col,power,x,y,z]=studio[i]
   o.color.setHex(col)
   o.intensity=power
   o.position.set(x,y,z)
  })
 }
 return {attach,restore}
}

// Decode a single optional still after play. No audio cue waits for it.
// A late load can be reused on the next visit but cannot cover the market.
export function culinarySet(stage,district){
 let img,ready=false,live=false
 function show(){
  if(!live||!ready)return
  stage.dataset.room='hanok'
 }
 function enter(){
  live=true
  if(navigator.connection?.saveData)return
  if(ready)return show()
  if(img)return
  img=new Image()
  img.alt=''
  img.id='culinary'
  img.decoding='async'
  img.fetchPriority='low'
  img.setAttribute('aria-hidden','true')
  img.onload=()=>{ready=true;show()}
  img.onerror=()=>{img.remove();img=null}
  district.after(img)
  img.src=new URL('./culinary.webp?v=set64',import.meta.url).href
 }
 function leave(){
  live=false
  if(stage.dataset.room){
   delete stage.dataset.room
  }
 }
 return {enter,leave}
}
