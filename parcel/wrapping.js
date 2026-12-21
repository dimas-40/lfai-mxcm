// The ribbon, gilt lines and paper keep their weave through the lid and panel
// animations. Coordinates here are the positions before the hinges move.
const fn=`
 vec2f uv=vec2f(localP.x+localP.z*.83,localP.y-.72*localP.z);
 f32 facet=abs(dot(eye,n));
 f32 edge=pow(1.-clamp(facet,0.,1.),3.);
 f32 soft=pow(max(0.,dot(n,normalize(eye+vec3f(-.4,.74,.51)))),14.);
 f32 strip=pow(.5+.5*cos(dot(reflect(-eye,n),vec3f(6.,13.,7.))+localP.y*.9),7.);
 f32 index=clamp(tag-4.,0.,2.);
 if(tag==5.){index=2.;}
 if(tag==6.){index=1.;}
 vec2f cell=vec2f(index,1.);
 f32 scale=.17;
 if(tag==7.){cell=vec2f(0.);scale=.86;}
 vec2f coord=(cell+.036+.928*abs(fract(uv*scale)*2.-1.))/3.;
 vec3f weave=fibre(coord,clamp(mip,0.,4.));
 f32 light=dot(weave,vec3f(.3,.57,.13));
 vec3f gold=vec3f(1.,.78,.41);
 if(tag==4.){
  f32 bounce=.54+.41*max(n.y,0.)+.12*max(n.z,0.);
  return (weave*.82+base*.4)*bounce+vec3f(.49,.69,.8)*(.14*edge+.053*strip+.16*soft);
 }
 if(tag==5.){
  return weave*(.57+.43*strip+.31*soft)+gold*(.21+.37*edge)+base*.18;
 }
 if(tag==6.){
  return weave*(.62+.38*facet)+base*vec3f(.21,.25,.38)+vec3f(1.,.46,.25)*(.13*strip+.29*soft+.24*edge);
 }
 return base*(.51+.72*light)+vec3f(1.,.82,.56)*soft*.15;
`
export const wgWrapping=`
@group(0) @binding(9) var detailMap:texture_2d<f32>;
fn fibre(uv:vec2f,lod:f32)->vec3f{return textureSampleLevel(detailMap,materialSampler,uv,lod).rgb;}
fn wrapSurface(tag:f32,localP:vec3f,base:vec3f,eye:vec3f,n:vec3f,mip:f32)->vec3f{${fn.replace(/(vec[23]f|f32) (\w+)=/g,'var $2=')}}
`
export const glWrapping=`
in vec3 localP;
uniform highp sampler2D detailMap;
vec3 fibre(vec2 uv,float lod){return textureLod(detailMap,uv,lod).rgb;}
vec3 wrapSurface(float tag,vec3 localP,vec3 base,vec3 eye,vec3 n,float mip){${fn.replaceAll('vec3f','vec3').replaceAll('vec2f','vec2').replaceAll('f32','float')}}
`
