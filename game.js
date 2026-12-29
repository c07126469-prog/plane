const cv=document.getElementById('c'),gl=cv.getContext('webgl2',{antialias:false});
const $=id=>document.getElementById(id);
if(!gl||!gl.getExtension('EXT_color_buffer_float')){$('start').textContent='This game needs WebGL 2 with float render targets. Try a current desktop browser.';throw 0}

/* ---------- terrain ---------- */
const W=4096,N=1024,TN=2048,H=new Float32Array(N*N),TR=new Uint8Array(TN*TN);
const MAPS=[
 {name:'Powder Valley',rad:1200,wob:150,k:3,amp:260,lake:450,drift:7,step:0,flakes:6000,frost:1,aur:0,hor:[.75,.82,.95],zen:[.09,.22,.55],sunC:[3,2.4,1.8],amb:[1,1,1],gcol:[.86,.89,.94],rcol:[.09,.075,.07]},
 {name:'Glacier Lake',rad:1050,wob:220,k:4,amp:150,lake:950,drift:3,step:0,flakes:1500,frost:1,aur:0,hor:[.7,.9,.95],zen:[.03,.3,.5],sunC:[2.8,2.7,2.5],amb:[.9,1.1,1.15],gcol:[.7,.85,.93],rcol:[.05,.09,.13]},
 {name:'Red Mesa',rad:1350,wob:110,k:5,amp:280,lake:250,drift:5,step:55,flakes:0,frost:0,aur:0,hor:[1,.6,.35],zen:[.15,.2,.45],sunC:[3.6,2.3,1.3],amb:[1.1,.8,.65],gcol:[.62,.3,.11],rcol:[.24,.06,.025]},
 {name:'Aurora Peaks',rad:1150,wob:190,k:2,amp:380,lake:500,drift:8,step:0,flakes:3500,frost:1,aur:1,hor:[.04,.09,.17],zen:[.003,.006,.025],sunC:[.45,.6,1],amb:[.35,.5,.65],gcol:[.8,.86,.95],rcol:[.03,.035,.05]},
 {name:'Sunset Ridge',rad:1250,wob:200,k:3,amp:320,lake:350,drift:6,step:0,flakes:2000,frost:1,aur:0,hor:[1,.45,.35],zen:[.12,.08,.3],sunC:[3.6,1.7,1],amb:[1,.7,.85],gcol:[.9,.8,.82],rcol:[.12,.05,.06]},
 {name:'Emerald Hills',rad:1100,wob:160,k:5,amp:170,lake:600,drift:0,step:0,flakes:0,frost:0,aur:0,hor:[.7,.85,1],zen:[.08,.28,.7],sunC:[2.8,2.6,2.1],amb:[.9,1,.95],gcol:[.09,.27,.04],rcol:[.18,.12,.07]},
 {name:'Lava Fields',rad:1200,wob:250,k:3,amp:300,lake:300,drift:2,step:28,flakes:900,frost:0,aur:0,hor:[.55,.12,.03],zen:[.05,.015,.02],sunC:[2.4,.9,.4],amb:[1,.45,.3],gcol:[.045,.035,.035],rcol:[.5,.07,.01]},
 {name:'Sahara Dunes',rad:1400,wob:60,k:2,amp:70,lake:150,drift:22,step:0,flakes:0,frost:0,aur:0,hor:[1,.82,.55],zen:[.18,.4,.75],sunC:[3.8,3,1.9],amb:[1.1,.95,.75],gcol:[.78,.52,.22],rcol:[.45,.24,.09]},
 {name:'Titan Alps',rad:1300,wob:140,k:4,amp:420,lake:300,drift:9,step:0,flakes:6000,frost:1,aur:0,hor:[.65,.72,.85],zen:[.03,.12,.42],sunC:[3.1,2.7,2.2],amb:[1,1,1.1],gcol:[.9,.92,.96],rcol:[.06,.06,.08]},
 {name:'Candy Land',rad:1000,wob:180,k:6,amp:200,lake:400,drift:10,step:40,flakes:3000,frost:1,aur:0,hor:[1,.7,.85],zen:[.25,.4,.85],sunC:[2.6,2.4,2.3],amb:[1.05,.95,1.1],gcol:[.95,.55,.7],rcol:[.12,.55,.5]},
 {name:'Moon Base',rad:1150,wob:90,k:7,amp:230,lake:100,drift:4,step:18,flakes:0,frost:0,aur:0,hor:[.012,.012,.018],zen:[0,0,.002],sunC:[3,3,3],amb:[.35,.35,.4],gcol:[.32,.32,.33],rcol:[.1,.1,.11]},
 {name:'Midnight Fjord',rad:1100,wob:280,k:2,amp:360,lake:700,drift:5,step:0,flakes:4500,frost:1,aur:1,hor:[.08,.05,.16],zen:[.008,.003,.03],sunC:[.7,.55,1.1],amb:[.5,.4,.75],gcol:[.72,.76,.95],rcol:[.025,.025,.06]}];
const DIFF=[{name:'Rookie',speed:.88,band:.06,pay:.75},{name:'Pro',speed:1.08,band:.035,pay:1},{name:'Ace',speed:1.26,band:.025,pay:1.6}];
let M=MAPS[0];
const trackR=a=>M.rad+M.wob*Math.sin(M.k*a);
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let seed=11;
function hash(x,y){const s=Math.sin(x*127.1+y*311.7+seed)*43758.5453;return s-Math.floor(s)}
function noise(x,y,p){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>hash((a%p+p)%p,(b%p+p)%p);
 return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
function terrainGen(){for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 let s=0,a=1,f=6,w=1;
 for(let o=0;o<7;o++){let n=1-Math.abs(noise(i/N*f,j/N*f,f)*2-1);n*=n;s+=n*a*w;w=Math.min(1,n*1.6);a*=.5;f*=2}
 const x=i*4-2048,z=j*4-2048,r=Math.hypot(x,z),d=Math.abs(r-trackR(Math.atan2(z,x)));
 let h=s*M.amp*(.07+.93*sm(90,520,d));
 if(M.step){const q=h/M.step;h=(Math.floor(q)+sm(.6,1,q%1))*M.step}
 H[j*N+i]=2+(h-2)*sm(M.lake,M.lake+350,r)+Math.pow(.5+.5*Math.sin((x*.9+z*.4)*.075+noise(i/N*32,j/N*32,32)*6),3)*M.drift*noise(i/N*20,j/N*20,20)*sm(M.lake,M.lake+150,r);
}}
function height(x,z){const fx=x/4-.0,fz=z/4,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,g=(a,b)=>H[((b%N+N)%N)*N+((a%N+N)%N)];
 return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v}

function tex(unit,w,h,ifmt,fmt,type,data){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}
const heightTex=tex(0,N,N,gl.R16F,gl.RED,gl.FLOAT,H);
function buildMap(m){M=MAPS[m]||MAPS[0];seed=m*173+11;terrainGen();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,heightTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RED,gl.FLOAT,H)}
const trackTex=tex(1,TN,TN,gl.R8,gl.RED,gl.UNSIGNED_BYTE,TR);
let dirty=new Set();
function carve(x,z,power){const cx=Math.floor(x/2),cz=Math.floor(z/2),R=4;
 for(let j=-R;j<=R;j++){const y=((cz+j)%TN+TN)%TN;for(let i=-R;i<=R;i++){const xx=((cx+i)%TN+TN)%TN,q=1-Math.hypot(i,j)/R;
 if(q>0){const k=y*TN+xx,v=Math.min(255,q*2*255*power);if(v>TR[k]){TR[k]=v;dirty.add(y)}}}}}
function upload(){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,trackTex);
 for(const y of dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,TN,1,gl.RED,gl.UNSIGNED_BYTE,TR,y*TN);dirty.clear()}

