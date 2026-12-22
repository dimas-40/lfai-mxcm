// Fourth colour byte is the material ID in the original Comfy mesh.
const presets={
 74:[.49,0,1.04],85:[.39,0,1.12],104:[.56,0,1.03],119:[.36,0,1.04],
 126:[.51,0,1.12],187:[.245,0,1.08],204:[.32,.21,1],
 207:[.23,.07,1.02],222:[.29,.43,1.12],242:[.135,0,1.09],250:[.21,0,1.1]
}
export function meal(T,{pos,indices}){
 const geometry=new T.BufferGeometry()
 const coords=new Float32Array(pos.buffer,pos.byteOffset,pos.byteLength/4)
 const packed=new Int8Array(pos.buffer,pos.byteOffset,pos.byteLength)
 const p=[],c=[],batches=new Map(),materials=[]
 for(let i=0;i<pos.length;i+=20){
  const a=i>>2,id=pos[i+19],prop=presets[id]||[.4,0,1]
  const x=coords[a],y=coords[a+1],z=coords[a+2]
  // Preserve the liquid level and the pot foot. Vary highlights on the food only.
  const grain=id===85?.042:id===104?.058:id===187?.012:0
  const d=Math.sin(x*317+z*178+y*93)*Math.cos(z*413+x*97)
  const occlusion=pos[i+15]?Math.max(.58,packed[i+15]/127):1
  const gain=prop[2]*occlusion*(1+grain*d)
  p.push(x,y,z)
  for(let j=0;j<3;j++){
   c.push(Math.pow(pos[i+16+j]/255,2.06)*gain)
  }
 }
 for(let i=0;i<indices.length;i+=3){
  const id=pos[indices[i]*20+19]
  if(!batches.has(id))batches.set(id,[])
  batches.get(id).push(indices[i],indices[i+1],indices[i+2])
 }
 const order=[]
 for(const [id,tris] of batches){
  const [roughness,metalness]=presets[id]||[.4,0]
  geometry.addGroup(order.length,tris.length,materials.length)
  for(const v of tris)order.push(v)
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
  mat.name='food-'+id
  materials.push(mat)
 }
 for(const [key,v] of [['position',p],['color',c]])geometry.setAttribute(key,new T.Float32BufferAttribute(v,3))
 geometry.setIndex(order)
 // The legacy shader flipped packed normals toward the camera. Those normals
 // point down into the broth. Rebuild them from the triangle winding here.
 geometry.computeVertexNormals()
 geometry.computeBoundingBox()
 return new T.Mesh(geometry,materials)
}
