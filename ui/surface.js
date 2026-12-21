// Shared fragment material library. Material ids 0–7 belong to the parcel game.
// Keep both renderers on the same analytic BRDF and metre-scale surface coordinates.
const body=`
 vec3f eye=normalize(viewDir);
 vec3f origin=p;
 if(vehicle>0.5){origin.x-=shiftX;}
 vec3f refl=reflect(-eye,n);
 f32 f=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
 f32 tiny=fract(52.982*fract(dot(floor(origin*340.),vec3f(.06711,.00584,.0391))))-.5;
 f32 soft=fract(52.982*fract(dot(floor(origin*48.),vec3f(.06711,.00584,.0391))))-.5;
 f32 row=origin.x+origin.z*.37;
 f32 edge=abs(fract((row+.1)/3.)-.5);
 f32 lamp=1./(1.+7.*(p.y-1.76)*(p.y-1.76)+3.*p.z*p.z+11.*edge*edge);
 vec3f sky=mix(vec3f(.41,.47,.56),vec3f(.135,.218,.375),dusk);
 vec3f amber=vec3f(1.,.511,.195);
 vec3f key=vec3f(1.,.804,.62);
 vec3f base=day*mix(vec3f(1.),vec3f(.48,.54,.68)+sky*max(0.,n.y),dusk);
 vec3f lit=base+(.15+col)*amber*lamp*(.46+dusk*1.12);
 f32 streak=pow(.5+.5*cos(refl.y*26.+refl.x*5.+origin.y*6.),9.);
 vec3f outRgb=lit;
 if(tag<8.5){
  f32 wet=.65+.17*sin(p.x*19.+sin(p.z*22.))+.28*soft;
  f32 rx=p.x-p.z*eye.x*.55+.065*soft;
  f32 r1=abs(fract((rx+1.5)/3.02)-.5);
  f32 r2=abs(fract((rx+.55)/1.52)-.5);
  f32 shine=wet*(.18/(1.+220.*r1*r1)+.56/(1.+840.*r2*r2));
  vec2f under=abs(vec2f(p.x+.247-shiftX,p.z-2.716));
  f32 contact=(1.-smoothstep(1.41,2.29,under.x))*(1.-smoothstep(.55,1.22,under.y));
  f32 beam=1./(1.+pow(abs(p.x-shiftX-2.5),2.)*1.3+pow(abs(under.y-.53),2.)*36.);
  outRgb=(col*(.67-.28*dusk+.17*tiny+.086*soft)+sky*(.19+f*.21)+dusk*(amber*shine+key*beam*.68))*(1.-contact*.83);
 }else if(tag<9.5){
  f32 grain=sin(row*74.+sin(p.y*3.+row*9.)*2.);
  outRgb=lit*(.82+.108*grain+.14*soft+.09*tiny)+key*streak*.046;
 }else if(tag<10.5){
  outRgb=lit*(.65+.2*refl.y+.04*tiny)+col*(sky*.56+key*(streak*.53+.18*f))+.08*sky;
 }else if(tag<11.5){
  outRgb=lit*(.97+.036*tiny)+(.052+.24*f)*key*streak+col*sky*.21;
  if(vehicle>.5){outRgb+=col*key*(.15+.065*sin(p.y*5.));}
 }else if(tag<12.5){
  f32 band=smoothstep(-.25,.66,refl.y+origin.y*.42-.46);
  f32 windows=pow(.5+.5*cos(row*11.+refl.x*8.+p.y*3.),7.);
  outRgb=col*.35+sky*(.21+.68*band+f*.73)+key*(.17*windows+.32*streak)*band;
 }else if(tag<13.5){
  outRgb=col*(.93+.19*dusk)+key*lamp*.18;
 }else if(tag<14.5){
  f32 panes=.53+.27*sin(floor(origin.x*3.33)*25.+.8)+.18*cos(origin.y*3.);
  outRgb=col*key*(.38+.89*panes)+sky*(.14+.63*f)+streak*.042;
 }else if(tag<15.5){
  outRgb=lit*(.87+.119*tiny+.094*soft)+sky*streak*(.07+.19*f);
  if(p.y<.23 && vehicle<.5){outRgb+=amber*dusk*(.22+.16*soft)*exp(-p.z*p.z*1.68);}
 }else if(tag<16.5){
  f32 folds=sin(row*43.+sin(origin.y*2.));
  outRgb=lit*(.96+.088*folds+.1*tiny)+col*key*(.15+.15*lamp);
 }else{
  f32 rib=.93+.07*sin(origin.y*162.);
  outRgb=col*key*1.42*rib+key*(.38-.33*f);
 }
 return outRgb;
`
export const wgStreet=`
fn street(tag:f32,p:vec3f,n:vec3f,col:vec3f,day:vec3f,viewDir:vec3f,shiftX:f32,dusk:f32,vehicle:f32)->vec3f{
`+body.replace(/(vec[23]f|f32) (\w+)=/g,'var $2=')+'}'
export const glStreet=`
 in vec3 rgb,world,faceN,pigment,baseDay;
 in vec2 streetId;
 out vec4 outColor;
 vec3 street(float tag,vec3 p,vec3 n,vec3 col,vec3 day,vec3 viewDir,float shiftX,float dusk,float vehicle){
`+body.replaceAll('vec3f','vec3').replaceAll('vec2f','vec2').replaceAll('f32','float')+`
 }
 void main(){
  vec3 c=rgb;
  if(streetId.y>=8.){
   c=street(streetId.y,world,normalize(faceN),pigment,baseDay,d.xyz,fx.z,fx.y,float(streetId.x==4.));
   if(streetId.x==fx.w)c+=vec3(.06,.034,.01);
  }
  outColor=vec4(c,1.);
 }
`
