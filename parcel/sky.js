// A low-frequency environment pass behind the gift. Only redraw it when
// the field of view changes. The same panorama lights the truck and the market.
export function paintSky(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
 if(!gl){canvas.hidden=true;return}
 const program=gl.createProgram()
 function compile(kind,src){
  const shader=gl.createShader(kind)
  gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
  gl.compileShader(shader)
  gl.attachShader(program,shader)
 }
 compile(gl.VERTEX_SHADER,`
 out vec2 screen;
 void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  screen=p;
  gl_Position=vec4(p*2.-1.,0.,1.);
 }`)
 compile(gl.FRAGMENT_SHADER,`
 in vec2 screen;
 out vec4 color;
 uniform highp sampler2D sky;
 uniform vec3 view;
 void main(){
  vec2 q=screen-.5;
  vec3 ray=normalize(vec3(q.x*view.x,q.y,1.25));
  float u=atan(ray.x,ray.z)*.48+.57+view.y*.15915;
  float v=.495-ray.y*1.19+view.z*.13;
  vec3 skyLight=textureLod(sky,vec2(abs(fract(.5*u)*2.-1.),clamp(v,.02,.98)),1.65).rgb;
  float dusk=smoothstep(.04,.3,screen.y)*(1.-smoothstep(.52,.9,screen.y));
  float right=mix(1.,smoothstep(.1,.88,screen.x),smoothstep(.91,1.4,view.x));
  vec3 haze=vec3(.021,.043,.068);
  color=vec4(haze+skyLight*(.1+.59*dusk)*(.42+.58*right),1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){canvas.hidden=true;return}
 const view=gl.getUniformLocation(program,'view')
 const texture=gl.createTexture()
 let yaw=.54,pitch=.49,lastAngle,lastPitch,loaded=false
 function draw(){
  if(!loaded||document.hidden)return
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const scale=Math.min(1,1000/w,880/h)
  const width=Math.round(scale*w),height=Math.round(scale*h)
  if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
  gl.viewport(0,0,width,height)
  gl.useProgram(program)
  gl.uniform3f(view,w/h,yaw,pitch)
  gl.drawArrays(gl.TRIANGLES,0,3)
  lastAngle=yaw;lastPitch=pitch
 }
 const image=new Image()
 image.onload=()=>{
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  loaded=true;draw()
 }
 image.onerror=()=>{canvas.hidden=true}
 image.src=new URL('../assets/street/sky.webp',import.meta.url)
 new ResizeObserver(draw).observe(canvas)
 document.addEventListener('visibilitychange',draw)
 canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true})
 document.querySelector('#world').addEventListener('sky-rotation',({detail})=>{
  yaw=detail[0];pitch=detail[1]
  if(Math.abs(lastAngle-yaw)>.012||Math.abs(lastPitch-pitch)>.016)draw()
 })
}