/* ---------- shaders ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D hT,tT;uniform float acc,frost,aur,time_;uniform vec3 hor,zen,sunC,amb,gcol,rcol;uniform vec3 cam,cR,cU,cF;uniform vec2 lens,res;uniform float time;uniform vec4 pl[4];
const vec3 SUN=normalize(vec3(.55,.32,.4));
float ground(vec2 p){return texture(hT,p/4096.+.5/1024.).r;}
float surf(vec2 p){return ground(p)-texture(tT,p/4096.).r*3.;}
vec3 sky(vec3 d){float s=max(dot(d,SUN),0.);vec3 c=mix(hor,zen,pow(clamp(d.y,0.,1.),.5));
 float an=acos(clamp(dot(d,SUN),-1.,1.))-.384;c+=mix(vec3(1.,.4,.2),vec3(.65,.82,1.),smoothstep(-.02,.03,an))*exp(-an*an*(an<0.?5000.:800.))*.75*frost*(1.-aur);
 c+=aur*vec3(.05,.9,.45)*exp(-pow(abs(d.y-.28-.08*sin(d.x*7.+time_*.2)),2.)*90.)*(.55+.45*sin(d.x*23.+d.z*17.+time_*.6));
 float az=acos(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz)),-1.,1.));c+=frost*(1.-aur)*vec3(1.8,1.2,.7)*exp(-dot(vec2((az-.43)*22.,(d.y-SUN.y)*40.),vec2((az-.43)*22.,(d.y-SUN.y)*40.)));
 return c+vec3(1.,.55,.25)*pow(s,8.)*.5+sunC*9.*pow(s,900.);}
float trace(vec3 o,vec3 d,int n,float t){float last=t;for(int i=0;i<200;i++){if(i>=n||t>6000.)break;vec3 p=o+d*t;float h=p.y-surf(p.xz);
 if(h<0.){for(int k=0;k<6;k++){float m=(last+t)*.5;vec3 q=o+d*m;if(q.y<surf(q.xz))t=m;else last=m;}return t;}
 if(p.y>420.&&d.y>0.)break;last=t;t+=max(h*.45,.6+t*.004);}return -1.;}
float shadow(vec3 p){float s=1.,t=3.;for(int i=0;i<40;i++){vec3 q=p+SUN*t;float h=q.y-ground(q.xz);s=min(s,clamp(8.*h/t+.3,0.,1.));if(s<.02||q.y>420.)break;t+=max(h*.6,6.);}
 for(int i=0;i<4;i++){vec3 v=pl[i].xyz-p;float b=dot(v,SUN);if(b>0.){float d=length(v-SUN*b);s*=mix(.35,1.,smoothstep(2.,5.+b*.01,d));}}return s;}
vec3 shade(vec3 p,vec3 d,float t,bool full){float e=max(2.,t*.002);
 vec3 n=normalize(vec3(surf(p.xz-vec2(e,0))-surf(p.xz+vec2(e,0)),2.*e,surf(p.xz-vec2(0,e))-surf(p.xz+vec2(0,e))));
 float tk=texture(tT,p.xz/4096.).r;float sh=full?shadow(p+n):1.;
 float rock=smoothstep(.78,.6,n.y+acc*.14*frost+.04*sin(p.x*.13)*sin(p.z*.11));
 float nr=smoothstep(260.,15.,t),snow=1.-rock;
 vec2 cell=floor(p.xz*5.);vec3 h3=fract(sin(vec3(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1)),dot(cell,vec2(73.1,52.7))))*43758.5);
 float rip=cos(dot(p.xz,vec2(.9,.4))+2.*sin(p.z*.13))*nr*snow*.12;
 vec3 m=normalize(n+vec3(rip,0,rip*.43)+(h3-.5)*.25*nr*snow);
 vec3 al=mix(gcol,rcol,rock);al=mix(al,vec3(.55,.68,.85),tk);
 float nl=dot(m,SUN),wrap=max((nl+.5)/1.5,0.);
 vec3 skylight=mix(vec3(.18,.24,.38),vec3(.28,.45,.85),.5+.5*n.y)*(1.-.35*tk);
 vec3 c=al*(max(nl,0.)*sh*sunC+skylight*amb);
 c+=frost*amb*snow*vec3(.1,.36,.6)*(wrap-max(nl,0.))*(.35+sh)*(1.+tk*1.5);
 c+=snow*vec3(1.,.5,.25)*pow(max(dot(d,SUN),0.),6.)*sh*.25;
 vec3 gn=normalize(n+(h3.zxy-.5)*1.3);c+=pow(max(dot(gn,normalize(SUN-d)),0.),250.)*step(.5,h3.x)*sh*snow*nr*frost*sunC*9.;
 float ice=smoothstep(3.5,2.4,ground(p.xz))*(1.-tk);
 if(ice>0.&&full){vec3 r=reflect(d,n);float rt=trace(p+n,r,60,3.);vec3 rc=rt>0.?shade2(p+r*rt):sky(r);
  float f=.08+.9*pow(1.-max(dot(-d,n),0.),5.);c=mix(c,mix(vec3(.04,.12,.18)*(.5+sh),rc,f+.15),ice);}
 return mix(c,sky(normalize(vec3(d.x,.04,d.z))),1.-exp(-t*t*7e-8));}`
.replace('vec3 shade(','vec3 shade2(vec3 p){float h=smoothstep(20.,200.,p.y);return mix(rcol+amb*.15,gcol*sunC*.5,h);}\nvec3 shade(');

function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
 if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)){$('msg').textContent='Shader error';throw gl.getShaderInfoLog(h)}gl.attachShader(p,h)}gl.linkProgram(p);
 const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}}
const QUAD=`#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}`;
const terrain=prog(QUAD,COMMON+`
out vec4 o;void main(){vec2 q=gl_FragCoord.xy/res*2.-1.;vec3 d=normalize(cF+cR*q.x*lens.x+cU*q.y*lens.y);
 float t=trace(cam,d,200,1.);vec3 c=t>0.?shade(cam+d*t,d,t,true):sky(d);
 gl_FragDepth=t>0.?clamp(t*dot(d,cF)/8000.,0.,1.):1.;o=vec4(c,1);}`);
const mesh=prog(`#version 300 es
layout(location=0)in vec3 a;layout(location=1)in vec3 n;uniform vec3 cam,cR,cU,cF,P,R,U,F;uniform vec2 lens;out vec3 w,N,l;out float z;
void main(){l=a;w=P+R*a.x+U*a.y+F*a.z;N=R*n.x+U*n.y+F*n.z;vec3 p=w-cam;z=dot(p,cF);
 gl_Position=vec4(dot(p,cR)/lens.x,dot(p,cU)/lens.y,z*1.00025-2.,z);}`,COMMON+`
in vec3 w,N,l;in float z;uniform vec3 col;uniform float glow,skin;out vec4 o;
void main(){gl_FragDepth=clamp(z/8000.,0.,1.);if(glow>0.){o=vec4(col*glow,1);return;}
 vec3 v=normalize(w-cam),n=normalize(N);if(dot(n,v)>0.)n=-n;
 vec3 base=col;if(abs(l.x)>4.4||(l.z>4.&&l.z<4.5))base=vec3(.9);if(l.y>.6&&abs(l.x)<.6&&l.z>.8&&l.z<3.6)base=vec3(.01,.02,.04);
 vec3 em=vec3(0),metal=vec3(0);
 if(skin==1.&&abs(abs(l.x)-.4)<.2)base=vec3(.92);
 if(skin==2.)base=sin(l.z*3.+abs(l.x)*1.8+sin(l.x*2.))>.45?vec3(.015):vec3(.85,.3,.01);
 if(skin==3.){float h=sin(l.x*1.7+sin(l.z*1.3)*2.)+sin(l.z*2.1+l.y*3.);base=h>.6?vec3(.75):h>-.5?vec3(.2,.3,.42):vec3(.03,.06,.1);}
 if(skin==4.){base=vec3(.012);if(fract(l.z*.55)<.08||abs(fract(abs(l.x)*.5)-.5)<.035)em=vec3(.1,3.,5.);}
 if(skin==5.){base=vec3(.55,.32,.04);metal=vec3(.7,.45,.1);}
 if(skin>0.&&l.y>.6&&abs(l.x)<.6&&l.z>.8&&l.z<3.6)base=vec3(.01,.02,.04),metal=vec3(0),em=vec3(0);
 vec3 r=reflect(v,n);float t=r.y<.3?trace(w,r,48,4.):-1.;vec3 env=t>0.?shade2(w+r*t):sky(r);
 float s=shadow(w+n*3.5),f=.06+.94*pow(1.-max(dot(-v,n),0.),5.);
 vec3 c=em+base*(max(dot(n,SUN),0.)*s*vec3(3.,2.5,2.)+vec3(.25,.35,.55))+env*(f+metal)+vec3(12,9,6)*s*pow(max(dot(r,SUN),0.),120.);
 o=vec4(c,1);}`);
const flakes=prog(`#version 300 es
uniform vec3 cam,cR,cU,cF;uniform vec2 lens,res;uniform float time;
void main(){float i=float(gl_VertexID);vec3 s=fract(sin(vec3(i*12.99,i*78.23,i*37.72))*43758.5);
 vec3 p=mod(s*160.+vec3(sin(time+i)*2.,-time*6.,time*3.)-cam,160.)-80.;float z=dot(p,cF);
 gl_Position=vec4(dot(p,cR)/lens.x,dot(p,cU)/lens.y,z*1.00025-2.,z);gl_PointSize=clamp(res.y*(.05+.1*s.x)/z,1.,7.);}`,`#version 300 es
precision highp float;out vec4 o;void main(){if(length(gl_PointCoord-.5)>.5)discard;o=vec4(.9,.95,1.1,.7);}`);
const post=prog(QUAD,`#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D img;uniform vec2 out_;out vec4 o;
void main(){vec2 q=gl_FragCoord.xy/out_;vec3 c=texture(img,q).rgb,b=vec3(0);
 for(int m=2;m<7;m++)for(int k=0;k<4;k++){vec2 d=(vec2(k&1,k>>1)-.5)*exp2(float(m))/out_;b+=max(textureLod(img,q+d,float(m)).rgb-1.3,0.);}
 c=(c+b*.06)*.62;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);
 c*=1.-.25*dot(q-.5,q-.5);o=vec4(pow(c,vec3(1./2.2)),1);}`);

/* ---------- Catmull-Clark subdivision ---------- */
function loft(rings,V,Q){const b=V.length;rings.forEach(r=>V.push(...r));const n=rings.length;
 for(let i=0;i<n-1;i++)for(let k=0;k<4;k++){const a=b+i*4+k,c=b+i*4+(k+1)%4;Q.push([a,c,c+4,a+4])}
 Q.push([b+3,b+2,b+1,b],[b+(n-1)*4,b+(n-1)*4+1,b+(n-1)*4+2,b+(n-1)*4+3])}
