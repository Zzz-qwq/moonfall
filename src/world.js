'use strict';
const $=s=>document.querySelector(s), el=s=>document.getElementById(s);
const T=THREE, pi=Math.PI, tau=2*pi, {sin,cos,pow,min,max,abs,exp,sqrt}=Math;
const clamp=(v,a=0,b=1)=>min(max(v,a),b), sm=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const vec=a=>new T.Vector3().fromArray(a), mix=(a,b,k)=>a+(b-a)*k;
const sky=el('sky'), canvas=el('world'), fx=el('effects'), ctx=fx.getContext('2d'),base=sky.getContext('2d',{alpha:false});
let W,H,dpr,A,renderer,scene,cam,model,rig,tilt,whale,skyTex,moon,atlas,groups={},parts=[],starXY=[],lamps=[],glowMat,minute,body=document.body;
let yaw=.274,pitch=.197,zoom=1,gy=yaw,gp=pitch,gz=zoom, mx=0,my=0,tx=0,ty=0,sway=1,act=0,tm=0,ft=0,ts=0;
let seed=319;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const img=async url=>{let u=new Image();u.src=url;await u.decode();return u};
function gradient(cx,x,y,r,stops){
 const g=cx.createRadialGradient(x,y,0,x,y,r);
 for(let [p,c] of stops)g.addColorStop(p,c);
 cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2)
}
let quality=1,slow=0,fast=0;
function setDPR(){
 dpr=min(2.0,window.devicePixelRatio||1,Math.sqrt(2260000/(W*H)))*quality;
 renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);
}
function resize(){
 W=window.innerWidth;H=window.innerHeight;A=W/H;
 cam.aspect=A;cam.updateProjectionMatrix();
 setDPR();
 const res=min(2,max(1,devicePixelRatio),4096/max(W,H));
 sky.width=Math.round(W*res);sky.height=Math.round(H*res);let fxRes=min(res,Math.sqrt(1480000/(W*H)));fx.width=Math.round(W*fxRes);fx.height=Math.round(H*fxRes);
 ctx.setTransform(fxRes,0,0,fxRes,0,0);base.setTransform(res,0,0,res,0,0);
 const s=max(W/atlas.width,H/atlas.height);
 base.drawImage(atlas,(W-atlas.width*s)*.5,0,atlas.width*s,atlas.height*s);
 let xx=W*(A<.86?.801:A<1.44?.852:.798),yy=H*(A<.86?.187:A<1.26?.22:.257),r=min(H*.117,W*.093);
 gradient(base,xx,yy,r*3.7,[[0,'#fffed5'],[.262,'#ffe4a1bb'],[.285,'#ffd2847a'],[.36,'#ffce753a'],[.56,'#ffc78913'],[1,'#ffeeb700']]);
 base.drawImage(moon,xx-r,yy-r,r*2,r*2);
 base.save();base.translate(xx,yy);base.strokeStyle='#ffe8b085';base.lineWidth=.68;
 for(let i of [1.095,1.142,1.46]){
    base.beginPath();base.setLineDash(i==1.142?[1,6]:[]);base.arc(0,0,i*r,i==1.46?2.96:0,i==1.46?5.525:tau);base.stroke()
 }
 base.setLineDash([]);
 base.fillStyle='#ffdc9e';
 for(let a of [2.92,5.57,4.22]){
    base.beginPath();base.arc(cos(a)*r*1.46,sin(a)*r*1.46,1.7,0,tau);base.fill()
 }
 base.restore();
 let co=A>=1.35?[[.162,.512],[.304,.32],[.284,.694],[.742,.568],[.886,.455]]:
 A>.86?[[.09,.485],[.182,.324],[.162,.669],[.832,.646],[.923,.422]]:
 [[.128,.348],[.344,.237],[.149,.687],[.766,.716],[.888,.403]];
 starXY=co.map(([u,v])=>[u*W,v*H]);
 if(skyTex)skyTex.dispose();
 skyTex=new T.CanvasTexture(sky);skyTex.minFilter=T.LinearFilter;skyTex.generateMipmaps=false;
 skyTex.colorSpace=T.SRGBColorSpace;scene.background=skyTex;
}
function bulb(){
 let c=document.createElement('canvas');c.width=c.height=128;
 gradient(c.getContext('2d'),64,64,64,[[0,'#fff'],[.06,'#ffffffd6'],[.22,'#ffffff54'],[.48,'#ffffff14'],[1,'#ffffff00']]);
 return new T.CanvasTexture(c);
}
function studio(){
 // Equirectangular soft boxes. Reflections travel over the brass as you orbit.
 let w=256,h=128,a=new Float32Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let p=x/w,v=y/h,i=(y*w+x)*4;
    let j=pow(Math.max(0,sin(p*tau*3+.6)),11)*pow(sin(v*pi),6)*2.3;
    let k=pow(Math.max(0,sin((p-.14)*tau*2)),22)*exp(-(((v-.662)*8)**2))*5.8;
    let l=exp(-(((v-.48)*15)**2))*.55;
    a[i]=.039+.16*v+j+k*.38+l;a[i+1]=.06+.36*v+j*.68+k*.74+l*.78;a[i+2]=.13+.55*v+j*.46+k+l*.61;a[i+3]=1
 }
 let map=new T.DataTexture(a,w,h,T.RGBAFormat,T.FloatType);
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer);scene.environment=gen.fromEquirectangular(map).texture;
 scene.environmentIntensity=.46;gen.dispose();map.dispose()
}
async function loadModel(){
 const res=await fetch('assets/observatory.bin');
 if(!res.ok)throw Error('Scene data unavailable');
 const raw=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 model=new T.Group();rig=new T.Group();tilt=new T.Group();scene.add(tilt);tilt.add(rig);rig.add(model);
 model.rotation.x=-pi/2;model.position.y=-.95;
 let offset=0,mats={};
 for(let [key,[hex,metal,rough,emit]] of Object.entries(MODEL.pal)){
    const c=new T.Color('#'+hex);
    let m=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough,side:key==='Silk'||key==='Antique'||key==='Lapis'?T.DoubleSide:T.FrontSide});
    if(emit){m.emissive.copy(c);m.emissiveIntensity=emit*.795;if(key==='Lamplight'||key==='Core'){m.color.multiplyScalar(.18);m.emissive.set(key==='Lamplight'?0xff8227:0xffca72);m.emissiveIntensity=emit*(key==='Core'?.524:.664)};m.userData.watt=m.emissiveIntensity;lamps.push(m)}
    mats[key]=m
 }
 for(let [g,m,n,k] of MODEL.items){
    if(!groups[g]){
      let ob=groups[g]=new T.Group();model.add(ob);
      if(g==='08')ob.position.copy(vec(MODEL.pivot));
      if(g==='13')ob.position.copy(vec(MODEL.orb))
    }
    const arr=new Int16Array(raw,offset,n*6);offset+=n*12;
    const pos=new Float32Array(n*3),norm=new Int16Array(n*3);
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){
        pos[3*i+j]=arr[6*i+j]/4096;norm[3*i+j]=arr[6*i+j+3]*64
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.BufferAttribute(norm,3,true));
    geo.setIndex(new T.BufferAttribute(new Uint32Array(raw,offset,k),1));offset+=4*k;
    const mesh=new T.Mesh(geo,mats[m]);mesh.name=m;
    mesh.castShadow=mesh.receiveShadow=!mats[m].userData.watt;groups[g].add(mesh)
 }
 let map=bulb();
 for(let [p,r,c,b,g] of MODEL.glows){
    const sp=new T.Sprite(new T.SpriteMaterial({map,color:'#'+c,transparent:true,blending:T.AdditiveBlending,opacity:b,depthTest:true,depthWrite:false}));
    sp.renderOrder=4;sp.scale.setScalar(r*1.23);const group=groups[g.slice(0,2)];
    sp.position.copy(vec(p)).sub(group.position);group.add(sp);parts.push([sp,b])
 }
 minute=vec(MODEL.sec);
 scene.add(new T.HemisphereLight(0xb8dcff,0x668dbc,.82));
 function sun(c,e,x,y,z){let s=new T.DirectionalLight(c,e);s.position.set(x,y,z);scene.add(s);return s}
 let key=sun(0xfff1d6,2.06,5,8,4);key.castShadow=true;key.shadow.mapSize.set(1536,1536);
 Object.assign(key.shadow.camera,{left:-5.75,right:5.75,top:5.75,bottom:-5.75,near:1,far:24});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00022;key.shadow.normalBias=.013;key.shadow.radius=2;
 sun(0x66baff,1.68,-5,3,2);sun(0xffd597,3.06,4,2,-4);sun(0x81deff,1.64,-.7,1,-3);
 const honey=new T.PointLight(0xff9335,4.45,5,1.8);honey.position.set(0,-3.09,1.36);model.add(honey);
 const pool=new T.PointLight(0x42ecff,4,5,2);pool.position.set(0,-2.46,-3.78);model.add(pool)
}
async function init(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene=new T.Scene();cam=new T.PerspectiveCamera(24,1,.2,120);cam.position.z=26.5;
 [atlas,moon]=await Promise.all(art.map(img));art.length=0;
 resize();studio();await loadModel();
 whale=createWhale(T);scene.add(whale.object);
 window.addEventListener('resize',resize);
 install();paint(0,0);requestAnimationFrame(loop);body.classList.add('ready');el('wait').setAttribute('aria-hidden','true')
}
const orbital=vec(MODEL.normal);
let lastShadow=-100,prevAngle=0;
function renderWorld(t,dt){
 if(dt>.049&&dt<.119){slow++;fast=0}else if(dt>.0001&&dt<.024){slow=max(0,slow-1);fast++}
 if(slow>=21&&quality>.685){quality=max(.68,quality-.16);slow=0;fast=0;setDPR()}
 if(fast>=220&&quality<1){quality=min(1,quality+.16);slow=0;fast=0;setDPR()}
 let s=act===1?ft:0;
 let reveal=sm(.4,6.25,s)*(1-sm(21.5,28.2,s)),tide=sm(0,3.2,s)*(1-sm(22,28,s));
 let w=1-exp(-dt*5.7);
 mx=mix(mx,tx,w);my=mix(my,ty,w);pitch=mix(pitch,gp,w);yaw=mix(yaw,gy,w);zoom=mix(zoom,gz,w);
 let ratio=min(.967,A*1.087, .768+sm(1.04,1.45,A)*.2,W<=800&&H>520?.755:.98),tiltY=yaw+mx*.043+sin(t*.215)*.047;
 rig.rotation.y=-tiltY-tide*(.2*sin(s*.27)+.13);
 tilt.rotation.x=pitch+my*.04+.014*cos(t*.456)-tide*.19;
 tilt.position.set((A>1.13?-1.91:-.32)*reveal, .061*sin(t*1.05)-.018+reveal*(A>1.16?-2.16:-1.75),0);
 tilt.scale.setScalar(ratio*zoom*(1-.543*reveal+.058*(tide-reveal)));
 groups['02'].rotation.z=t*tau/60+s*.022;groups['08'].quaternion.setFromAxisAngle(minute,-t*tau/60);
 groups['13'].quaternion.setFromAxisAngle(orbital,-t*.137-s*.091);
 let power=1+(act===0?count:5)*.066+sin(t*2.1)*.026;
 for(let m of lamps)m.emissiveIntensity=m.userData.watt*(1+(power-1)*.66);
 for(let [sp,b] of parts)sp.material.opacity=b*power;
 if(t-lastShadow>.23||abs(prevAngle-tiltY)>.04||act===1&&t-lastShadow>.075){
    renderer.shadowMap.needsUpdate=true;lastShadow=t;prevAngle=tiltY
 }
 if(act===1&&s>1.5){
    let q=clamp((s-1.5)/24.4),u=sm(0,1,q),p=whale.object;
    const scale=min(1.22,A*.82);
    let cx=(q-.5)*(A>.92?15:9)*scale+.58*scale;
    p.position.set(cx,1.38+sin(q*pi)*.83-.49*cos(q*tau+.37),-3.5+5.26*sin(q*pi));
    p.scale.setScalar(scale*(1+.085*sin(q*tau)));
    p.position.y+=gestures.bend()*.92;p.rotation.set(.08+.16*sin(s*.63),-.39*cos(pi*q),.17*cos(q*6.18)+.074*sin(s*.67)+.065+gestures.bend()*.31);
    whale.update(s,sm(1.73,6.2,s)*(1-sm(19.5,25.7,s)))
 }else whale.update(0,0);
 renderer.render(scene,cam)
}
