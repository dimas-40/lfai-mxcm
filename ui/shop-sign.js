// Each tool keeps its own navigation. Mount one persistent copper seal per page.
import {mountSeal} from './brand3d.js?v=street60'
const style=document.body.dataset.roomStyle
const seal=document.createElement('canvas')
seal.id='brandSeal'
seal.className='side-seal seal-motion'
seal.tabIndex=0
seal.setAttribute('role','button')
seal.setAttribute('aria-label','맥스커머스 로고 돌리기')
seal.title='끌어서 회전 · 한 번 눌러 한 바퀴'
let started=false
function attach(){
 const marker=style==='office'?document.querySelector('#app .brand'):document.querySelector(style==='paper'?'.paper-brand':'body>header>b')
 if(!marker||marker.previousElementSibling===seal)return
 marker.before(seal)
 if(!started){mountSeal(seal);started=true}
}
if(style==='office'){
 const app=document.querySelector('#app')
 new MutationObserver(attach).observe(app,{childList:true})
}
attach()