function subdivide([V,Q]){const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
 const fp=Q.map(q=>mul(q.reduce((s,i)=>add(s,V[i]),[0,0,0]),.25)),E=new Map(),vf=V.map(()=>[]),ve=V.map(()=>[]);
 const key=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 Q.forEach((q,f)=>q.forEach((a,k)=>{const b=q[(k+1)%4],id=key(a,b);vf[a].push(fp[f]);let e=E.get(id);
  if(!e){E.set(id,e={a,b,f:[]});ve[a].push(e);ve[b].push(e)}e.f.push(fp[f])}));
 const out=V.map((p,i)=>{const n=vf[i].length,F=mul(vf[i].reduce(add),1/n),R=mul(ve[i].reduce((s,e)=>add(s,mul(add(V[e.a],V[e.b]),.5)),[0,0,0]),1/ve[i].length);
  return mul(add(add(F,mul(R,2)),mul(p,n-3)),1/n)});
 for(const e of E.values()){e.i=out.length;out.push(mul(add(add(V[e.a],V[e.b]),add(e.f[0],e.f[1])),.25))}
 const nq=[];Q.forEach((q,f)=>{const c=out.length;out.push(fp[f]);q.forEach((a,k)=>nq.push([a,E.get(key(a,q[(k+1)%4])).i,c,E.get(key(a,q[(k+3)%4])).i]))});
 return[out,nq]}
function upMesh([V,Q]){const n=V.map(()=>[0,0,0]);for(const q of Q){const[a,b,c,d]=q.map(i=>V[i]),u=sub(c,a),v=sub(d,b),m=cross(u,v);for(const i of q)for(let k=0;k<3;k++)n[i][k]+=m[k]}
 const data=[];for(const q of Q)for(const i of[0,1,2,0,2,3])data.push(...V[q[i]],...norm(n[q[i]]));
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}return{vao,count:data.length/6}}
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};

const zR=(z,w,h,y=0)=>[[-w,y-h,z],[w,y-h,z],[w,y+h,z],[-w,y+h,z]];
const cage=[[],[]];
loft([zR(-5.2,.65,.5),zR(-3.5,.95,.7),zR(-1,.9,.7),zR(1,.8,.9,.15),zR(2.6,.65,1,.3),zR(4.6,.45,.5),zR(8,.03,.04)],...cage);
const wing=(x,c,t,y,z)=>[[x,y-t,z-c],[x,y-t,z+c],[x,y+t,z+c],[x,y+t,z-c]];
loft([wing(-6.4,.55,.05,0,-3.3),wing(-3.2,1.5,.12,-.05,-1.7),wing(0,3.4,.25,-.1,0),wing(3.2,1.5,.12,-.05,-1.7),wing(6.4,.55,.05,0,-3.3)],...cage);
loft([wing(-3.4,.4,.05,.1,-5.6),wing(0,1.3,.14,.1,-3.9),wing(3.4,.4,.05,.1,-5.6)],...cage);
const fin=(x,y,c,z)=>[[x-.1,y,z-c],[x+.1,y,z-c],[x+.1,y,z+c],[x-.1,y,z+c]];
for(const s of[-1,1])loft([fin(s*.6,.3,1.3,-3.4),fin(s*1.15,1.7,.8,-4.3),fin(s*1.7,3,.4,-5.1)],...cage);
const levels=[cage];for(let i=0;i<3;i++)levels.push(subdivide(levels[i]));
const planes3=levels.map(upMesh);let level=3;
const model=parts=>{const m=[[],[]];for(const p of parts)loft(p,...m);const l=[m];for(let i=0;i<3;i++)l.push(subdivide(l[i]));return l.map(upMesh)};
const pod=x=>[zR(-5,.5,.5),zR(-2,.7,.65),zR(2,.6,.6),zR(6,.05,.05)].map(r=>r.map(v=>[v[0]+x,v[1],v[2]]));
const JETS=[{name:'Falcon',price:0,speed:0,turn:1,tail:-5.2},{name:'Dart',price:600,speed:14,turn:.95,tail:-6},{name:'Manta',price:1200,speed:6,turn:1.25,tail:-3.4},{name:'Twin Viper',price:2200,speed:24,turn:1.1,tail:-5},{name:'Phantom',price:4000,speed:34,turn:1.35,tail:-5.4}];
const hangar=[planes3,
 model([[zR(-6,.55,.5),zR(-2,.7,.65),zR(3,.5,.6,.15),zR(10,.03,.03)],[wing(-4.8,.4,.04,0,-5.5),wing(0,4,.2,0,-1.5),wing(4.8,.4,.04,0,-5.5)],[fin(0,.3,1.5,-3.8),fin(0,1.9,.8,-5),fin(0,3.4,.35,-5.8)]]),
 model([[zR(-3.5,.8,.4),zR(0,1.6,.9),zR(3,.9,.9,.2),zR(6,.1,.15)],[wing(-9,.5,.05,.5,-3.8),wing(-4,1.8,.18,0,-1.5),wing(0,3.8,.4,0,0),wing(4,1.8,.18,0,-1.5),wing(9,.5,.05,.5,-3.8)]]),
 model([pod(-2.4),pod(2.4),[zR(-1.5,.6,.5),zR(1,.8,1,.3),zR(5,.1,.1,.2)],[wing(-6,.7,.06,0,-1.5),wing(0,2,.25,0,0),wing(6,.7,.06,0,-1.5)],[wing(-3.2,.6,.08,.2,-4.6),wing(0,.8,.1,.2,-4.6),wing(3.2,.6,.08,.2,-4.6)],...[-2.4,2.4].map(x=>[fin(x,.3,1,-3.8),fin(x,1.5,.7,-4.4),fin(x,2.5,.4,-5)])]),
 model([[zR(-5.4,.6,.45),zR(-1,1,.75),zR(3,.65,.9,.25),zR(9,.04,.04)],[wing(-7,.5,.05,.3,1.5),wing(0,2.6,.25,-.1,-2),wing(7,.5,.05,.3,1.5)],[wing(-3,.3,.04,.1,3.6),wing(0,1,.12,.1,4.6),wing(3,.3,.04,.1,3.6)],...[-1,1].map(s=>[fin(s*.7,.3,1.4,-3.6),fin(s*1.8,1.8,.8,-4.8),fin(s*2.8,3.1,.3,-6)])])];
