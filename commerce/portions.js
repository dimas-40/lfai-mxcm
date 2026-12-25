// EP01 uses the approved six-piece serving mesh. All faces of an individual
// dumpling stay together, including when the visitor rotates the basket.
export const episodeSKU='MANDU-06'
export function portions(packs,people){
 if(![1,2].includes(packs)||![2,3].includes(people))throw new RangeError('지원하지 않는 상차림')
 return {packs,people,total:packs*6,each:packs*6/people}
}
export function selection(query){
 return portions(query.get('packs')==='2'?2:1,query.get('people')==='3'?3:2)
}
export function episodeURL(base,{packs,people}){
 const u=new URL(base)
 u.search='';u.hash=''
 u.searchParams.set('episode',episodeSKU)
 for(const [key,value] of Object.entries({packs,people}))u.searchParams.set(key,value)
 return u
}
export function supported(p){
 return p?.sku===episodeSKU && p.model==='mandu' && p.size===6 && p.unit==='개' && p.pack==='봉'
}
const cache=new WeakMap()
export function portionMesh(mesh,count){
 if(![2,3,4,6].includes(count))throw new RangeError('개수 오류')
 if(count===6)return mesh
 if(!cache.has(mesh))cache.set(mesh,split(mesh))
 const {indexes,results}=cache.get(mesh)
 if(!results.has(count)){
  const keep=new Set(Array.from({length:count},(_,i)=>Math.round(i*6/count)))
  const indices=mesh.indices.filter(v=>indexes[v]===-1||keep.has(indexes[v]))
  results.set(count,{pos:mesh.pos,indices})
 }
 return results.get(count)
}
function split({pos,indices}){
 const n=pos.byteLength/20, xyz=new DataView(pos.buffer,pos.byteOffset,pos.byteLength)
 const parent=Int32Array.from({length:n},(_,i)=>i)
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 // Material 85 is the wrapper. Sort its connected components around the sauce cup.
 const wrapper=i=>pos[20*i+19]===85
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  if(!wrapper(a))continue
  if(!wrapper(b)||!wrapper(c))throw Error('만두 메시 재질 확인 필요')
  const r=root(a);parent[root(b)]=r;parent[root(c)]=r
 }
 const parts=new Map()
 for(let i=0;i<n;i++)if(wrapper(i)){
  const id=root(i)
  if(!parts.has(id))parts.set(id,{x:0,z:0,vertices:[]})
  const part=parts.get(id)
  part.vertices.push(i)
  part.x+=xyz.getFloat32(i*20,true);part.z+=xyz.getFloat32(i*20+8,true)
 }
 if(parts.size!==6)throw Error('만두 메시 수량 확인 필요')
 const angle=p=>Math.atan2(p.z,p.x)
 const indexes=new Int8Array(n).fill(-1)
 ;[...parts.values()].sort((a,b)=>angle(a)-angle(b)).forEach((p,k)=>{
  for(const i of p.vertices)indexes[i]=k
 })
 return {indexes,results:new Map()}
}
