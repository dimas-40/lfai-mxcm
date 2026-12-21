// One guest on the same origin. The visitor can continue if the showroom is offline.
const root='/lfai-webgl/stage/'
const layers='parksy_face_v1/makeup/mk28_line'
export const localStage=location.hostname==='dimas-40.github.io'
export const texts=fetch(new URL('lines.json',import.meta.url)).then(r=>r.json()).catch(()=>({}))
const bank=new Map()
export async function clip(id,ctx,script=null,url=null){
 if(!bank.has(id)){
  const response=await fetch(url||new URL('voice/'+id+'.mp3',import.meta.url))
  if(!response.ok)throw Error('voice')
  const audio=await ctx.decodeAudioData(await response.arrayBuffer())
  const data=audio.getChannelData(0),fps=30,frames=[],level=[]
  const ko=Array.from(script||(await texts)[id]||'').filter(c=>c>='가'&&c<='힣')
  // Time vowels against the audible portions of the rendered line, including its pauses.
  for(let i=0;i<Math.ceil(audio.duration*fps);i++){
   const a=Math.floor(i*audio.sampleRate/fps),b=Math.min(data.length,Math.floor((i+1)*audio.sampleRate/fps))
   let e=0
   for(let j=a;j<b;j++)e+=data[j]**2
   level.push(Math.min(1,Math.sqrt(e/(b-a))*6.4))
  }
  const voiced=level.filter(x=>x>.045).length
  let pos=0,smoothed=0
  for(const amp of level){
   const c=ko[Math.floor(pos*ko.length/Math.max(1,voiced))]
   const v=c?Math.floor((c.charCodeAt(0)-44032)/28)%21:-1
   const round=v>=8&&v<=17,wide=[1,5,20].includes(v)
   smoothed=.32*smoothed+.68*amp
   frames.push([smoothed*(wide?.20:.34),round?.3*smoothed:0,wide?.16*smoothed:0,wide?.16*smoothed:0])
   if(amp>.045)pos++
  }
  frames.push([0,0,0,0])
  bank.set(id,{audio,line:{fps,channels:['jawOpen','mouthFunnel','mouthStretch_L','mouthStretch_R'],frames}})
 }
 return bank.get(id)
}

export function connect(node,{ready,canRetry,offline}){
 let frame,waiting
 function load(retried=false){
  if(!localStage){node.dataset.state='offline';return}
  if(frame)return
  node.dataset.state='loading'
  frame=document.createElement('iframe')
  frame.title='쇼룸 디지털 배우'
  frame.tabIndex=-1
  frame.src=root+'?set=clear&embed=actor&v=55'
  node.append(frame)
  const until=Date.now()+95000
  let watching,failed=false
  waiting=setInterval(()=>{
   let w,status
   try{
    w=frame.contentWindow
    const doc=w.document
    status=doc.documentElement.dataset.actor
    if(doc!==watching){
     watching=doc
     w.addEventListener('stagefailure',()=>{failed=true},{once:true})
    }
   }catch{status='fallback'}
   if(failed||status==='fallback'||Date.now()>until){
    clearInterval(waiting);frame.remove();frame=null
    // A temporary asset failure must not reset the visitor's order or cause a reload loop.
    if(!retried&&Date.now()<until&&!navigator.connection?.saveData){
     node.dataset.state='retry'
     setTimeout(()=>{
      if(node.dataset.state!=='retry')return
      if(canRetry())load(true)
      else node.dataset.state='idle'
     },1800)
    }else{
     node.dataset.state='offline'
     offline()
    }
    return
   }
   if(status!=='ready'||!w.__acting?.ready||!w.__suit)return
   // Only mount the original Parksy showroom.
   // Never inherit a selected guide mask, a query-string avatar or a saved skin.
   const page=new URL(w.location.href),cfg=page.searchParams
   if(page.pathname!==root+'showroom/index.html'||cfg.get('layers')!==layers||
      cfg.get('glb')!=='_draft/std_mouth.glb'||cfg.get('glasses')!=='2'||cfg.has('mask')||
      cfg.get('hair')!=='wave_v27'||cfg.get('bodyv')!=='cut12'||cfg.get('body')!=='1'||
      w.__suit.kit!=='001'||w.__suit.outfit!=='CUT-12R'||w.__suit.model!=='HEAD03'){
    failed=true
    return
   }
   clearInterval(waiting)
   node.dataset.face='parksy_face_v1'
   node.dataset.body=w.__suit.outfit
   node.dataset.kit=w.__suit.kit
   // Match the child colour scheme so Chrome composites the transparent canvas.
   for(const element of [w.document.documentElement,w.document.body]){
    element.style.background='transparent'
    element.style.colorScheme='light'
   }
   node.dataset.state='ready'
   w.__api.bodyView('full');w.__api.zoom(1)
   ready(w,frame)
  },250)
 }
 return load
}
