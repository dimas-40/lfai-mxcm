import {catalog} from '../commerce/catalog.js?v=core61'
// Only public catalogue terms and approved marketplace IDs belong in these URLs.
// Never use a visitor's query string, game progress, cart or account data.
const searchTerms=Object.fromEntries(catalog.map(p=>[p.sku,p.search]))
export const skus = Object.keys(searchTerms)
const markets = {
  naver: ['네이버', 'https://search.shopping.naver.com/search/all?query='],
  coupang: ['쿠팡', 'https://www.coupang.com/np/search?q=']
}

function canonicalURL(market, url){
  if(typeof url !== 'string' || /[\s\\]/.test(url))return
  if(market === 'naver'){
    const match = /^https:\/\/smartstore\.naver\.com\/([a-z0-9_-]+)\/products\/([1-9][0-9]*)\/?$/i.exec(url)
    if(match)return 'https://smartstore.naver.com/'+match[1]+'/products/'+match[2]
  }
  if(market === 'coupang'){
    const match = /^https:\/\/www\.coupang\.com\/vp\/products\/([1-9][0-9]*)\/?\?((?:itemId|vendorItemId)=[1-9][0-9]*&(?:itemId|vendorItemId)=[1-9][0-9]*)$/.exec(url)
    if(!match)return
    const query = new URLSearchParams(match[2])
    const item = query.get('itemId'), vendorItem = query.get('vendorItemId')
    if(item && vendorItem)return 'https://www.coupang.com/vp/products/'+match[1]+'?itemId='+item+'&vendorItemId='+vendorItem
  }
}

// Approval means an operator checked the actual merchant, package and listing.
// Link format validation alone cannot establish ownership or availability.
export function validateListings(rows){
  const bySKU = new Map(), destinations = new Set()
  const today = new Date(Date.now()+9*3600000).toISOString().slice(0,10)
  for(const [i, row] of rows.entries()){
    const fail = message=>{throw Error('상품 '+(i+1)+'행 · '+message)}
    const {sku, market, url, verifiedOn} = row
    if(!skus.includes(sku) || !Object.hasOwn(markets,market))fail('SKU 또는 채널이 일치하지 않습니다.')
    const key = sku+'/'+market
    if(bySKU.has(key))fail('같은 SKU와 채널이 반복됐습니다.')
    if(url==='' && verifiedOn===''){bySKU.set(key,null);continue}
    const href = canonicalURL(market,url)
    if(!href)fail('공식 상품 주소와 판매자 정보를 확인하세요.')
    if(destinations.has(href))fail('같은 판매 상품이 다른 SKU에도 지정됐습니다.')
    if(typeof verifiedOn!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(verifiedOn) ||
        !Number.isFinite(Date.parse(verifiedOn)) || new Date(verifiedOn).toISOString().slice(0,10)!==verifiedOn || verifiedOn>today)
      fail('상품 확인 날짜를 YYYY-MM-DD 형식으로 입력하세요.')
    destinations.add(href)
    bySKU.set(key,{sku,market,url:href,verifiedOn})
  }
  return Array.from(bySKU.values()).filter(Boolean)
}

export function marketplaceOptions(sku, rows){
  if(!skus.includes(sku))return []
  let approved
  try{approved = validateListings(rows)}catch{approved = []}
  return Object.entries(markets).map(([id,[name,search]])=>{
    const entry = approved.find(row=>row.sku===sku && row.market===id)
    return {
      id, label:name+(entry?' 구매':' 검색'), direct:!!entry,
      href:entry?.url || search+encodeURIComponent(searchTerms[sku])
    }
  })
}

const header = ['sku','market','url','verifiedOn']

export function parseListings(csv){
  // These four fields cannot contain commas or embedded newlines.
  const lines = csv.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/)
  const fields = line=>line.split(',').map(cell=>cell.trim().replace(/^"([^"]*)"$/,'$1'))
  if(fields(lines.shift()).join(',')!==header.join(','))throw Error('잘못된 CSV 열 이름입니다.')
  const rows = lines.map((line,i)=>{
    const values = fields(line)
    if(values.length!==header.length)throw Error((i+2)+'행의 열 수를 확인하세요.')
    return Object.fromEntries(header.map((key,j)=>[key,values[j]]))
  })
  const approved = validateListings(rows)
  if(rows.length!==skus.length*2)throw Error('모든 SKU에 네이버와 쿠팡 행을 각각 한 줄씩 남겨 주세요.')
  return approved
}
