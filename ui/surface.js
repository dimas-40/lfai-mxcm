import {uniforms} from './street-maps.js?v=street60'
// The two backends sample identical metre-space projections. The atlas inset
// protects each quadrant even at grazing angles and on a phone display.
const panorama=`
 vec3f ray=normalize(dir);
 f32 az=atan2(ray.x,ray.z)*.54+.48;
 vec2f uv=vec2f(abs(fract(az*.5)*2.-1.),clamp(.54+ray.y*1.08,.01,.99));
 vec3f light=readMap2(uv,lod);
 return light*mix(vec3f(1.1,1.07,1.025),vec3f(.38,.51,.7),dusk)+vec3f(.025,.033,.049);
`
const kitchen=`
 vec2f cell=vec2f(step(.5,fract(index*.5)),step(1.5,index));
 vec2f coords=clamp(uv,vec2f(.018),vec2f(.982));
 return readMap1((cell+coords)*.5,lod);
`
const body=`
 vec3f eye=normalize(viewDir);
 vec3f origin=p;
 if(vehicle>0.5){origin.x-=shiftX;}
 vec3f refl=reflect(-eye,n);
 f32 f=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
 f32 tiny=fract(52.982*fract(dot(floor(origin*340.),vec3f(.06711,.00584,.0391))))-.5;
 f32 row=origin.x+origin.z*.37;
 f32 shop=clamp(floor(p.x/3.)+2.,0.,3.);
 f32 sx=p.x-(shop*3.-4.5);
 f32 nearBulb=abs(abs(sx)-1.22);
 f32 lamp=1./(1.+10.*(p.y-1.82)*(p.y-1.82)+3.*p.z*p.z+9.*nearBulb*nearBulb);
 vec3f cool=mix(vec3f(.89,.94,1.),vec3f(.3,.43,.65),dusk);
 vec3f amber=vec3f(1.,.515,.21);
 vec3f key=vec3f(1.,.836,.64);
 vec3f base=day*cool*(.76+.23*max(0.,n.y));
 vec3f lit=base+(.13+col)*amber*lamp*(.68+dusk*.95);
 f32 streak=pow(.5+.5*cos(refl.y*22.+refl.x*5.+origin.y*6.),9.);
 vec2f uv=vec2f(origin.x,origin.z);
 if(abs(n.y)<.65){
   uv=vec2f(origin.x,-origin.y);
   if(abs(n.x)>.68){uv.x=origin.z;}
 }
 f32 lod=clamp(mip,0.,4.);
 vec3f outRgb=lit;
 if(tag<8.5){
  // Broken reflections on the wet road, projected back to the shopfront.
  vec3f tar=readMap0(vec2f(.012,.512)+fract(origin.xz*.345)*.476,lod);
  f32 grit=tar.g+.065*tiny;
  f32 wet=smoothstep(.18,.49,grit);
  f32 rx=p.x-eye.x*max(p.z,0.)/max(.2,eye.z)+.38*(grit-.3);
  f32 id=clamp(floor(rx/3.)+2.,0.,3.);
  f32 dx=rx-id*3.+4.5;
  f32 py=(p.z+.35)*eye.y/max(.27,eye.z)+grit*.72;
  vec3f mirror=shopLight(id,vec2f(dx*.34+.5,1.57-py*.68),4.);
  f32 line=abs(abs(dx)-1.2);
  f32 shine=1./(1.+line*line*82.);
  vec2f under=abs(vec2f(p.x+.247-shiftX,p.z-2.716));
  f32 contact=(1.-smoothstep(1.44,2.29,under.x))*(1.-smoothstep(.56,1.12,under.y));
  f32 beam=1./(1.+pow(abs(p.x-shiftX-2.5),2.)*1.3+pow(abs(under.y-.53),2.)*36.);
  f32 shops=(1.-smoothstep(5.7,6.7,abs(rx)))*smoothstep(.1,.5,eye.z);
  vec3f indirect=mix(vec3f(.18,.24,.31),mirror*.83+amber*shine*.68,shops);
  vec3f road=tar*(.35+.36*wet)*cool+col*cool*.16+vec3f(.035,.05,.07);
  outRgb=(road+(indirect*(.12+.7*wet)+key*beam*.57)*(.41+.46*dusk+.56*f))*(1.-contact*.86);
  outRgb*=.72+smoothstep(1.18,1.84,p.z)*.28;
  if(col.r>.55){outRgb=mix(outRgb,col*cool,.54+.28*wet);}
  outRgb=mix(outRgb,vec3f(.1,.125,.17)*cool,smoothstep(6.,14.,length(p.xz)));
 }else if(tag<9.5){
  vec3f timber=readMap0(vec2f(.014)+fract(uv*vec2f(.44,.88))*.472,lod);
  outRgb=lit*(.41+timber*vec3f(1.47,1.82,2.1))+key*streak*.024;
 }else if(tag<10.5){
  vec3f metal=readMap3(vec2f(.016,.516)+fract(uv*.51+refl.xy*.43)*.468,lod);
  outRgb=lit*.48+col*(.15+metal*(.21+.5*max(0.,refl.y)+.32*f)+key*streak*.42);
 }else if(tag<11.5){
  vec3f sky=panorama(-refl,dusk,3.);
  f32 band=.54+.21*sin(6.*origin.y+refl.y*1.7)+.06*tiny;
  outRgb=lit*.84+sky*(.075+.36*f+.2*band)+key*streak*.054;
  if(vehicle>.5&&col.r>.78){
   f32 trim=1.-smoothstep(.59,.84,abs(origin.y-1.51));
   outRgb=col*(.30+.36*trim+.12*n.y)*(cool*.77+.35)+sky*(.12+.15*f)+key*pow(streak,4.)*.08;
  }
  if(vehicle>.5 && col.g>col.r*1.7){
   vec3f coat=readMap3(vec2f(.516)+fract(uv*vec2f(.48,.68)+refl.xy*.13)*.468,lod);
   outRgb=outRgb*.6+coat*(.34+.27*band)+sky*f*.33;
  }
 }else if(tag<12.5){
  vec3f glass=panorama(-refl+vec3f(0.,.1-.17*origin.y,.0),dusk,1.3);
  outRgb=col*.38+glass*(.34+f*.48)+key*streak*.033;
 }else if(tag<13.5){
  outRgb=col*(.95+.18*dusk)+key*lamp*.12;
 }else if(tag<14.5){
  vec2f sash=vec2f(fract(sx/1.33),clamp((4.37-p.y)/1.16,0.,1.));
  vec3f paper=readMap3(vec2f(.013+.5*step(1.5,shop),.013)+sash*.474,lod);
  outRgb=paper*(.79+.19*dusk)+panorama(-refl,dusk,3.)*(.05+.15*f);
 }else if(tag<15.5){
  vec3f stone=readMap0(vec2f(.015,.515)+fract(uv*.51)*.47,lod);
  outRgb=lit*(.64+stone+.082*tiny)+cool*streak*.034;
  if(p.y<.23 && vehicle<.5){outRgb+=amber*(.055+.11*dusk)*lamp;}
 }else if(tag<16.5){
  f32 folds=sin(row*43.+sin(origin.y*2.));
  outRgb=lit*(.84+.068*folds+.09*tiny)+col*key*(.11+.15*lamp);
 }else if(tag<17.5){
  f32 rib=.93+.07*sin(origin.y*162.);
  f32 side=pow(max(0.,dot(n,eye)),2.);
  outRgb=col*key*(.87+.81*side+.13*dusk)*rib+key*(.053+.38*side);
 }else if(tag<18.5){
  vec3f slate=readMap0(vec2f(.514,.014)+fract(vec2f(origin.x,origin.z)*.641)*.472,lod);
  outRgb=slate*cool*(.49+.24*n.y+.14*streak)+lit*.3+cool*f*.09;
 }else if(tag<19.5){
  vec3f brick=readMap0(vec2f(.514)+fract(uv*.46)*.472,lod);
  outRgb=brick*(cool*.62+amber*lamp*.48)+lit*.29;
 }else if(tag<20.5){
  vec2f back=vec2f(.5+sx/2.81,(2.10-p.y)/1.25);
  vec3f room=shopLight(shop,back,lod);
  outRgb=room*(.97+.16*dusk)*(1.-.34*smoothstep(1.05,1.47,abs(sx)));
 }else if(tag<21.5){
  f32 x=origin.x+.247;
  f32 z=origin.z-2.716;
  f32 y=origin.y;
  vec2f coord=vec2f((x-.63)/1.35+.025,(1.976-y)*.68);
  vec2f cell=vec2f(0.);
  if(x<0.){
   cell=vec2f(1.);
   coord=vec2f(.5+z*.64,(2.34-y)*.6);
  }else if(abs(n.x)>.74){
   cell.x=1.;
   coord=vec2f(.5-z*.69,(2.-y)*.587+.021);
  }
  vec3f paint=readMap4((cell+clamp(coord,vec2f(.025),vec2f(.975)))*.5,lod);
  vec3f spec=panorama(-refl,dusk,2.6)*(.045+f*.39+.17*step(1.25,y));
  outRgb=paint*(.72+cool*.33)+spec;
  if(x>1.8&&abs(n.x)>.77){
   f32 led=length(vec2f((abs(z)-.556)*9.,(y-.985)*17.));
   outRgb+=key*(.14+1.75*dusk)/(1.+led*led);
  }
 }else if(tag<22.5){
  f32 x=origin.x+.247;
  vec2f rim=vec2f(x-mix(-1.291,1.31,step(0.,x)),.399-origin.y);
  vec3f rubber=readMap4(vec2f(.25,.75)+rim*.656,lod);
  outRgb=mix(col*.45,rubber*(.7+.18*cool)+.04*streak,smoothstep(.1,.68,abs(n.z)));
 }
 return outRgb;
`
const gl=s=>s.replaceAll('vec3f','vec3').replaceAll('vec2f','vec2').replaceAll('f32','float').replaceAll('atan2','atan')
const wg=s=>s.replace(/(vec[23]f|f32) (\w+)=/g,'var $2=')
export const wgStreet=`
@group(0) @binding(3) var materialSampler:sampler;
`+uniforms.map((map,i)=>`
@group(0) @binding(${i+4}) var ${map}:texture_2d<f32>;
fn readMap${i}(uv:vec2f,l:f32)->vec3f{return textureSampleLevel(${map},materialSampler,uv,l).rgb;}
`).join('')+`
fn panorama(dir:vec3f,dusk:f32,lod:f32)->vec3f{${wg(panorama)}}
fn shopLight(index:f32,uv:vec2f,lod:f32)->vec3f{${wg(kitchen)}}
fn street(tag:f32,p:vec3f,n:vec3f,col:vec3f,day:vec3f,viewDir:vec3f,shiftX:f32,dusk:f32,vehicle:f32,mip:f32)->vec3f{${wg(body)}}
`
export const streetFragment=(extra="",finish="")=>uniforms.map((map,i)=>`
 uniform highp sampler2D ${map};
 vec3 readMap${i}(vec2 uv,float l){return textureLod(${map},uv,l).rgb;}
`).join('')+`
 in vec3 rgb,world,faceN,pigment,baseDay;
 flat in vec2 streetId;
 out vec4 outColor;
 vec3 panorama(vec3 dir,float dusk,float lod){${gl(panorama)}}
 vec3 shopLight(float index,vec2 uv,float lod){${gl(kitchen)}}
 vec3 street(float tag,vec3 p,vec3 n,vec3 col,vec3 day,vec3 viewDir,float shiftX,float dusk,float vehicle,float mip){${gl(body)}}
 ${extra}
 void main(){
  vec3 c=rgb;
  float mip=log2(max(1.,length(fwidth(world))*149.));
  if(streetId.y>22.5){c=panorama(world,fx.y,0.);}
  else if(streetId.y>=8.){
   c=street(streetId.y,world,normalize(faceN),pigment,baseDay,d.xyz+(centre.xyz-world)*d.w,fx.z,fx.y,float(streetId.x==4.),mip);
   if(streetId.x==fx.w)c+=vec3(.045,.023,.006);
  }
  ${finish}
  outColor=vec4(c,1.);
 }`
