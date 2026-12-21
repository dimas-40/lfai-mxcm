import test from 'node:test'
import assert from 'node:assert/strict'
import {programme,walkingShow} from '../studio/repertoire.js'
import {tabbed,excelHTML,markdown,workbook} from '../ui/sheets.js'
import {village} from '../ui/village.js'

test('scroll takes cover the library without back-to-back repeats',()=>{
 for(const n of [0,.121,.6,.99]){
  const next=walkingShow(()=>n)
  let prior
  for(let i=0;i<5;i++){
   const takes=Array.from({length:8},next)
   const names=new Set(takes.map(t=>t.move))
   assert.equal(names.size,8)
   assert.ok(names.has('m_run')&&names.has('moonwalk')&&names.has('salsa2'))
   assert.notEqual(takes[0].move,prior)
   prior=takes.at(-1).move
  }
 }
})
test('all selectable shows have distinct ids and each scene has a timeline',()=>{
 assert.deepEqual(programme.map(([,shows])=>shows.length),[9,4,13])
 const shows=programme.flatMap(([,group])=>group)
 assert.equal(new Set(shows.map(item=>item.id)).size,26)
 for(const {steps} of shows)for(const step of steps)assert.ok(step.ms>0&&Number.isFinite(step.yaw))
})
test('all five stops remain pickable on the new street and material ids never animate as petals',()=>{
 const geo=village(),stages=new Set()
 assert.equal(geo.length%33,0)
 assert.ok(geo.every(Number.isFinite))
 for(let i=0;i<geo.length;i+=33){
  assert.ok(geo[i+10]>=8)
  stages.add(geo[i+9])
 }
 assert.deepEqual([...stages].sort(),[-1,0,1,2,3,4])
})
test('table cells keep text and punctuation across Markdown, clipboard formats and OOXML',async()=>{
 const rows=[['구분','기록'],['상호','A | B & <C>'],['번호','0011-011'],['값','=한글']]
 assert.ok(markdown(rows).includes('A \\| B'))
 assert.ok(excelHTML(rows).includes('&lt;C&gt;'))
 assert.ok(tabbed(rows).endsWith("값\t'=한글"))
 const bytes=new Uint8Array(await workbook(rows).arrayBuffer())
 assert.deepEqual([...bytes.slice(0,4)],[80,75,3,4])
 const xml=new TextDecoder().decode(bytes)
 assert.ok(xml.includes('0011-011')&&xml.includes('wrapText="1"')&&!xml.includes('<f>'))
})
