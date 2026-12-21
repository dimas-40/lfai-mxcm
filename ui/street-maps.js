// Identical material slots on both backends. Minified levels keep roof tiles and
// window slats steady when the camera moves. The bitmap is released after upload.
export const names=['materials','kitchens','sky','trim','van']
export const uniforms=['surfaceMap','stallMap','horizonMap','trimMap','vanMap']
export function streetMaps(keys=names){
 return Promise.all(keys.map(async (name,i)=>{
  try{
   const response=await fetch(new URL('../assets/street/'+name+'.webp',import.meta.url),{signal:AbortSignal.timeout(7500)})
   if(!response.ok)throw Error(name)
   return await createImageBitmap(await response.blob())
  }catch{
   // The tour, picking and checkout still work after a lost texture request.
   const rgb=[[105,86,71],[156,90,44],[87,102,120],[146,130,105],[55,74,80],[80,76,72]][i]
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=2
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.fillRect(0,0,2,2)
   return canvas
  }
 }))
}
export function uploadGL(gl,program,maps,slots=uniforms){
 maps.forEach((source,i)=>{
  gl.activeTexture(gl.TEXTURE0+i)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.uniform1i(gl.getUniformLocation(program,slots[i]),i)
  source.close?.()
 })
}
export async function uploadGPU(device,maps){
 const format='rgba8unorm'
 const sampler=device.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear',addressModeU:'repeat'})
 const module=device.createShaderModule({code:`
  @group(0) @binding(0) var tex: texture_2d<f32>;
  @group(0) @binding(1) var filterTex: sampler;
  struct Quad { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
  @vertex fn vs(@builtin(vertex_index) index:u32)->Quad{
   let uv=vec2f(f32((index<<1u)&2u),f32(index&2u));
   return Quad(vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),uv);
  }
  @fragment fn fs(q:Quad)->@location(0) vec4f{return textureSample(tex,filterTex,q.uv);}`})
 const pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]}})
 const encoder=device.createCommandEncoder()
 const views=maps.map(source=>{
  const size=[source.width,source.height]
  const mipLevelCount=Math.min(7,1+Math.floor(Math.log2(Math.min(...size))))
  const texture=device.createTexture({format,size,mipLevelCount,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
  device.queue.copyExternalImageToTexture({source},{texture},size)
  source.close?.()
  const layer=i=>texture.createView({baseMipLevel:i,mipLevelCount:1})
  for(let i=1;i<mipLevelCount;i++){
   const pass=encoder.beginRenderPass({colorAttachments:[{view:layer(i),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]})
   pass.setPipeline(pipe)
   pass.setBindGroup(0,device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:layer(i-1)},{binding:1,resource:sampler}]}))
   pass.draw(3);pass.end()
  }
  return texture.createView()
 })
 device.queue.submit([encoder.finish()])
 return [sampler,...views]
}
