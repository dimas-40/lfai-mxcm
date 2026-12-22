// All dimensions are metres. The bowls, serving board and counter share
// a horizontal support plane, including during camera moves.
export const surfaceY=-.65
export const boardHeight=.027

export function station(aspect){
 // Keep the surface level. Adapt horizontal blocking to the screen on resize.
 const width=Math.max(.62,Math.min(1.94,aspect*.663))
 return {x:-width,z:.365,radius:.241,top:surfaceY+boardHeight}
}
export function setDish(mesh,table,turn,station,floorY,rotation){
 const {x,z,radius,top}=station
 table.position.set(x,floorY,z)
 turn.position.set(x,top,z)
 turn.rotation.set(0,0,0)
 mesh.position.set(0,-mesh.geometry.boundingBox.min.y*radius,0)
 mesh.rotation.set(0,rotation,0)
 mesh.scale.setScalar(radius)
}
export function makeCounter(T,table,turn,floorY){
 const mt=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const brass=mt(0xb98c50,.31,.76),walnut=mt(0x48291d,.51)
 const stone=mt(0x283337,.54),ebony=mt(0x211c1a,.58),edge=mt(0x78452d,.41)
 const cylinder=(to,y,r1,r2,h,m)=>{
  const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,72),m)
  o.position.y=y;to.add(o)
 }
 const top=surfaceY-floorY
 cylinder(table,.024,.345,.358,.048,stone)
 cylinder(table,.052,.333,.338,.009,brass)
 cylinder(table,top*.5,.295,.30,top-.082,walnut)
 const slats=new T.InstancedMesh(new T.BoxGeometry(.015,top-.15,.012),edge,96)
 const matrix=new T.Matrix4()
 for(let i=0;i<96;i++){
  const a=i*Math.PI/48
  matrix.makeRotationY(a);matrix.setPosition(Math.sin(a)*.302,top*.496,Math.cos(a)*.302)
  slats.setMatrixAt(i,matrix)
 }
 table.add(slats)
 cylinder(table,top-.083,.31,.31,.021,ebony)
 cylinder(table,top-.068,.316,.316,.006,brass)
 cylinder(table,top-.053,.37,.32,.025,walnut)
 cylinder(table,top-.039,.412,.395,.009,brass)
 cylinder(table,top-.02,.415,.415,.031,stone)
 cylinder(table,top-.0025,.411,.415,.005,stone)
 // The pivot is on the upper surface. Each dish is seated on its own minimum y.
 cylinder(turn,-.022,.272,.27,.010,ebony)
 cylinder(turn,-.015,.281,.279,.004,brass)
 cylinder(turn,-.008,.279,.282,.012,walnut)
 cylinder(turn,-.001,.215,.215,.002,ebony)
 // A pair of brass chopsticks and a ceramic rest sit beside the dish.
 const rest=new T.Mesh(new T.BoxGeometry(.088,.02,.022),stone)
 rest.position.set(.31,top+.01,-.062)
 table.add(rest)
 for(const x of [.300,.322]){
  const stick=new T.Mesh(new T.CylinderGeometry(.003,.0048,.248,12),brass)
  stick.rotation.x=Math.PI/2+.108
  stick.position.set(x,top+.0185,.005)
  table.add(stick)
 }
}