// one custom body per jet, stored at hangar[jet + 5]
const body=[zR(-5.2,.6,.5),zR(-2,.9,.7),zR(1,.75,.9,.15),zR(3,.55,.8,.25),zR(8,.03,.04)];
const W3=(a,c,t,y,z,a2,c2,z2,y2=y)=>[wing(-a2,c2,.05,y2,z2),wing(0,c,t,y,z),wing(a2,c2,.05,y2,z2)];
hangar.push(
 model([body,W3(5.5,2.8,.22,0,-1,5.5,1.1,-3),W3(2.8,.9,.1,.2,3.4,2.8,.3,2.4),...[-5.6,5.6].map(x=>[zR(-5,.2,.2),zR(-2,.3,.3),zR(1,.02,.02)].map(q=>q.map(v=>[v[0]+x,v[1],v[2]]))),[fin(0,.4,1.4,-3.4),fin(0,2,.8,-4.4),fin(0,3.5,.3,-5.2)]]),
 model([[zR(-6,.6,.55),zR(0,.55,.6),zR(5,.35,.4),zR(11,.02,.02)],W3(3.8,1.6,.15,0,-4,3.8,.4,-6),...[-1,1].map(d=>[fin(0,d*.3,1.3,-4.4),fin(0,d*2,.8,-5.2),fin(0,d*3.6,.3,-6.2)]),W3(2,.6,.08,0,5,2,.2,4.2)]),
 model([[zR(-3.4,.9,.45),zR(0,1.3,.8),zR(4,.7,.6),zR(8,.05,.08)],W3(6,3.2,.35,0,0,5.5,1,-2,.6),...[-1,1].map(d=>[wing(d*5.2,1.2,.1,.5,-1.8),wing(d*7.5,.8,.07,1.6,0),wing(d*9.5,.15,.03,2.8,2.8)]),...[-1,1].map(d=>[fin(d*1.4,.3,1,-2),fin(d*2,2.2,.25,-3.6)])]),
 model([pod(-3.4),pod(3.4),[zR(-5,.65,.6),zR(0,.9,1,.2),zR(8,.05,.05)],W3(3.6,1.5,.18,0,-.5,7,.5,-3),W3(3.4,.6,.08,1.9,-4.6,3.4,.6,-4.6),...[-3.4,3.4].map(x=>[fin(x,.3,1.1,-3.8),fin(x,1.9,.7,-4.6),fin(x,2.3,.5,-4.9)])]),
 model([[zR(-5.4,.7,.35),zR(0,1.2,.6),zR(4,.6,.55),zR(10,.03,.03)],W3(7,1.8,.18,0,1.5,7,.35,-1.5),W3(7,1.6,.16,0,-4,7,.35,-1.5),...[-1,1].map(d=>[fin(d*.8,.2,1.4,-3.8),fin(d*2.4,1.6,.7,-5.2),fin(d*4,2.4,.15,-6.6)])]));
const KITS=[['Talon',800],['Lancer',1200],['Reaper',1800],['Trident',2600],['Wraith',4200]];
// three more bodies per jet, stored at hangar[jet + 5 * variant]
// nose, width, height, span, chord, sweep, wing z, tip height, fins, fin height, fin spread, extra (1 canards, 2 tailplane, 3 pods, 4 biplane)
const SPECS=[
 [[7,.75,.65,7.5,1.8,.5,0,0,1,2.8,0,2],[9,.9,.8,5,3,4,0,0,2,2.4,.3,0],[6.5,1.2,.9,8,2.2,1,.5,1.4,2,2,1.4,3]],
 [[12,.55,.55,3.2,2.6,3,-2,0,1,3,0,1],[10,.7,.6,6,3.6,6,-.5,0,3,2,1,0],[9,.9,.9,4.5,1.6,-2,-1,.3,2,2.6,1.6,3]],
 [[5,1.3,.6,11,1.8,1,0,.3,2,1,.4,0],[7,1.6,.7,7,4.5,3,0,-.8,1,2,0,0],[4.5,1,.7,8,2.6,5,1.5,1.2,2,2.6,1.8,2]],
 [[9,.9,.8,6,2.4,2,0,0,2,2.8,.8,3],[11,.7,.65,4,3.8,4,-1,-.5,3,2.4,1.5,1],[7,1.4,1,7,2,0,0,.6,3,2.2,2,4]],
 [[11,.8,.6,7,2.6,-3,-1.5,.8,2,2.8,2,1],[10,1.3,.55,8.5,4,6,0,1.8,2,1.6,2.6,0],[13,.75,.7,6,2.2,3,.5,-1,3,3.2,2.2,4]]];
for(let v=0;v<3;v++)for(let j=0;j<5;j++){
 const[n,w,h,sp,c,sw,z,dy,nf,fh,cant,x]=SPECS[j][v],t=JETS[j].tail;
 const pl=(a,cc,zz,y,back,tip)=>[wing(-a,tip,.05,y+dy*(a===sp),zz-back),wing(0,cc,.2,y,zz),wing(a,tip,.05,y+dy*(a===sp),zz-back)];
 const parts=[[zR(t,w*.65,h*.65),zR(t+2.5,w,h),zR(1,w*.85,h,.15),zR(3.5,w*.6,h*.85,.25),zR(n,.04,.04)],pl(sp,c,z,0,sw,c*.22)];
 for(const q of nf===1?[0]:nf===2?[-1,1]:[-1,0,1])parts.push([fin(q*w*.7,.3,1.3,t+1.6),fin(q*(w*.7+cant*.5),.3+fh*.55,.85,t+1),fin(q*(w*.7+cant),.3+fh,.4,t+.4)]);
 if(x===1)parts.push(pl(2.8,1,4,.1,.8,.3));
 if(x===2)parts.push(pl(3.4,1.2,t+1.6,.1,1.5,.4));
 if(x===4)parts.push(pl(sp*.75,c*.6,z,2,sw*.6,c*.2));
 if(x===3)for(const q of[-1,1])parts.push([zR(z-2.8,.3,.3),zR(z,.5,.5),zR(z+3,.03,.03)].map(o=>o.map(u=>[u[0]+q*sp*.55,u[1],u[2]])));
 hangar.push(model(parts))}
const VNAMES=[['Kestrel','Merlin','Osprey'],['Needle','Javelin','Comet'],['Glider','Stingray','Boomerang'],['Cobra','Mamba','Hydra'],['Specter','Banshee','Revenant']];
const VAR=KITS.map((k,j)=>[['Standard',0],k,...VNAMES[j].map((n,v)=>[n,1000+v*700+j*500])]);
const box=(w,h,d)=>{const m=[[],[]];loft([zR(-d,w,h),zR(d,w,h)],...m);return upMesh(m)};
const blade=box(.16,1.7,.06),cube=box(1,1,1),ball=upMesh(subdivide(subdivide(subdivide((()=>{const m=[[],[]];loft([zR(-1,1,1),zR(1,1,1)],...m);return m})()))));
const ring=(()=>{const V=[],Q=[],A=40,B=8;for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i/A*6.2832,b=j/B*6.2832,r=26+1.3*Math.cos(b);V.push([Math.cos(a)*r,Math.sin(a)*r,Math.sin(b)*1.3]);
 const I=(i,j)=>(i%A)*B+j%B;Q.push([I(i,j),I(i+1,j),I(i+1,j+1),I(i,j+1)])}return upMesh([V,Q])})();

