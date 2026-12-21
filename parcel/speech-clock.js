// A slow / throttled canvas can go seconds between animation callbacks.
// Sample the playing audio clock independently, without requesting extra draws.
export function speechClock(ctx,update){
 const from=ctx.currentTime
 let active=true
 function sample(){
  if(active)update(Math.max(0,ctx.currentTime-from))
 }
 sample()
 const timer=setInterval(sample,16)
 return ()=>{active=false;clearInterval(timer)}
}
