// Coordinates are mirrored once. Gesture decisions use the unprojected palm width.
function orbitInput(){
 const state={mode:'seek',points:[],target:-1,fill:0,grab:false};
 let drag,zoomPair,candidate=-1,t0=0,prev=-1,fadeAt=0,silenceUntil=0,together=0,fireAt=-1e5,plucked=0;
 function clearAim(){candidate=state.target=-1;state.fill=0}
 function clear(){
    state.mode='seek';state.points=[];state.grab=false;drag=zoomPair=null;
    together=0;prev=-1;clearAim()
 }
 function feed(hands,ar,now,env){
    const {w,h,cinematic,targets}=env;
    const result={};
    const metric=(p,q)=>Math.hypot((p.x-q.x)*ar,p.y-q.y);
    if(!hands.length){if(now>fadeAt)clear();return result}
    if(prev>=0&&now-prev>360)clear();
    fadeAt=now+155;
    let dt=prev<0?0:now-prev;prev=now;
    let a=hands.map(hand=>{
       const r=Math.max(.021,metric(hand[5],hand[17]),.85*metric(hand[0],hand[9]));
       const pinch=metric(hand[4],hand[8])/r;
       const px=.5+(.5-hand[8].x)*1.54,py=.5+(hand[8].y-.414)*1.53;
       let palm={x:0,y:0};for(let i of [0,5,9,13,17]){palm.x+=(1-hand[i].x)*.2;palm.y+=hand[i].y*.2}
       return {x:clamp(px,.014,.986),y:clamp(py,.021,.976),pinch,palm,hand}
    }).sort((a,b)=>a.x-b.x);
    const prevPts=state.points;
    if(prevPts.length===a.length){
        a.forEach((p,i)=>{
           const l=prevPts[i],speed=Math.hypot(p.x-l.x,p.y-l.y);
           const f=clamp(1-Math.exp(-dt/(speed>.076?32:77)),.21,.89);
           p.x=mix(l.x,p.x,f);p.y=mix(l.y,p.y,f);
           p.palm.x=mix(l.palm.x,p.palm.x,f);p.palm.y=mix(l.palm.y,p.palm.y,f)
        })
    }
    state.points=a;
    if(a.length>1){
       state.grab=false;drag=null;clearAim();
       const span=Math.hypot(a[1].palm.x-a[0].palm.x,(a[1].palm.y-a[0].palm.y)/ar);
       if(!zoomPair)zoomPair={base:span,z:env.zoom,n:Math.floor(span*10)};
       state.mode='duet';
       if(!cinematic)result.zoom=clamp(zoomPair.z*Math.exp((span-zoomPair.base)*2.06),.62,1.96);
       const n=Math.floor(span*10);
       if(n!==zoomPair.n&&now-plucked>183){result.pluck=n%5;plucked=now;zoomPair.n=n}
       if(span<.268&&now-fireAt>3600)together=now;
       if(together&&span>.50&&now-together<1600){
           result.storm=true;together=0;fireAt=now
       }
       if(now-together>1600)together=0;
       if(together)state.mode='ready';if(now-fireAt<1750)state.mode='meteor';
       return result
    }
    if(zoomPair){silenceUntil=now+320;zoomPair=null;together=0}
    const v=a[0],x=v.x*w,y=v.y*h;
    let grip=state.grab?v.pinch<.50:v.pinch<.307;
    state.grab=grip;
    if(grip&&!cinematic){
       clearAim();state.mode='spin';silenceUntil=now+215;
       if(!drag)drag={...v.palm,gy:env.yaw,gp:env.pitch};
       result.yaw=drag.gy-(v.palm.x-drag.x)*8.15;
       result.pitch=clamp(drag.gp+(v.palm.y-drag.y)*3.31,-.52,1.26);
       return result
    }
    drag=null;state.mode='hover';
    if(cinematic){clearAim();state.mode='tide';return result}
    let closest=-1,dMin=Infinity;
    if(now>silenceUntil){
       targets.forEach(([cx,cy,id,rad])=>{
          let d=Math.hypot(cx-x,cy-y),r=rad||clamp(Math.min(w,h)*.08,36,88);
          if(d<dMin&&d<r*(candidate===id?1.29:1)){dMin=d;closest=id}
       })
    }
    if(closest!==candidate){candidate=closest;t0=now}
    state.target=candidate;
    state.fill=candidate===-1?0:clamp((now-t0)/(candidate>=5?1020:560));
    if(state.fill>=1){
        result.tap=candidate;silenceUntil=now+465;
        clearAim()
    }
    return result
 }
 return {state,feed,clear}
}