/* ---------- race and flight ---------- */
const C=2048,STEP=Math.PI/6,LAPS=2,FINISH=12*LAPS+1;
const onTrack=(a,off=0,lift=0)=>{const r=trackR(a)+off,x=C+Math.cos(a)*r,z=C+Math.sin(a)*r;return[x,Math.max(height(x,z),2)+38+lift,z]};
let gates;const makeGates=()=>gates=[...Array(12)].map((_,i)=>{const p=onTrack(i*STEP),f=norm(sub(onTrack(i*STEP+.01),onTrack(i*STEP-.01)));f[1]=0;const F=norm(f),R=norm(cross(F,[0,1,0]));return{p,F,R,U:cross(R,F)}});
let endAt=0,me,bots,clock,state='menu',msgT=0;
function place(pos,a){const f=norm(sub(onTrack(a+.02),onTrack(a)));f[1]=0;const F=norm(f),r=norm(cross(F,[0,1,0]));return{p:pos,f:F,r,u:cross(r,F),v:F.map(x=>x*75),rate:[0,0,0],spin:0}}
function reset(){pv=pk=null;setPause(false);shields=mod().shield;booms=[];puffs=[];TR.fill(0);for(let y=0;y<TN;y++)dirty.add(y);me=place(onTrack(-.16),-.16);me.n=0;me.boost=1;
 bots=[[-28,96,-.12],[26,102,-.14],[0,108,-.2]].map(([off,speed,a],i)=>({off,speed,a,i,...place(onTrack(a,off),a)}));const pool=[0,1,2,3,4].filter(j=>j!==up.jet);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}bots.forEach((b,i)=>b.jet=up.diff?pool[i]:0);clock=-3;state='race';cp=add(me.p,me.f,-22);cu=[0,1,0]}
const keys={};let touch=null;
addEventListener('keydown',e=>{if((e.code==='Escape'||e.code==='KeyP')&&state!=='menu'){e.preventDefault();if(!e.repeat)setPause(!paused);return}keys[e.code]=1;if(e.code==='KeyV')level=(level+1)%4,say('Subdivision level '+level,1.5);if(e.code==='KeyF')assist=!assist,say(assist?'Easy flying':'Full flight physics',1.5);if(e.code==='KeyM')sound();if(e.code==='KeyR'&&state!=='menu')reset();if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
cv.onpointerdown=e=>touch={x:e.clientX,y:e.clientY,dx:0,dy:0};
onpointermove=e=>{if(touch){touch.dx=Math.max(-1,Math.min(1,(e.clientX-touch.x)/70));touch.dy=Math.max(-1,Math.min(1,(e.clientY-touch.y)/70))}};
onpointerup=onpointercancel=()=>touch=null;
$('snd').onclick=()=>{sound();$('snd').blur()};
$('go').onclick=()=>{$('start').style.display='none';$('go').blur();music();$('snd').hidden=false;reset()};
function say(t,s){$('msg').textContent=t;msgT=s}
let ac,vol,muted=false,beat=0,next=0;
function note(f,t,d,type,g){const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.015);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(vol);o.start(t);o.stop(t+d+.05)}
function music(){if(ac)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();vol=ac.createGain();vol.gain.value=.5;vol.connect(ac.destination);next=ac.currentTime+.1;
 const hz=n=>440*Math.pow(2,(n-69)/12),chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],tune=[76,0,74,72,0,69,72,0, 77,0,76,72,0,69,0,0, 76,0,79,76,0,72,74,0, 74,0,71,74,0,79,78,0];
 setInterval(()=>{if(next<ac.currentTime)next=ac.currentTime+.05;while(next<ac.currentTime+.2){const i=beat%16,b=Math.floor(beat/16)%8,c=chords[b%4],t=next;
  if(!i)c.forEach(n=>note(hz(n),t,2,'triangle',.07));
  if(i%2===0)note(hz(c[0]-24+(i%8===6?12:0)),t,.22,'sawtooth',.09);
  note(hz(c[[0,1,2,1][i%4]]+12),t,.12,'square',.022);
  if(i%4===0)note(55,t,.14,'sine',.45);
  if(i%4===2)note(7000,t,.04,'square',.012);
  const m=tune[(b%4)*8+Math.floor(i/2)];if(b>3&&i%2===0&&m)note(hz(m),t,.3,'triangle',.16);
  beat++;next+=60/128/4}},50)}
