#include <metal_stdlib>
using namespace metal;
#include "maps.h"
typedef float2 V;
typedef float3 C;
typedef texture2d<float> Tex;
constexpr sampler sm(filter::linear,mip_filter::linear,address::clamp_to_edge);
constant C amber=C(1,.40,.066);
float S(float a,float b,float x){return smoothstep(a,b,x);}
float E(float a,float b,float x){float k=saturate((x-a)/(b-a));return k*k*k*(10.+k*(6.*k-15.));}
float out(float a,float b,float x){float v=saturate((b-x)/(b-a));return 1.-v*v*v;}
float sq(float x){return x*x;}
float beam(float x,float width){return exp(-sq(x/width));}
float rand1(V p){float3 r=fract(p.xyx*float3(.1031,.103,.0973));r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
V rot(V p,float a){return V(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
float rect(V p,V h,float r){V q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float ink(float d){return 1.-smoothstep(-.7,.7,d);}
void text(thread C &c,Tex type,V p,float4 g,V pos,float alpha=1.,float scale=1.,float rise=0.,float middle=0.){
 if(alpha<=0)return;
 V x=(p-pos-V(0,rise*sq(1.-alpha)))/scale+middle*g.zw;
 if(all(x>=0.)&&all(x<g.zw)){
 float4 val=type.sample(sm,(x+g.xy)/2048.,level(max(0.,-log2(scale*2.))));
 c=mix(c,val.rgb,val.w*alpha);
 }
}
void centered(thread C &c,Tex type,V p,float4 g,V pos,float alpha=1.,float scale=1.,float rise=0.){text(c,type,p,g,pos,alpha,scale,rise,.5);}
C glint(V v,float glow=1.){float l=length(v);return glow*(C(1.,.88,.51)*ink(l-8.)+amber*(beam(l,17.)+beam(l,42.)*.42+beam(l,135.)*.14)+C(1.,.4,.11)*beam(v.x,70.)*beam(v.y,1.3)*.34);}
// Orthographic camera in body coordinates. Intersect the front, reeded sidewall and individual inserts.
C medallion(C bg,V p,float t,Tex metal,Tex leaf,bool back=false){
 float dolly=out(-.055,1.52,t),swing=E(3.04,4.35,t),split=S(3.07,4.25,t);
 float r=mix(1455.,539.,dolly)-10.*t+42.*swing;
 V center=mix(V(897,597),V(1372,490),dolly)+V(-14.,18.)*t+V(172.,-372.)*swing;
 float ax=mix(.95,.603,dolly)-.022*t+.71*swing;
 float ay=mix(.18,.655,dolly)-.016*t-.44*swing;
 float z=mix(-.62,-.22,dolly)+.066*t-.16*swing;
 if(back){r=540.;center=V(1820.+(t-17.)*9,450.);ax=.58;ay=.58;z=.23+.032*(t-17.);}
 V screen=rot((p-center)/r,-z);
 float sa=sin(ax),ca=cos(ax),sb=sin(ay),cb=cos(ay);
 C coord=C(cb*screen.x,-sb*sa*screen.x+ca*screen.y,-sb*ca*screen.x-sa*screen.y);
 C dir=C(sb,cb*sa,cb*ca);
 V slope=dir.xy/dir.z;
 V flat=coord.xy-slope*coord.z;
 float spec=mix(-1.7,1.85,S(.04,2.63,t));
 float a=dot(dir.xy,dir.xy),b=dot(coord.xy,dir.xy);
 float h=b*b-a*(dot(coord.xy,coord.xy)-1.);
 float nearest=(-b+sqrt(max(h,0.)))/a;
 C edge=coord+dir*nearest;
 float flare=beam(flat.x+.44*flat.y-spec,.27);
 float gap=.174+split*.181;
 // Contact shadows and rim spill.
 bg*=1.-.62*exp(-2.1*dot(screen-V(.19,.42),screen-V(.19,.42)));
 bg+=C(.078,.027,.004)*beam(length(screen-V(.12,.21))-.93,.17);
 C ans=bg;
 for(int k=3;k>=0;k--){
  float top=-float(k)*gap;
  if(k==0)top+=.02;
  V uv=flat+top*slope;
  float radius=length(uv);
  if(radius<=1.){
   float tint=1.+.22*flare;
   if(k==0){
    float lod=clamp(log2(1220./r),0.,1.7);
    C f=metal.sample(sm,.5+uv/2.05,level(lod)).rgb;
    if(radius<.066)f=C(.24);
    f*=.64+.35*max(0.,(.4-float(uv.y)))+.30*flare;
    f+=C(.088)*flare+C(.15)*beam(radius-.974,.003);
    if(radius<.94){
     V l=flat+.064*slope;
     float shadow=leaf.sample(sm,.5+(flat+V(.012,-.02))/2.05,level(4.6)).w;
     f*=1.-.86*shadow;
     for(int j=0;j<=5;j++){
       float4 m=leaf.sample(sm,.5+(l-float(5-j)*.008*slope)/2.05,level(lod));
       C rgb=m.rgb*C(1.1,.84,.6);
       if(j<5)rgb=mix(C(.23,.092,.022),C(.82,.66,.51),.35+.32*sin(float(j)*2.+uv.x*8.+t));
       f=mix(f,rgb+flare*.12,m.w);
     }
    }
    ans=f;
   }else{
    float val=.093+.05*uv.x+.17*beam(radius-.96,.009)+.46*beam(radius-.985,.003)+.032*sin(radius*410.);
    ans=k==1?C(1.,.393,.045)*(.72+val):C(val)*tint;
   }
  }else if(h>=0.&&edge.z<=top&&edge.z>top-.151){
   float v=(top-edge.z)/.151;
   float theta=atan2(edge.y,edge.x);
   float ridge=cos(240.*theta-.35*k);
   float shine=.065+.45*beam(theta-.42,.34)+.45*beam(theta-1.50,.2)+.7*beam(theta-2.1,.14)+.9*beam(theta-.04,.088)+.82*beam(theta-1.16+sin(t*2.)*.27,.09);
   float val=.034+shine*(.06+.42*S(-.65,-.02,ridge)+.69*beam(ridge,.35))*(.35+.65*sin(v*3.14159));
   val+=shine*(.8*beam(v-.055,.027)+.53*beam(v-.93,.018)+.4*beam(v-.14,.02));
   ans=C(val)*C(1.,.975,.97);
   if(k==1) ans=C(1.,.39,.071)*(.75+val*1.3)+C(.65,.52,.29)*(beam(v-.07,.038)+beam(v-.935,.05)+.30*val);
   else if(k<3)ans+=C(.13,.044,.008)*max(0.,k==0?v-.56:.32-v);
  }
 }
 return ans;
}
C studio(V p,float t){
 V q=p/1200.;
 float e=S(.5,1.6,t)-S(3.1,4.5,t);
 float a=.043+.069*beam(length(q-V(1.16,.42)),.55)*(.49+.54*e)+.046*beam(length(q-V(.24,-.17)),.53);
 return C(a,a,a+.004)+C(.054,.017,.003)*e*beam(length(q-V(1.2,.8)),.31);
}
// A measured segment connects the treasury yield and dividend yield, in the same units.
void ruler(thread C &c,Tex type,V p,float t){
 float f=S(3.60,4.64,t),g=E(6.97,7.97,t);
 if(f<=0.||g>=1.)return;
 V q=p-V(145,800-92.*sq(1.-f)+g*85.);
 float x=q.x/1630.,at=round(x*60.);
 float len=fmod(at,10.)==0.?39.:fmod(at,5.)==0.?25.:15.;
 float a=S(x-.075,x+.04,f*1.1)*(1.-S(6.85,7.29,t));
 if(abs(x-.5)<=.501){
 c+=C(.25)*(beam(q.y,1.)+ink(rect(q-V(at*1630./60.,len*.5),V(.9,len*.5),.8)))*a;
 }
 {int n=int(clamp(round(x*6.),0.,6.));
 centered(c,type,q,ticks[n+2],V(float(n)*1630./6.,68.),a,1.15);
 }
 float y=1630.*5.02/6.,b=1630.*1.5054/6.,end=mix(y,b,E(4.32,5.59,t));
 float v=S(4.16,4.46,t)*(1.-S(6.85,7.29,t));
 float dx=q.x-y;
 c+=glint(V(dx,q.y),v);
 if(q.x>end&&q.x<y)c+=v*amber*(.97*beam(q.y,2.9)+.24*beam(q.y,16.)+.071*beam(q.y,80.));
 c+=glint(V(q.x-end,q.y),v*.72);
 centered(c,type,q,g_small2,V(y,-57),v);
 centered(c,type,q,g_small1,V(b,-57),S(5.32,5.67,t)*(1.-S(6.85,7.29,t)));
}
void histogram(thread C &c,Tex type,V u,float t){
 float show=S(7.12,7.83,t);
 V p=u-V(887,766);
 float width=914.,x=p.x/width;
 float y=p.y;
 float off=(1.-show)*75.;
 if(show<=0.)return;
 if(x>=0.&&x<=1.&&y<=0.&&y>=-405.){
  c+=C(.032)*show*(beam(fract(x*8.+.5)-.5,.008)+beam(fract(y/100.+.5)-.5,.008));
 }
 if(x>=-.002&&x<=1.002){
  float at=round(x*80.);
  float len=fmod(at,10.)==0?23.:fmod(at,5.)==0.?17.:10.;
  c+=C(.34)*show*(ink(rect(p-V(at*width/80.,len/2.),V(.65,len/2.),.55))+beam(y,.98));
  int n=int(clamp(floor(x*56.),0.,55.));float h=heights[n];
  float start=7.34+.98*float(n)/56.;
  float height=348.*h*out(start,start+.94,t);
  float dx=p.x-(n+.5)*width/56.;
  if(height>.1){
   float aa=ink(rect(V(dx,y+height*.5),V(6.48,height*.5),min(height*.5,5.2)));
   float bright=.22+.37*beam(dx+1.8,3.6)+.24*beam(dx+5.,.8)+.28*beam(y+height-1.2,2.);
   C bar=C(1,.987,.97)*bright*(.58-.44*y/height);
   float pulse=beam(t-(start+.52),.14);
   bar+=C(.32,.17,.083)*pulse;
   if(n==38)bar=mix(bar,amber*(1.+.62*beam(dx,4.)),S(9.18,9.46,t));
   c=mix(c,bar,aa);
  }
 }
 int tick=int(clamp(round(x*8.),0.,8.));
 centered(c,type,p,ticks[tick],V(tick*width/8.,49.+off),show);
 float threshold=(3.1311+2.)/8.*width;
 float current=(3.5146+2.)/8.*width;
 float d=p.x-threshold;
 float guide=S(8.25,8.83,t);
 if(y<=0.&&y>=-397.*guide){
  c=mix(c,C(.93),.88*beam(d,1.45)*step(.48,fract(-y/14.)));
  if(d>0.&&x<1.)c+=C(.086,.036,.008)*beam(d,156.);
 }
 float h=E(8.6,9.375,t),m=out(8.61,8.91,t);
 float pos=mix(12.,current,h),top=mix(-4.,-396.,S(8.81,9.375,t));
 if(y>=top&&y<0.)c+=amber*(beam(p.x-pos,2.45)*1.3+beam(p.x-pos,10.)*.4+beam(p.x-pos,29.)*.14)*m;
 c+=glint(p-V(pos,top),m*(1.+beam(t-9.38,.14)*1.6));
 centered(c,type,p,g_mark,V(current,-462.),S(9.32,9.67,t),1.,19.);
 text(c,type,p,g_legend,V(-6,88+off),show);
 text(c,type,p,g_band,V(596,88),guide,1.,18.);
 c+=C(.66)*step(.5,fract(p.x/13.))*ink(rect(p-V(565,106),V(20,.95),0.))*guide;
}
C first(C c,Tex type,Tex metal,Tex leaf,V p,float t){
 if(t<4.68){
  float exit=E(3.59,4.76,t);
  V q=p-V(960,600);
  q=rot(q,-.25*exit)+V(960,600)-V(1140.,694.)*exit;
  c=medallion(c,q,t,metal,leaf);
 }
 float lead=out(.69,1.44,t),reduce=E(3.32,4.52,t),next=E(6.89,7.93,t);
 float hide=1.-S(3.25,3.81,t),away=1.-S(6.73,7.17,t);
 text(c,type,p,g_label,V(118,336),out(.6,1.43,t)*hide,1.,45.);
 text(c,type,p,g_question,V(114,777),out(1.24,1.98,t)*hide,1.,72.);
 V from=mix(V(104.,394.),V(174.,412.),reduce);
 float size=mix(1.,.462,reduce);
 V move=from+V(0,160.*(1.-lead)-next*90.);
 text(c,type,p,g_yield5,move,lead*away,size);
 text(c,type,p,g_pc,move+V(582,139.-86.*reduce)*size,lead*away,size*mix(1.,1.48,reduce),0.);
 text(c,type,p,g_yieldlabel,V(177,324),S(3.79,4.29,t)*away,1.,30.);
 text(c,type,p,g_minus,V(604,431),S(4.23,4.62,t)*away,1.,47.);
 text(c,type,p,g_bondlabel,V(730,324),S(4.38,4.99,t)*away,1.,38.);
 text(c,type,p,g_bond,V(721,421),out(4.48,5.20,t)*away,1.,75.);
 text(c,type,p,g_equal,V(1261,426),S(5.23,5.58,t)*away,1.,28.);
 text(c,type,p,g_diff,V(1408,324),S(5.39,5.75,t)*away,1.,32.);
 ruler(c,type,p,t);
 V ans=mix(V(1399.,401.),V(106.,435.),next)-V(0.,130.*sin(next*3.14159));
 float ss=mix(.73,1.,next);
 float ok=out(5.53,6.22,t);
 text(c,type,p,g_spread,ans,ok,ss,70.);
 text(c,type,p,g_unit,ans+V(396.,147.)*ss,ok,ss,70.);
 if(t>7.08){
  histogram(c,type,p,t);
  text(c,type,p,g_high,V(117.,324.),out(7.72,8.33,t),1.,39.);
  text(c,type,p,g_math,V(117.,702.),out(7.64,8.27,t),1.,41.);
  float rank=S(9.39,9.96,t);
  c+=C(.19)*ink(rect(p-V(427,803),V(311.*rank,.65),0.));
  text(c,type,p,g_position,V(117,851),rank,1.,30.);
  text(c,type,p,g_ratio,V(385,839),out(9.61,10.14,t),1.,42.);
  text(c,type,p,g_low,V(596,849),out(9.80,10.32,t),1.,40.);
 }
 text(c,type,p,g_brand,V(113,90),out(.44,1.35,t),1.,28.);
 text(c,type,p,g_ft,V(118,1074),out(.92,1.69,t),1.,28.);
 return c;
}
C actual(Tex desktop,Tex detail,Tex type,V p,float t){
 float f=E(11.21,12.005,t);
 float z=mix(2.20,1.496,f);
 V pivot=mix(V(1517.,766.),V(1578.4,601.5),f);
 V site=(p-pivot)/z+V(1053.,401.);
 C c=desktop.sample(sm,site/V(1280.,920.),level(0.)).rgb;
 c=mix(c,C(.034),S(684.,713.,site.y));
 V mouse=mix(V(1153.,1020.),V(252.,637.),E(12.17,13.256,t));
 mouse.y-=108.*sin(E(12.17,13.256,t)*3.14159);
 float click=S(13.34,13.77,t);
 c+=amber*beam(length(p-mouse)-click*65.,2.)*(1.-click)*S(13.32,13.39,t);
 text(c,type,p,g_cursor,mouse-V(9.,9.),S(12.12,12.46,t)*(1.-S(13.41,13.64,t)),.75-.15*beam(t-13.36,.078));
 float popup=S(13.38,13.72,t),focus=E(13.51,14.36,t);
 if(popup>0.){
   float mag=mix(1.43,3.12,focus)+.08*S(14.36,16.25,t);
   V point=V(640,447.+19.*focus);
   V coord=(p-V(960.,600.+85.*(1.-popup)))/mag+point;
   C detailCol=detail.sample(sm,coord/V(1280.,920.),level(0.)).rgb;
   float spot=S(14.14,14.52,t);
   float shade=S(107.,150.,abs(coord.y-411.));
   detailCol*=1.-.23*shade*spot;
   float mask=1.-S(289.,303.,coord.y)+S(604.,617.,coord.y);
   detailCol=mix(detailCol,C(.058),mask*focus);
   float emphasize=ink(rect(coord-V(640.,480.65),V(237,42),3.));
   detailCol+=C(.072,.031,.007)*spot*emphasize*S(coord.x-75.,coord.x+75.,390.+555.*S(14.14,14.88,t));
   c=mix(c,detailCol,popup);
 }
 // Historical sample attribution, held even in the detail closeup.
 float tag=S(12.10,12.35,t)*(1.-S(13.31,13.5,t)+S(14.25,14.45,t));
 c*=1.-.88*S(1020.,1196.,p.y)*tag;
 text(c,type,p,g_ft,V(118,1106),tag,.93);
 return c;
}
C phone(C bg,Tex screen,V p,float t){
 float arrival=E(16.04,17.48,t),settle=out(17.45,20.22,t);
 float tilt=mix(-.31,.151,arrival)-.036*settle;
 V axis=V(1790.,866.)+V(1880.,0.)*(1.-E(16.04,16.64,t))+V(-405.,-104.)*arrival+V(-11.*settle,5.*settle);
 float zoom=mix(2.72,1.016,arrival)-.026*settle;
 V u=rot(p-axis,-tilt)/zoom;
 float sy=mix(-.48,.223,arrival),sx=.119;
 V q=u/V(cos(sy),cos(sx));q=q/(1.+(q.x*sin(sy)+q.y*sin(sx))*.000225);
 float hull=rect(q,V(339.,739.),108.);
 float side=rect(q+V(55.*sin(sy),-4),V(339.,739.),108.);
 bg*=1.-.76*exp(-max(0.,rect(q+V(63,-33),V(339,739),105))/83.);
 float edge=.26+.37*beam(q.y+607.,170.)+.52*beam(q.y+704.,38.)+.18*beam(q.y-368.,44.);
 if(abs(q.y+539.)<5.)edge*=.35;
 bg=mix(bg,C(1.,.982,.954)*(edge+.3*beam(side+2.,2.)),ink(side));
 for(int j=0;j<3;j++){
  float y=j==0?-441.:(j==1?-312.:-179.);
  float b=rect(q-V(-350.,y),V(6.,j==0?31.:54.),5.);
  bg=mix(bg,C(.27+.27*beam(b+2.,2.)),ink(b)*S(.04,.14,sy));
 }
 if(hull>1.)return bg;
 float shine=.39+.42*sin(q.x*.012+q.y*.004+t)+.55*beam(q.y+650.,110.);
 C f=C(1.,.98,.953)*(.12+shine*.65+.64*beam(hull+1.4,1.2));
 if(hull< -5.6){
  f=C(.016)+C(.20)*beam(hull+8.,1.8);
  if(hull< -22.){
    f=C(.031,.031,.035);
    V uv=(q+V(317,635))/V(634,1372.);
    if(uv.y>=0.)f=screen.sample(sm,uv,level(.21)).rgb;
    float lens=rect(q+V(0,675.),V(83.,23.),23.);
    if(lens<0.)f=C(.003)+C(.059,.11,.206)*beam(length(q-V(58.,-675.)),6.);
  }
  f+=.092*beam(q.x+.45*q.y+627.*arrival+55.*settle,212.)+C(.048,.022,.009)*beam(hull+12.,6.);
 }
 return mix(bg,f,ink(hull));
}
C endShot(C c,Tex type,Tex metal,Tex leaf,Tex screen,V p,float t){
 V q=p+V(215.*(1.-out(16.13,17.9,t)),0.);
 C med=medallion(c,q,t,metal,leaf,true);
 c=mix(c,med,.58*S(16.39,17.24,t));
 text(c,type,p,g_brand,V(113,90),out(16.65,17.42,t),1.,23.);
 text(c,type,p,g_ft,V(118,1074),S(16.44,17.07,t),.91,18.);
 text(c,type,p,g_f2,V(762,1074),S(16.49,17.21,t),.91,18.);
 text(c,type,p,g_s1,V(113,326),out(16.79,17.43,t),1.,70.);
 text(c,type,p,g_s2,V(113,458),out(16.92,17.58,t),1.,71.);
 text(c,type,p,g_dot,V(428,458),out(16.88,17.57,t),1.,48.);
 text(c,type,p,g_why1,V(117,670),out(17.01,17.57,t),1.,40.);
 text(c,type,p,g_why2,V(117,738),out(17.12,17.75,t),1.,40.);
 text(c,type,p,g_why3,V(117,806),out(17.24,17.91,t),1.,40.);
 return phone(c,screen,p,t);
}
C compose(V p,float t,Tex type,Tex metal,Tex leaf,Tex desktop,Tex detail,Tex screen){
 C c=studio(p,t);
 if(t<11.97){
   float match=E(11.21,12.005,t);
   V anchor=mix(V(1517.,766.),V(1578.4,601.5),match);
   V q=(p-anchor)/(1.-.32*match)+V(1517.,766.);
   C gfx=first(c,type,metal,leaf,q,t); float focus=S(11.26,11.82,t);
   float shade=S(110.,335.,length((q-V(1480,602))*V(.57,1.)));
   c=mix(gfx,c,focus*shade);
 }
 if(t>11.35&&t<16.77){
  float depart=E(16.05,16.89,t);
  C live=actual(desktop,detail,type,(p+V(400.,-45.)*depart-V(960.,600.))/(1.-depart*.19)+V(960.,600.),t);
  float pull=S(11.74,12.08,t);
  float fade=S(11.745,11.954,t);
  c=mix(c,live*(1.-(1.-pull)*S(100.,670.,length(p-V(1500.,560.)))),fade);
 }
 if(t>=16.04){
  float k=S(16.24,16.74,t);
  c=mix(c,endShot(mix(c,studio(p,t),k),type,metal,leaf,screen,p,t),S(16.05,16.32,t));
 }
 return c;
}
kernel void shoot(constant uint4 &sizes [[buffer(0)]], device uchar4 *dst [[buffer(1)]],Tex type [[texture(0)]],Tex metal [[texture(1)]],Tex leaf [[texture(2)]],Tex desktop [[texture(3)]],Tex detail [[texture(4)]],Tex screen [[texture(5)]],uint2 id [[thread_position_in_grid]]){
 float z=1920./float(sizes.x),t=float(sizes.z)/60.;
 V p=(V(id)+.5)*z;
 int ns=int(sizes.w);
 if((t>5.94&&t<6.8)||(t>9.98&&t<11.18)||(t>14.57&&t<16.01)||t>17.66)ns=min(ns,4);
 C colour=C(0.);
 for(int i=0;i<ns;i++){
 float f=(float(i)+.5)/float(ns)-.5;
 V sub=V(f,fract(float(i)*.618+.21)-.5)*z;
 colour+=compose(p+sub,t+f*.008,type,metal,leaf,desktop,detail,screen);
 }
 float grain=(rand1(V(id))-.5)*.019+(rand1(V(id)+t)-.5)*.0035;
 dst[id.y*sizes.x+id.x]=uchar4(uchar3(saturate(colour/float(ns)+grain)*255.+.5),255);
}
