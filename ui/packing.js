// Three fictional orders. The device computes the number of packs per order.
// Keep WGSL in the module so every host serves exactly the same shader bytes.
export const orders = [
 {name:'쌀떡볶이',amount:6,unit:'인분',size:2,pack:'팩',image:'rice'},
 {name:'손만두',amount:12,unit:'개',size:6,pack:'봉',image:'dumplings'},
 {name:'소고기국',amount:4,unit:'인분',size:1,pack:'팩',image:'soup'}
]
export const packCounts = orders.map(({amount,size})=>Math.ceil(amount/size))
const shader = `
@group(0) @binding(0) var<storage,read> orders: array<vec2u>;
@group(0) @binding(1) var<storage,read_write> packs: array<u32>;
@compute @workgroup_size(32)
fn count(@builtin(global_invocation_id) id: vec3u) {
 let i = id.x;
 if (i >= arrayLength(&orders)) { return; }
 let pair = orders[i];
 packs[i] = (pair.x + pair.y - 1u) / pair.y;
}`

export async function checkPacking(device) {
 const input = new Uint32Array(orders.flatMap(o=>[o.amount,o.size]))
 const size = orders.length * 4
 const module = device.createShaderModule({code:shader})
 const pipeline = await device.createComputePipelineAsync({
  layout:'auto', compute:{module, entryPoint:'count'}
 })
 const usage = GPUBufferUsage
 const data = device.createBuffer({size:input.byteLength,usage:usage.STORAGE|usage.COPY_DST})
 const out = device.createBuffer({size,usage:usage.STORAGE|usage.COPY_SRC})
 const read = device.createBuffer({size,usage:usage.MAP_READ|usage.COPY_DST})
 try {
  device.queue.writeBuffer(data,0,input)
  const group = device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
   entries:[data,out].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const encoder = device.createCommandEncoder()
  const pass = encoder.beginComputePass()
  pass.setPipeline(pipeline)
  pass.setBindGroup(0,group)
  pass.dispatchWorkgroups(Math.ceil(orders.length/32))
  pass.end()
  encoder.copyBufferToBuffer(out,0,read,0,size)
  device.queue.submit([encoder.finish()])
  await read.mapAsync(GPUMapMode.READ)
  const result = Array.from(new Uint32Array(read.getMappedRange()))
  read.unmap()
  if(result.some((v,i)=>v!==packCounts[i]))throw Error('포장 수량 불일치')
  return result
 } finally {
  data.destroy()
  out.destroy()
  read.destroy()
 }
}
