/* Anthe — suspended between two tides. All dimensions in body space. */
window.createWhale = function createWhale(T) {
  const object = new T.Group()
  object.name = 'Anthe · 月鲸'
  const PI=Math.PI, tau=PI*2, {sin,cos,pow}=Math
  const time = {value:0}, opacity={value:0}
  let seed=49823
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function profile(rows,u) {
    const n=rows.length-1, f=Math.max(0,Math.min(n,u*n)), i=Math.min(Math.floor(f),n-1), t=f-i
    return rows[i].map((b,k)=>{
      const a=rows[Math.max(i-1,0)][k], c=rows[i+1][k],d=rows[Math.min(i+2,n)][k]
      return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(-a+3*b-3*c+d)))
    })
  }
  const spine=[
    [-4.14,.49,.41,.04],[-3.98,.57,.32,.19],[-3.66,.58,.18,.17],
    [-3.21,.55,.03,.20],[-2.72,.52,-.15,.24],[-2.18,.55,-.27,.31],
    [-1.76,.56,-.42,.37],[-1.05,.68,-.60,.49],[-.36,.82,-.78,.65],
    [.4,.93,-.92,.79],[1.18,.99,-1.01,.92],[1.99,1,-1.02,.99],
    [2.54,.97,-.98,.99],[3.08,.83,-.9,.90],[3.68,.71,-.77,.76],
    [4.17,.58,-.58,.61],[4.61,.45,-.4,.42],[4.86,.33,-.23,.26],
    [4.97,.21,-.07,.12],[5,.1,.1,.001]
  ]
  const body=(u,a,k=1)=>{
    const [x,h,b,w]=profile(spine,u)
    return [x,(h+b+(h-b)*cos(a)*k)*.5,w*sin(a)*k]
  }
  const fanRows=[[-3.92,.21,.085],[-4.02,.47,.116],[-4.16,.53,.093],
    [-4.29,.51,.074],[-4.48,.43,.064],[-4.68,.32,.052],[-4.96,.16,.036],[-5.23,.005,.002]]
  function fan(s,u,a) {
    const [x,r,w]=profile(fanRows,u), v=s*u*1.90, q=w*sin(a)+.055*cos(5*u)+.2*r*u*cos(a)
    return [x+r*cos(a),.43+v*.62+q*.785,v*.785-q*.62]
  }
  const armRows=[[1.97,-.34,.7,.35,.14],[1.81,-.53,1.16,.43,.125],
    [1.53,-.79,1.58,.48,.115],[1.16,-1.09,1.93,.47,.095],
    [.65,-1.39,2.17,.42,.08],[.17,-1.65,2.29,.32,.067],[-.48,-1.94,2.48,.195,.047],
    [-1.13,-2.15,2.74,.003,.003]]
  function arm(s,u,a) {
    const [x,y,z,r,h]=profile(armRows,u)
    const c=r*cos(a)*(1+.061*sin(59*u)*Math.max(0,cos(a))),w=h*sin(a)
    return [x+c,y+w*.91-c*.37+u*u*(s<0?.64:0),s*(z+c*.32+w*.41)]
  }
  const dorsalRows=[[-2.65,.41,.02],[-2.12,.58,.092],[-1.96,.64,.078],[-1.88,.89,.023],
    [-1.63,.73,.105],[-1.41,.64,.126],[-.94,.56,.035]]
  function dorsal(u,a){
    const [x,h,w]=profile(dorsalRows,u)
    return [x,.38+(h-.38)*cos(a),w*sin(a)]
  }
  const common=`
    uniform float t;
    attribute float wing;
    vec3 swim(vec3 p,float w) {
      float beat=t*1.38;
      float cs=smoothstep(.0,4.6,.7-p.x)*(1.-abs(w));
      float tilt=cs*.145*sin(beat+p.x*.4);
      p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.yz;
      float bend=p.x+.52*max(0.,1.65-abs(p.x+5.5));
      p.y+=.081*sin(beat+p.x*.54)+cs*(.17+.86*sin(beat+bend*.72));
      p.z+=cs*.21*cos(beat*.5+p.x*.5);
      float fan=t*.81-abs(w)*.8;
      p.y+=abs(w)*.69*sin(fan);
      p.z+=w*.34*cos(fan);
      p.x+=abs(w)*.16*cos(fan);
      return p;
    }
  `
  const surfaceVert = common+`
    varying vec3 P,N,V;
    varying vec2 UV;
    void main(){
      P=position; UV=uv;
      vec3 p=swim(position,wing);
      vec3 a=normalize(cross(normal,abs(normal.y)>.9?vec3(1,0,0):vec3(0,1,0)));
      vec3 b=cross(normal,a);
      vec3 da=swim(position+.014*a,wing)-p;
      vec3 db=swim(position+.014*b,wing)-p;
      N=normalMatrix*normalize(cross(da,db));
      vec4 view=modelViewMatrix*vec4(p,1.);
      V=-view.xyz;
      gl_Position=projectionMatrix*view;
    }
  `
  const surfaceFrag=`
    uniform float alpha,t,part;
    varying vec3 P,N,V;
    varying vec2 UV;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 n=normalize(N);
      float nv=clamp(dot(n,normalize(V)),0.,1.);
      float edge=pow(1.-nv,2.1);
      vec2 a=vec2(P.x*.91,P.y*1.6+P.z*.77);
      float cloud=.55*noise(a+vec2(t*.053,0.))+.26*noise(a*2.8)+.12*noise(a*6.2)+.07*noise(a*18.);
      float glow=pow(clamp(cloud+.04,0.,1.),2.);
      vec3 hues=mix(vec3(.062,.103,.285),vec3(.023,.75,.88),glow);
      hues+=vec3(.09,.04,.16)*pow(.5+.5*sin(P.x*1.6+P.y*2.+.35*t),3.);
      hues*=.86+.3*dot(n,normalize(vec3(.48,.72,.6)));
      if(part<.5){
        float jaw=abs(UV.y-3.14159265);
        float hem=1.23+.28*smoothstep(2.35,4.82,P.x);
        float belly=(1.-smoothstep(hem-.21,hem,jaw))*smoothstep(-1.89,2.52,P.x);
        float folds=jaw*35.+.5*sin(2.*P.x+jaw);
        float rib=pow(.5+.5*cos(folds),3.);
        vec3 pearl=mix(vec3(.09,.45,.65),vec3(.62,.96,1.),pow(abs(n.y),.78));
        pearl+=rib*vec3(.22,.19,.14)*smoothstep(-.42,2.6,P.x);
        hues=mix(hues,pearl,belly);
        float head=smoothstep(2.65,3.2,P.x);
        hues+=head*(1.-smoothstep(.012,.065,abs(hem-jaw)))*vec3(.62,.63,.40);
        hues*=1.-head*(1.-smoothstep(.02,.06,abs(hem+.047-jaw)))*.72;
        float eye=length(vec2(P.x-3.055,(jaw-1.462)*.87));
        hues=mix(hues,vec3(.012,.033,.077),1.-smoothstep(.082,.114,eye));
        hues+=vec3(.95,.72,.38)*(1.-smoothstep(.009,.027,abs(eye-.059)));
        hues+=vec3(.98,.84,.54)*(1.-smoothstep(.012,.029,length(vec2(P.x-3.069,(jaw-1.477)*.87))));
      } else {
        float outer=smoothstep(.74,1.,abs(cos(UV.y)));
        hues+=vec3(.19,.48,.47)*outer;
        hues+=vec3(.4,.39,.28)*pow(UV.x,3.);
        hues+=.09*pow(.5+.5*cos(17.*UV.y+sin(5.*UV.x)),6.);
      }
      hues+=edge*vec3(.45,.94,1.1);
      hues+=vec3(.24,.15,.03)*pow(edge,2.);
      gl_FragColor=vec4(hues,alpha*(.84+.16*edge));
    }
  `
  function geo(arr){
    const g=new T.BufferGeometry()
    for(const [n,values,k] of arr)g.setAttribute(n,new T.Float32BufferAttribute(values,k))
    return g
  }
  function place(o,name,order){
    o.name=name; o.renderOrder=order; o.frustumCulled=false
    object.add(o)
  }
  function material(vertexShader,fragmentShader,extra={},add=false){
    return new T.ShaderMaterial({
      vertexShader,fragmentShader, uniforms:{alpha:opacity,t:time,...extra},
      transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending
    })
  }
  function skin(name,order,fn,nu,nv,flip,part,side=0) {
    const xyz=[],uv=[],indices=[],wing=[]
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const u=i/nu,v=tau*j/nv
      xyz.push(...fn(u,v));uv.push(u,v);wing.push(side*u*u)
      if(i===nu||j===nv)continue
      const a=i*(nv+1)+j,b=a+nv+1
      if(flip)indices.push(a,a+1,b,b,a+1,b+1)
      else indices.push(a,b,a+1,b,b+1,a+1)
    }
    const g=geo([['position',xyz,3],['wing',wing,1],['uv',uv,2]])
    g.setIndex(indices);g.computeVertexNormals()
    const normal=g.attributes.normal
    for(let i=0;i<=nu;i++){
      const a=i*(nv+1),b=a+nv
      const n=new T.Vector3().fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,b)).normalize()
      normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z)
    }
    place(new T.Mesh(g,material(surfaceVert,surfaceFrag,{part:{value:part}})),name,order)
  }
  skin('Mantle',8,body,104,64,true,0)
  skin('Dorsal',7,dorsal,36,12,true,1)
  for(const s of [-1,1]){
    skin('Fluke',8,(u,a)=>fan(s,u,a),38,20,s>0,1)
    skin('Flipper',s>0?9:6,(u,a)=>arm(s,u,a),86,24,s>0,1,s)
  }
  const sparkData=[],sparkPos=[],sparkWing=[],linePos=[],lineWing=[],lineData=[]
  function gem(p,size,gold,bright=1,wing=0){
    sparkPos.push(...p);sparkWing.push(wing)
    sparkData.push(size,gold,bright,tau*rand())
  }
  function strand(fn,length,gold,bright,w=0,frequency=0){
    let prev
    for(let j=0;j<=length;j++){
      const u=j/length, p=fn(u), k=(typeof w==='function')?w(u):w
      const data=[gold,bright*pow(Math.max(0,sin(PI*u)),.39)]
      if(prev){
        linePos.push(...prev.p,...p); lineData.push(...prev.data,...data); lineWing.push(prev.k,k)
      }
      if(frequency>0&&j%frequency===0)gem(p,2.+3.*rand(),gold,.74,k)
      prev={p,k,data}
    }
  }
  // Dust freckles, a pair of milky ways, and the luminous seams of the flukes.
  for(let i=0;i<2100;i++){
    const u=rand()*.96, a=rand()*2.77, k=pow(rand(),5.)
    gem(body(u,a,1.008),1.05+3.4*k,rand(),.34+.6*k)
  }
  for(let k=0;k<2;k++){
    const v=u=>.79+.52*sin(u*8.8+.6+k*.38)+k*.11
    strand(u=>body(u*.87+.048,v(u),1.018),80,k,.16)
    for(let i=0;i<730;i++) {
      const u=rand(),a=v(u)+(rand()-.5)*(.04+rand()*.46)
      gem(body(u*.87+.048,a,1.015+rand()*.012),1+2.8*pow(rand(),3),k,.64)
    }
  }
  for(const s of [-1,1]){
    for(const a of [0,PI]){
      strand(u=>arm(s,u,a),84,a===0?1.:0.,s===1?.66:.19,u=>s*u*u,4)
      strand(u=>fan(s,u,a),52,a===0?1.:0.,.8,0,3)
    }
    for(let i=0;i<285;i++){
      const u=rand()
      gem(fan(s,u,PI*rand()),1.2+2.7*rand(),rand(),.54)
      if(s===1)gem(arm(s,u,PI*rand()),1.5+3.*rand(),rand(),.64,u*u)
    }
  }
  strand(u=>body(u*.74+.19,.03,1.011),105,.82,.69,0,4)
  strand(u=>body(u*.8+.15,PI,1.011),80,.13,.5,0,4)
  strand(u=>dorsal(u,0),32,.72,.48,0,4)
  for(let i=0;i<3;i++)strand(u=>body(.635+.328*u,.31+i*.42-.21*u,1.015),36,.99,.17,0,4)
  const signs=[[.313,1.14],[.386,.83],[.448,1.43],[.515,.97],[.561,1.30],[.619,.68],[.697,1.01],[.722,.39]]
  for(let i=0;i<signs.length;i++) {
    const [u,v]=signs[i]
    const p=body(u,v,1.024)
    gem(p,7+rand()*6,1.,1.5);gem(p,29.,.9,.35)
    if(!i)continue
    const [u0,v0]=signs[i-1]
    strand(q=>body(u0+(u-u0)*q,v0+(v-v0)*q,1.024),10,.97,.65)
  }
  // Fine stardust carried by two fans of moving water.
  // Negative wing values below -1 encode distance along the wake.
  for(let i=0;i<16;i++){
    const s=i%2?1:-1, level=.17+rand()*.83
    const [x,y,z]=fan(s,level,PI), l=2.6+rand()*5.4, phase=rand()*tau
    function at(u){
      return [x-u*l,y+u*(y*.48+.58*sin(phase+u*5.7)),z+.88*u*cos(u*5.1+phase)]
    }
    strand(at,67,i%3?0:1,.15+rand()*.22,u=>-2-u)
    for(let j=0;j<100;j++){
      const u=rand(), p=at(u).map(c=>c+(rand()-.5)*(.06+.48*u))
      gem(p,1.6+rand()*3.9,i%3===0?1:0,(1-u)*(.32+rand()*.73),-2-u)
    }
  }
  // Soft spill, assembled from many small lights along the outline.
  for(let i=0;i<125;i++){
    const u=.12+.85*i/125
    gem(body(u,.1),35+rand()*38,.02,.094)
    gem(body(u,PI),46+rand()*35,.07,.12)
  }
  const dustVert=common+`
    vec3 drift(vec3 p) {
      if(wing>=-1.)return swim(p,wing);
      float u=-wing-2.;
      p.y+=u*(.52*sin(t*1.29-u*6.7)+.19*sin(5.*p.z+t*.64));
      p.z+=u*.83*cos(t*.93-7.4*u);
      return swim(p,0.);
    }
  `
  const pointsMat=material(dustVert+`
    attribute vec4 dust;
    varying vec4 tone;
    void main(){
      vec4 q=modelViewMatrix*vec4(drift(position),1.);
      gl_Position=projectionMatrix*q;
      float px=length(modelViewMatrix[0].xyz)*projectionMatrix[1][1]*5.4/max(0.01,-q.z);
      gl_PointSize=clamp(dust.x*clamp(px,.53,1.83),1.5,114.);
      float twinkle=.75+.25*cos(t*(1.8+sin(dust.w))+dust.w*3.);
      tone=vec4(dust.x,dust.y,dust.z*twinkle,dust.w);
    }`,`
    uniform float alpha;
    varying vec4 tone;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float d=dot(p,p);
      vec3 col=mix(vec3(.52,.98,1.),vec3(1.,.74,.32),tone.y);
      float a=exp(-d*5.);
      if(tone.x<15.){
        a=exp(-d*3.7);
        if(tone.x>6.)a+=.6*exp(-abs(p.x*p.y)*76.-d*2.);
        col+=vec3(.32)*exp(-d*12.);
      }
      gl_FragColor=vec4(col,tone.z*a*alpha);
    }`,{},true)
  const threadsMat=material(dustVert+`
    attribute vec2 spark;
    varying vec2 tone;
    void main(){
      tone=spark;
      if(wing<-1.)tone.y*=max(0.,1.+.96*(wing+2.));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(drift(position),1.);
    }`,`
    uniform float alpha;
    varying vec2 tone;
    void main(){
      gl_FragColor=vec4(mix(vec3(.29,.82,1.),vec3(1.,.79,.42),tone.x),alpha*tone.y);
    }`,{},true)
  const stars=geo([['position',sparkPos,3],['wing',sparkWing,1],['dust',sparkData,4]])
  const lines=geo([['position',linePos,3],['wing',lineWing,1],['spark',lineData,2]])
  place(new T.LineSegments(lines,threadsMat),'Filaments',10)
  place(new T.Points(stars,pointsMat),'Constellation',11)
  function update(t,fade=1) {
    time.value=t
    opacity.value=Math.min(1,Math.max(0,fade))
    object.visible=opacity.value>.001
  }
  update(0,0)
  return {object,update}
}
