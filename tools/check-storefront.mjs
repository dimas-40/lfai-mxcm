// Usage: node tools/check-storefront.mjs [--sales]. No remote calls, no personal data.
import {readFile, readdir, access} from 'node:fs/promises'
import {resolve, relative, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {catalog} from '../commerce/catalog.js'
import {parseListings} from '../parcel/marketplaces.js'
import {compile} from './publish-listings.mjs'
const dir=fileURLToPath(new URL('../',import.meta.url))
const text=f=>readFile(resolve(dir,f),'utf8')
const site=new URL('https://dimas-40.github.io/lfai-mxcm/')
const manifest=JSON.parse(await text('manifest.json'))
assert.deepEqual(manifest,JSON.parse(await text('site.webmanifest')))
assert.equal(manifest.display,'browser')
for(const f of ['id','scope'])assert.equal(new URL(manifest[f],site).href,site.href)
// Keep the app identity while opening the document directly after the domain move.
assert.equal(new URL(manifest.start_url,site).href,new URL('index.html',site).href)
const dimensions=new Set()
async function asset(href,base=site){
 const u=new URL(href,base)
 assert(u.href.startsWith(site.href),href)
 const file=resolve(dir,decodeURIComponent(u.pathname.slice(site.pathname.length)))
 assert(!relative(dir,file).startsWith('..'+sep))
 await access(file)
 return file
}
async function png(file,k){
 const data=await readFile(file)
 assert.equal(data.toString('ascii',1,4),'PNG')
 assert.equal(data.readUInt32BE(16),k,file)
 assert.equal(data.readUInt32BE(20),k,file)
}
for(const icon of manifest.icons){
 const k=parseInt(icon.sizes)
 await png(await asset(icon.src),k)
 dimensions.add(k+' '+icon.purpose)
}
for(const key of ['192 any','512 any','512 maskable'])assert(dimensions.has(key),key)
async function* html(folder=''){
 for(const e of await readdir(resolve(dir,folder),{withFileTypes:true})){
  if(e.name.startsWith('.')||e.name==='node_modules')continue
  const path=folder+e.name
  if(e.isDirectory())yield* html(path+'/')
  else if(e.name.endsWith('.html'))yield path
 }
}
let pages=0
for await(const path of html()){
 const markup=await text(path)
 const page=new URL(path,site)
 const links=Array.from(markup.matchAll(/<link\s[^>]+>/g),m=>Object.fromEntries([...m[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>a.slice(1))))
 const manifests=links.filter(l=>l.rel==='manifest')
 assert.equal(manifests.length,1,path)
 assert.equal(await asset(manifests[0].href,page),resolve(dir,'manifest.json'))
 for(const n of [16,32,48,96,180,192,512]){
  const icon=links.find(l=>l.rel===(n===180?'apple-touch-icon':'icon')&&l.sizes===n+'x'+n)
  assert(icon,path+' '+n);await png(await asset(icon.href,page),n)
 }
 for(const ref of markup.matchAll(/<(?:link|script|img)\s[^>]*?(?:href|src)="([^"]+)"/g)){
  if(!ref[1].startsWith('https:'))await asset(ref[1],page)
 }
 pages++
}
const csv=await text('tools/listings.csv')
const {js}=compile(csv)
assert.equal(js,await text('parcel/listings.js'),'Run node tools/publish-listings.mjs')
const offers=parseListings(csv)
const ready=[],hold=[]
for(const p of catalog){
 const list=offers.filter(o=>o.sku===p.sku)
 const reasons=[]
 if(p.example!==false)reasons.push('예시')
 if(!p.available)reasons.push('판매 중지')
 if(!list.length)reasons.push('확인된 판매처 없음')
 if(reasons.length)hold.push(p.sku+' · '+reasons.join(', '))
 else ready.push(p.sku)
}
console.log('페이지',pages,'· 바로가기 검사 통과 · 판매 연결 후보',ready.length)
for(const message of hold)console.log('보류',message)
if(process.argv.includes('--sales')&&(!ready.length||hold.length))process.exitCode=2