function sound(){if(!ac)return music();muted=!muted;vol.gain.value=muted?0:.5;ac.resume();$('snd').textContent=muted?'Music off':'Music on'}
const k_=(a,b)=>(keys[a]||keys[b]?1:0);
let paused=false,simT=0,shields=0,up={cr:400,engine:0,handling:0,tank:0,shield:0,paint:0,jet:0,jets:[0],map:0,diff:1};
try{Object.assign(up,JSON.parse(localStorage.getItem('powder-run')))}catch(e){}
const save=()=>{try{localStorage.setItem('powder-run',JSON.stringify(up))}catch(e){}};
const PAINT=[[.75,.04,.03],[.02,.02,.025],[.35,.04,.55],[.7,.72,.75],[.02,.5,.5]];
const SHOP=[['engine','Engine','more speed'],['handling','Wings','sharper turns'],['tank','Fuel tank','longer boost'],['shield','Shield','survive a crash']];
// upgrades belong to one jet; earlier shared upgrades move to the jet in use
if(!up.mods)up.mods={[up.jet]:{engine:up.engine,handling:up.handling,tank:up.tank,shield:up.shield}};
function mod(){return up.mods[up.jet]||(up.mods[up.jet]={engine:0,handling:0,tank:0,shield:0})}
const SKINS=[['Standard',0],['Racing stripes',500],['Tiger',900],['Arctic camo',900],['Neon circuit',1800],['Solid gold',3500]];
let pv=null,pk=null;up.kits=up.kits||[];up.kit=up.kit||{};up.skins=up.skins||[0];up.wear=up.wear||{};
const worn=()=>up.wear[up.jet]||0;
function shop(){const el=$('shop');el.innerHTML='<div class="row" style="flex-wrap:wrap;justify-content:flex-start">'+MAPS.map((m,i)=>`<button data-m="${i}" ${i===up.map?'disabled':''}>${m.name}</button>`).join('')+'</div><div class="row" style="justify-content:flex-start"><b>Difficulty</b>'+DIFF.map((d,i)=>`<button data-d="${i}" ${i===up.diff?'disabled':''}>${d.name}</button>`).join('')+'</div>'+`<div class="row"><b>Credits: ${up.cr}</b><span>Rings and finishes earn more</span></div>`+JETS.map((j,i)=>{const own=up.jets.includes(i);return `<div class="row"><span>${j.name} <small>speed +${j.speed}, turn ${Math.round(j.turn*100)}%</small></span><button data-j="${i}" ${i===up.jet||(!own&&up.cr<j.price)?'disabled':''}>${i===up.jet?'Flying':own?'Fly':j.price+' cr'}</button></div>`}).join('')+'<hr><b>Body for '+JETS[up.jet].name+'</b>'+VAR[up.jet].map(([n,c],i)=>{const own=!i||up.kits.includes(up.jet+5*(i-1)),on=(up.kit[up.jet]||0)===i,show=(pk??up.kit[up.jet]??0)===i;return `<div class="row"><span style="flex:1">${n}</span><button data-v="${i}" ${show?'disabled':''}>${show?'Showing':'Preview'}</button><button data-f="${i}" ${on||(!own&&up.cr<c)?'disabled':''}>${on?'Fitted':own?'Fit':c+' cr'}</button></div>`}).join('')+'<hr><b>Looks for '+JETS[up.jet].name+'</b> <small>Preview shows on the jet above</small>'+SKINS.map(([n,c],i)=>{const own=up.skins.includes(i),on=worn()===i;return `<div class="row"><span style="flex:1">${n}</span><button data-s="${i}" ${(pv??worn())===i?'disabled':''}>${(pv??worn())===i?'Showing':'Preview'}</button><button data-b="${i}" ${on||(!own&&up.cr<c)?'disabled':''}>${on?'Wearing':own?'Wear':c+' cr'}</button></div>`}).join('')+'<hr><b>Upgrades for '+JETS[up.jet].name+'</b>'+SHOP.map(([k,n,d])=>{const l=mod()[k],c=200*(l+1);return `<div class="row"><span>${n} ${'●'.repeat(l)}${'○'.repeat(3-l)} <small>${d}</small></span><button data-k="${k}" ${l>=3||up.cr<c?'disabled':''}>${l>=3?'Maxed':c+' cr'}</button></div>`}).join('')+'<div class="row"><span>Paint</span><span>'+PAINT.map((c,i)=>`<button class="sw${i===up.paint?' on':''}" data-p="${i}" aria-label="Paint ${i+1}" style="background:rgb(${c.map(v=>Math.round(255*Math.pow(v,.45)))})"></button>`).join(' ')+'</span></div>'}
$('shop').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(b.dataset.v){pk=+b.dataset.v;shop();return}
if(b.dataset.f){const i=+b.dataset.f;const id=up.jet+5*(i-1);if(i&&!up.kits.includes(id)){const c=VAR[up.jet][i][1];if(up.cr<c)return;up.cr-=c;up.kits.push(id)}up.kit[up.jet]=i;pk=null;save();shop();return}if(b.dataset.s){pv=+b.dataset.s;shop();return}
if(b.dataset.b){const i=+b.dataset.b,c=SKINS[i][1];if(!up.skins.includes(i)){if(up.cr<c)return;up.cr-=c;up.skins.push(i)}up.wear[up.jet]=i;pv=null;save();shop();return}
if(b.dataset.j)pv=pk=null;if(b.dataset.d){up.diff=+b.dataset.d;save();shop();return}if(b.dataset.m){up.map=+b.dataset.m;buildMap(up.map);makeGates();save();shop();return}if(b.dataset.j){const j=+b.dataset.j;if(up.jets.includes(j))up.jet=j;else if(up.cr>=JETS[j].price)up.cr-=JETS[j].price,up.jets.push(j),up.jet=j}else if(k){const m=mod(),c=200*(m[k]+1);if(m[k]<3&&up.cr>=c)up.cr-=c,m[k]++}else up.paint=+b.dataset.p;save();shop()};
buildMap(up.map);makeGates();
shop();
function setPause(v){paused=v;$('pause').hidden=!v;for(const k in keys)keys[k]=0;touch=null;if(ac&&!muted)v?ac.suspend():ac.resume()}
$('resume').onclick=()=>{$('resume').blur();setPause(false)};
$('again').onclick=()=>{$('again').blur();reset()};
$('home').onclick=()=>{$('home').blur();pv=pk=null;setPause(false);state='menu';booms=[];puffs=[];$('hud').textContent=$('msg').textContent='';shop();$('start').style.display=''};
function saved(){if(shields<1)return false;shields--;me.safe=2;me.p=[me.p[0],Math.max(me.p[1],height(me.p[0],me.p[2])+25),me.p[2]];me.f=norm([me.f[0],.25,me.f[2]]);me.r=norm(cross(me.f,[0,1,0]));me.u=cross(me.r,me.f);me.v=me.f.map(x=>x*90);say('Shield saved you',1.5);return true}
let assist=true,thr=.55,row=0,puffs=[];
addEventListener('wheel',e=>{if(state==='menu'||paused)return;e.preventDefault();thr=Math.max(0,Math.min(1,thr+Math.max(-.08,Math.min(.08,-e.deltaY*.0007))))},{passive:false});
const VIEW=`uniform vec3 cam,cR,cU,cF;uniform vec2 lens,res;out float k;
void put(vec3 w,float size){vec3 p=w-cam;float z=dot(p,cF);gl_Position=vec4(dot(p,cR)/lens.x,dot(p,cU)/lens.y,z*1.00025-2.,z);gl_PointSize=clamp(res.y*size/z,1.,90.);}`;
const SOFT=`#version 300 es
precision highp float;in float k;uniform vec3 gcol,amb;out vec4 o;void main(){o=vec4(gcol*amb*1.45,max(1.-length(gl_PointCoord-.5)*2.,0.)*k*.45);}`;
const puffProg=prog(`#version 300 es
layout(location=0)in vec4 a;`+VIEW+`void main(){k=1.-a.w;put(a.xyz,1.5+a.w*6.);}`,SOFT);
const drift=prog(`#version 300 es
precision highp sampler2D;uniform sampler2D hT;uniform float time;`+VIEW+`float g(vec2 p){return textureLod(hT,p/4096.+.5/1024.,0.).r;}
void main(){float i=float(gl_VertexID);vec3 s=fract(sin(vec3(i*12.99,i*78.23,i*37.72))*43758.5);float life=fract(s.z+time*.35);
 vec2 wind=vec2(.91,.42),q=mod(s.xy*500.-cam.xz,500.)-250.+cam.xz,x=q+wind*life*24.;float h=g(q);k=sin(life*3.14)*smoothstep(2.,8.,h-g(q-wind*16.));
 put(vec3(x.x,max(h+.5+life*life*7.,g(x)+.3),x.y),2.2);}`,SOFT);
