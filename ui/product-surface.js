// Mesh pigment alpha is a material key, not transparency. Coordinates stay
// in object space while the camera and the specular highlights orbit the dish.
const detail=`
 f32 key=floor(m*255.+.5);
 vec2f uv=vec2f(p.x+.51*p.z,p.z-.72*p.y);
 f32 power=1.;
 vec2f cell=vec2f(0.);
 f32 mixIn=0.;
 if(kind<3.5){
  if(key==85.){
   // Dumpling skin
   mixIn=.58;power=2.8;
  }else if(key==187.||key==242.||key==250.){
   cell=vec2f(1.,0.);mixIn=.45;power=2.12;
   if(kind>1.5){mixIn=.25;}
  }else if(key==104.){
   cell=vec2f(2.,0.);mixIn=.77;power=3.;
  }else if(key==222.||key==204.){
   cell=vec2f(2.,1.);mixIn=.24;
  }
 }else if(kind<4.5){
  if(key==122.){
   cell=vec2f(0.,2.);mixIn=.84;uv=p.xz;power=1.15;
  }else if(key==51.||key==115.){
   cell=vec2f(1.,2.);mixIn=.79;uv=vec2f(p.x+p.z,p.y);power=1.98;
  }
 }else if(kind<5.5){
  uv=vec2f(p.x+p.z*.83,p.y-p.z*.72);power=1.67;
  cell=vec2f(2.,1.);mixIn=.61;
  if(key==84.||key==120.){cell.x=0.;mixIn=.89;}
  if(key==158.||key==128.){cell.x=1.;mixIn=.8;}
 }else{
  uv=vec2f(p.x+p.z,p.y);power=2.;
  cell=vec2f(2.,2.);mixIn=.68;
  if(key==201.||key==199.||key==148.||key==217.){cell.y=1.;}
 }
 vec2f coords=(cell+.035+.93*abs(fract(uv*power*.5)*2.-1.))/3.;
 vec3f texel=readDetail(coords,mip);
 f32 luma=dot(texel,vec3f(.28,.61,.11));
 f32 response=.68+.72*luma;
 if(cell.y==2.){response=.43+1.76*luma;}
 if(cell.y==1.&&cell.x<1.5){response=.58+1.37*luma;}
 if(cell.x==2.&&cell.y==0.){response=.31+2.07*luma;}
 vec3f base=rgb*response;
 if(kind==5.&&cell.y==1.&&cell.x<1.5){
  base=rgb*vec3f(.54,.57,.6)+texel*.6;
 }
 vec3f result=mix(rgb,base,mixIn);
 // Orthographic projections measured against the six physical meshes. Mask
 // vertical edges and undersides so details never stretch across the plate.
 if(kind<3.5&&key!=207.&&key!=204.&&key!=222.&&key!=119.){
  vec2f offset=vec2f(.25,.25);
  if(kind==2.){offset.x=.75;}
  if(kind==3.){offset.y=.75;}
  vec3f glaze=dishColour(offset+p.xz*.235,max(0.,mip-.12));
  f32 matchColour=1.-smoothstep(.31,.74,length(glaze-rgb));
  f32 mask=smoothstep(.0,.65,normal.y)*smoothstep(-.14,.04,p.y);
  result=mix(result,glaze*(.71+rgb*.37),mask*(.19+.68*matchColour));
 }else if(kind==4.){
  vec2f sampleUV=vec2f(.75)+vec2f(p.x,-p.y)*.2625;
  vec3f finish=dishColour(sampleUV,max(0.,mip-.3));
  f32 facing=smoothstep(.03,.48,normal.z+.45*normal.y);
  result=mix(result,finish*(.93+.26*rgb),facing*.89);
 }else if(kind==6.&&key==251.){
  f32 ring=length(p.xy-vec2f(.126,-.037));
  vec3f coat=vec3f(.1,.25,.39)*(.52+.36*cos(ring*53.));
  result=coat+vec3f(.22,.04,.16)*smoothstep(.11,.25,ring);
 }
 return result;
`
export const wgProduct=`
@group(0) @binding(1) var sheen:sampler;
@group(0) @binding(2) var detailMap:texture_2d<f32>;
@group(0) @binding(3) var dishMap:texture_2d<f32>;
fn dishColour(uv:vec2f,lod:f32)->vec3f{return textureSampleLevel(dishMap,sheen,uv,lod).rgb;}
fn readDetail(uv:vec2f,lod:f32)->vec3f{return textureSampleLevel(detailMap,sheen,uv,lod).rgb;}
fn finishSurface(rgb:vec3f,p:vec3f,m:f32,kind:f32,mip:f32,normal:vec3f)->vec3f{${detail.replace(/(vec[23]f|f32) (\w+)=/g,'var $2=')}}
`
export const glProduct=`
uniform highp sampler2D detailMap;
uniform vec4 camera[3];
uniform highp sampler2D dishMap;
vec3 dishColour(vec2 uv,float lod){return textureLod(dishMap,uv,lod).rgb;}
vec3 readDetail(vec2 uv,float lod){return textureLod(detailMap,uv,lod).rgb;}
vec3 finishSurface(vec3 rgb,vec3 p,float m,float kind,float mip,vec3 normal){${detail.replaceAll('vec3f','vec3').replaceAll('vec2f','vec2').replaceAll('f32','float')}}
`