const puffVao=gl.createVertexArray(),puffBuf=gl.createBuffer();gl.bindVertexArray(puffVao);gl.bindBuffer(gl.ARRAY_BUFFER,puffBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
function easy(o,dt){
 let turn=k_('KeyD','ArrowRight')-k_('KeyA','ArrowLeft'),lift=k_('KeyW','ArrowUp')-k_('KeyS','ArrowDown');
 if(touch)turn=touch.dx,lift=-touch.dy;
 let hd=Math.atan2(o.f[2],o.f[0]),cl=Math.asin(Math.max(-1,Math.min(1,o.f[1]))),bank=Math.atan2(-o.r[1],o.u[1]);
 const to=sub(gates[o.n%12].p,o.p),flat=Math.hypot(to[0],to[2]);let off=Math.atan2(to[2],to[0])-hd;off=Math.atan2(Math.sin(off),Math.cos(off));
 const ahead=Math.abs(off)<1;let rate=turn*1.15*(1+.15*mod().handling)*JETS[up.jet].turn;
 let want=lift*.55;
 const low=o.p[1]-Math.max(2,height(o.p[0]+o.f[0]*90,o.p[2]+o.f[2]*90));if(lift>=0&&low<25)want=Math.max(want,(25-low)/50);
 hd+=rate*dt;cl+=(Math.min(.7,want)-cl)*Math.min(1,4*dt);bank+=(rate*.7-bank)*Math.min(1,6*dt);
 o.f=[Math.cos(hd)*Math.cos(cl),Math.sin(cl),Math.sin(hd)*Math.cos(cl)];const r0=norm(cross(o.f,[0,1,0])),u0=cross(r0,o.f);
 o.u=add(u0.map(x=>x*Math.cos(bank)),r0,Math.sin(bank));o.r=cross(o.f,o.u);
 const boosting=keys.Space&&o.boost>0;o.boost=Math.max(0,Math.min(1,o.boost+(boosting?-.25/(1+.4*mod().tank):.1)*dt));
 const cruise=55+thr*115+mod().engine*8+JETS[up.jet].speed,target=(keys.ShiftLeft||keys.ShiftRight?Math.min(65,cruise):boosting?cruise+52:cruise)-o.f[1]*30,sp=Math.hypot(...o.v),nv=sp+(target-sp)*Math.min(1,.9*dt);
 o.v=o.f.map(x=>x*nv)}
let booms=[];
function explode(o){o.dead=2.5;booms.push({p:[...o.p],t:0});o.v=[0,0,0];carve(o.p[0],o.p[2],o.p[1]-height(o.p[0],o.p[2])<20?1:0);
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(o.p[1]-height(o.p[0],o.p[2])<8)carve(o.p[0]+i*5,o.p[2]+j*5,1);
 if(ac){const n=ac.sampleRate,buf=ac.createBuffer(1,n,n),d=buf.getChannelData(0);let l=0;for(let i=0;i<n;i++){l+=(Math.random()*2-1-l)*.08;d[i]=l*Math.pow(1-i/n,3)*4}
  const src=ac.createBufferSource();src.buffer=buf;src.connect(vol);src.start()}
 if(o===me)say('Boom!',1.5)}
function respawn(){const i=(me.n+11)%12,n=me.n,boost=me.boost;Object.assign(me,place(add(gates[i].p,[0,12,0]),i*STEP),{n,boost,dead:0,safe:2.5})}
function collide(){if(state!=='race'||me.dead>0||me.safe>0)return;
 for(const b of bots)if(!(b.dead>0)&&Math.hypot(...sub(me.p,b.p))<10){if(!saved())explode(me);explode(b);return}}
function fly(o,dt){
 const old=o.p;if(assist)easy(o,dt);else{
 const sp=Math.hypot(...o.v),vh=norm(o.v),auth=Math.min(1,sp/55);
 let pitch=k_('KeyS','ArrowDown')-k_('KeyW','ArrowUp'),roll=k_('KeyD','ArrowRight')-k_('KeyA','ArrowLeft'),yaw=k_('KeyE')-k_('KeyQ');
 if(touch)roll=touch.dx,pitch=touch.dy;
 if(!roll&&!pitch&&o.u[1]>0)roll=-o.r[1]*-1*.6;
 const want=[pitch*1.15,roll*2.6*(1+.15*mod().handling)*JETS[up.jet].turn,yaw*.6];o.rate=o.rate.map((x,i)=>x+(want[i]*auth-x)*Math.min(1,6*dt));
 const rot=(a,b,t)=>{const c=Math.cos(t),s=Math.sin(t),A=o[a],B=o[b];o[a]=add(A.map(x=>x*c),B,s);o[b]=add(B.map(x=>x*c),A,-s)};
 rot('f','u',o.rate[0]*dt);rot('u','r',o.rate[1]*dt);rot('f','r',o.rate[2]*dt);
 o.f=norm(add(o.f,sub(vh,o.f),Math.min(1,2*dt)));o.r=norm(cross(o.f,o.u));o.u=cross(o.r,o.f);
 const alpha=Math.atan2(-dot(o.v,o.u),dot(o.v,o.f));let cl=Math.max(-.9,Math.min(1.5,.2+5*alpha));if(Math.abs(alpha)>.3)cl*=.5;
 const boosting=keys.Space&&o.boost>0;o.boost=Math.max(0,Math.min(1,o.boost+(boosting?-.3/(1+.4*mod().tank):.07)*dt));
 const q=.0096*sp*sp,drag=q*(.07+.045*cl*cl+(k_('ShiftLeft','ShiftRight')?.12:0));
 let a=[0,-9.81,0];a=add(a,norm(cross(o.r,vh)),q*cl);a=add(a,vh,-drag);a=add(a,o.f,4+thr*11+mod().engine+JETS[up.jet].speed/8+(boosting?10:0));a=add(a,o.r,-dot(o.v,o.r)*sp*.015);
 o.v=add(o.v,a,dt)}
 o.p=add(o.p,o.v,dt);
 if(o.p[1]-Math.max(height(o.p[0],o.p[2]),2)<2.5){if(!saved())explode(o);return}
 if(o.p[1]>600)o.v[1]=Math.min(o.v[1],0);
 const gt=gates[o.n%12],d0=dot(sub(old,gt.p),gt.F),d1=dot(sub(o.p,gt.p),gt.F);
 if(d0<0&&d1>=0&&Math.hypot(...sub(o.p,gt.p))<(assist?45:34)){o.n++;up.cr+=25;save();o.boost=Math.min(1,o.boost+.2);
  if(o.n>=FINISH){state='done';endAt=clock;const bonus=Math.round([500,300,200,100][rank()-1]*DIFF[up.diff].pay);up.cr+=bonus;save();say(`+${bonus} credits\nFinished ${ordinal(rank())}\n${clock.toFixed(1)} s\nR or tap: race again\nEsc: upgrades`,1e9)}}
}
const progress=()=>me.n*STEP-Math.min(STEP,Math.hypot(...sub(gates[me.n%12].p,me.p))/M.rad);
const rank=()=>1+bots.filter(b=>b.done!==undefined||state!=='done'&&b.a>progress()).length;
const ordinal=n=>['1st','2nd','3rd','4th'][n-1];
function bot(b,dt){
 const D=DIFF[up.diff],k=x=>Math.min(1,x*dt),cap=(x,m)=>Math.max(-m,Math.min(m,x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
 if(b.sp===undefined)b.sp=75,b.turn=0,b.bank=0;
 let hd=Math.atan2(b.f[2],b.f[0]),cl=Math.asin(cap(b.f[1],1));
 const X=up.diff===2?1.8:1,a=b.a+(X>1?240:170)/M.rad,line=b.off*Math.abs(Math.sin(a/STEP*Math.PI))*(1+.3*Math.sin(clock*.5+b.i*3)),t=onTrack(a,line,5*Math.sin(clock*.7+b.i*2)*Math.abs(Math.sin(a/STEP*Math.PI)));
 let err=wrap(Math.atan2(t[2]-b.p[2],t[0]-b.p[0])-hd),climb=Math.atan2(t[1]-b.p[1],Math.hypot(t[0]-b.p[0],t[2]-b.p[2]));
 for(const o of bots){if(o===b||o.dead>0)continue;const d=sub(o.p,b.p),dist=Math.hypot(...d);if(dist<30)err-=cap(dot(d,b.r),1)*.25*(1-dist/30),climb-=(d[1]>0?.1:-.1)*(1-dist/30)}
 if(b.p[1]-height(b.p[0]+b.f[0]*90,b.p[2]+b.f[2]*90)<22)climb=Math.max(climb,.25);
 const J=JETS[up.diff?b.jet:0];
 b.turn+=(cap(err*2.2*J.turn*X,.9*J.turn*X)-b.turn)*k(3*X);hd+=b.turn*dt;cl+=(cap(climb,.45)-cl)*k(2.5*X);
 const gap=(progress()-b.a)*M.rad,target=X*(b.speed*D.speed*(1+.05*Math.sin(clock*.35+b.i*2.4))-Math.abs(b.turn)*14/J.turn+J.speed*(up.diff===2?1:.5)+cap(gap*D.band,16));
 b.sp+=(target-b.sp)*k(.7*X);b.bank+=(cap(Math.atan(b.turn*b.sp/9.8),1.25)-b.bank)*k(3.5);
 b.f=[Math.cos(hd)*Math.cos(cl),Math.sin(cl),Math.sin(hd)*Math.cos(cl)];const r0=norm(cross(b.f,[0,1,0])),u0=cross(r0,b.f);
 b.u=add(u0.map(x=>x*Math.cos(b.bank)),r0,Math.sin(b.bank));b.r=cross(b.f,b.u);
 b.p=add(b.p,b.f,b.sp*dt);b.p[1]=Math.max(b.p[1],height(b.p[0],b.p[2])+4);
 b.a+=wrap(Math.atan2(b.p[2]-C,b.p[0]-C)-b.a);
 if(b.a>=4*Math.PI&&b.done===undefined)b.done=clock}

/* ---------- render ---------- */
let scale=.65,w=0,h=0,fbo,color,depth,cp=[C+1200,120,C-500],cu=[0,1,0],last=performance.now(),slow=16;
function resize(){const nw=Math.max(2,Math.round(Math.min(innerWidth,1600)*scale)),nh=Math.round(nw*innerHeight/innerWidth);
 const vw=Math.min(innerWidth,1600),vh=Math.round(vw*innerHeight/innerWidth);if(cv.width!==vw||cv.height!==vh)cv.width=vw,cv.height=vh;if(nw===w&&nh===h)return;w=nw;h=nh;
 if(fbo){gl.deleteFramebuffer(fbo);gl.deleteTexture(color);gl.deleteRenderbuffer(depth)}
 gl.activeTexture(gl.TEXTURE2);color=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,color);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA16F,w,h);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
 depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)}
function frame(now){
 const ms=now-last,raw=Math.min(.033,Math.max(.001,ms/1000)),dt=paused?0:raw;simT+=dt;last=now;slow+=(Math.min(ms,80)-slow)*.05;
 if(slow>28&&scale>.35){scale-=.08;slow=20}else if(slow<17.5&&scale<.9){scale+=.02}
 resize();const t=simT;
 if(paused){}else if(state!=='menu'){const before=clock;clock+=dt;
  if(clock<0)say(String(Math.ceil(-clock)),.1);else{if(before<0)say('Go',1);
   me.safe-=dt;if(me.dead>0){me.dead-=dt;if(me.dead<=0)respawn()}else if(state==='race')fly(me,dt);else me.p=add(me.p,me.v,dt),me.p[1]=Math.max(me.p[1],height(me.p[0],me.p[2])+25);
   bots.forEach(b=>b.dead>0?b.dead-=dt:bot(b,dt));collide();
   for(const o of[me,...bots]){if(o.dead>0)continue;const g=Math.max(height(o.p[0],o.p[2]),2),c=o.p[1]-g;if(c<16){const p=Math.min(1,(16-c)/10);for(let k=0;k<4;k++){const q=add(o.p,o.f,-dt*k*25);carve(q[0],q[2],p)}
 if(puffs.length<900)for(let k=0;k<2;k++){const R=()=>Math.random()-.5;puffs.push([o.p[0]+R()*9,g+1,o.p[2]+R()*9,1-p,o.f[0]*12+R()*14,3+Math.random()*9*p,o.f[2]*12+R()*14])}}}}
  me.spin+=dt*40;
  cp=add(cp,sub(add(add(me.p,me.f,-22),me.u,6),cp),Math.min(1,9*dt));cp=add(cp,me.v,dt*(clock>0?.85:0));
  const off=sub(cp,me.p),dist=Math.hypot(...off);if(dist>32)cp=add(me.p,off,32/dist);
  cp[1]=Math.max(cp[1],height(cp[0],cp[2])+3);cu=norm(add(cu,sub(norm(add([0,1,0],me.u,.8)),cu),Math.min(1,4*dt)));
 }else cp=onTrack(t*.03,-60,40);
 const F=norm(sub(state==='menu'?onTrack(t*.03+.25):add(me.p,me.f,14),cp)),R=norm(cross(F,cu)),U=cross(R,F),th=state!=='menu'&&keys.Space?.72:.62;
 const lx=th*Math.max(w/h,1),lens=[lx,lx*h/w];
 for(let n=0;n<(paused?0:128);n++){const y=row++%TN;let any=0;for(let k=y*TN,e=k+TN;k<e;k++)if(TR[k]){TR[k]--;any=1}if(any)dirty.add(y)}
 upload();
 const all=state==='menu'?[]:[me,...bots],pl=new Float32Array(16);all.forEach((o,i)=>pl.set(o.dead>0?[0,-999,0,1]:[...o.p,1],i*4));
 const use=s=>{gl.useProgram(s.p);gl.uniform1i(s.u('hT'),0);gl.uniform1i(s.u('tT'),1);gl.uniform3fv(s.u('cam'),cp);gl.uniform3fv(s.u('cR'),R);gl.uniform3fv(s.u('cU'),U);gl.uniform3fv(s.u('cF'),F);
  gl.uniform2fv(s.u('lens'),lens);gl.uniform2f(s.u('res'),w,h);gl.uniform1f(s.u('time'),t);gl.uniform4fv(s.u('pl'),pl);for(const n of['hor','zen','sunC','amb','gcol','rcol'])gl.uniform3fv(s.u(n),M[n]);gl.uniform1f(s.u('frost'),M.frost);gl.uniform1f(s.u('aur'),M.aur);gl.uniform1f(s.u('time_'),t);gl.uniform1f(s.u('acc'),Math.min(1,Math.max(0,clock||0)/90))};
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.ALWAYS);
 use(terrain);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
 use(mesh);
 const draw=(m,p,r,u,f,col,glow=0)=>{gl.uniform3fv(mesh.u('P'),p);gl.uniform3fv(mesh.u('R'),r);gl.uniform3fv(mesh.u('U'),u);gl.uniform3fv(mesh.u('F'),f);gl.uniform3fv(mesh.u('col'),col);gl.uniform1f(mesh.u('glow'),glow);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count)};
 gates.forEach((g,i)=>{const next=state!=='menu'&&i===me.n%12;draw(ring,g.p,g.R,g.U,g.F,next?[1,.45,.03]:[.05,.4,.9],next?6:1.6)});
 if(state==='menu'){const a=t*.6;gl.uniform1f(mesh.u('skin'),pv??worn());draw(hangar[up.jet+5*(pk??up.kit[up.jet]??0)][level],add(add(cp,F,32),U,8),[Math.cos(a),0,Math.sin(a)],[0,1,0],[-Math.sin(a),0,Math.cos(a)],PAINT[up.paint])}
 const cols=[PAINT[up.paint],[.03,.18,.6],[.02,.35,.12],[.8,.45,.02]];
 all.forEach((o,i)=>{if(o.dead>0)return;const jet=o===me?up.jet:o.jet;gl.uniform1f(mesh.u('skin'),o===me?worn():0);draw(hangar[o===me?jet+5*(up.kit[jet]||0):jet][level],o.p,o.r,o.u,o.f,cols[i]);const tail=JETS[jet].tail;const hot=o===me&&keys.Space&&me.boost>0,len=(hot?5:2.2)*(1+.12*Math.sin(t*60+i)),k=(v,m)=>v.map(x=>x*m);
  draw(ball,add(o.p,o.f,tail+.2-len*.6),k(o.r,.7),k(o.u,.55),k(o.f,len),[1,.35,.06],hot?14:7);
  draw(ball,add(o.p,o.f,tail),k(o.r,.55),k(o.u,.45),k(o.f,.8),[.25,.5,1],12)});
 booms=booms.filter(b=>(b.t+=dt)<2.5);
 for(const b of booms){const k=Math.exp(-2.2*b.t),sc=(v,m)=>v.map(x=>x*m),rad=16*(1-Math.exp(-9*b.t))*Math.max(0,1-b.t*1.6);
  if(rad>0)draw(ball,b.p,sc([1,0,0],rad),sc([0,1,0],rad),sc([0,0,1],rad),[1,.4,.06],14*k);
  for(let i=0;i<70;i++){const h=1-2*(i+.5)/70,q=Math.sqrt(1-h*h),a=i*2.4,go=(20+(i*37%29))*(1-k),sz=(.3+(i%5)*.22)*(1-b.t/2.5);
   const at=[b.p[0]+Math.cos(a)*q*go,b.p[1]+h*go*.7+6*b.t-5*b.t*b.t,b.p[2]+Math.sin(a)*q*go],c=Math.cos(b.t*7+i),d=Math.sin(b.t*7+i);
   draw(cube,at,[c*sz,d*sz,0],[-d*sz,c*sz,0],[0,0,sz],i%3?[1,.3,.03]:[.05,.04,.04],i%3?.2+12*k:1)}}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);use(flakes);gl.bindVertexArray(null);gl.drawArrays(gl.POINTS,0,M.flakes);use(drift);gl.drawArrays(gl.POINTS,0,7000*M.frost);
 puffs=puffs.filter(f=>(f[3]+=dt/1.6)<1);for(const f of puffs){for(let j=0;j<3;j++)f[j]+=f[4+j]*dt;f[4]*=.97;f[6]*=.97;f[5]-=5*dt}
 use(puffProg);gl.bindVertexArray(puffVao);gl.bindBuffer(gl.ARRAY_BUFFER,puffBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(puffs.flatMap(f=>f.slice(0,4))),gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,puffs.length);gl.depthMask(true);gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,cv.width,cv.height);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,color);gl.generateMipmap(gl.TEXTURE_2D);
 gl.useProgram(post.p);gl.uniform1i(post.u('img'),2);gl.uniform2f(post.u('out_'),cv.width,cv.height);gl.drawArrays(gl.TRIANGLES,0,3);
 msgT-=dt;if(msgT<=0)$('msg').textContent='';
 $('arrow').textContent='';
 if(state==='race'){const d=sub(gates[me.n%12].p,me.p),ang=Math.atan2(dot(d,R),dot(d,F));
  $('arrow').textContent='▲';$('arrow').style.transform=`translateX(-50%) rotate(${ang}rad)`;
  $('hud').textContent=`${ordinal(rank())} of 4\nLap ${Math.min(LAPS,1+Math.floor(Math.max(0,me.n-1)/12))} of ${LAPS}\n${Math.max(0,clock).toFixed(1)} s\n${Math.round(Math.hypot(...me.v)*3.6)} km/h\nAltitude ${Math.round(me.p[1]-Math.max(2,height(me.p[0],me.p[2])))} m\nNext ring ${Math.round(Math.hypot(...d))} m, ${d[1]>15?'above':d[1]<-15?'below':'level'}\nThrottle ${Math.round(thr*100)}%\nBoost ${'▮'.repeat(Math.round(me.boost*10))}`}
 requestAnimationFrame(frame)}
cv.addEventListener('pointerdown',()=>{if(state==='done'&&clock-endAt>2)reset()});
requestAnimationFrame(frame);
