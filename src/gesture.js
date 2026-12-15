const gestures=(()=>{
 const wave=el('wave'),guide=el('guide'),accept=el('consent'),err=el('camera-error'),hud=el('handhud');
 const scope=el('constellation'),pen=scope.getContext('2d'),status=el('gesture-status');
 const device=document.createElement('video');device.playsInline=true;device.muted=true;device.autoplay=false;
 const input=orbitInput(),state=input.state;
 let running=false,session=0,track=null,stream=null,det=null,request=0,wait=0,busy=false,capture=0,lastVideo=-1,lastSeen=0,fall=-20;
 let trails=[[],[]],retreat=0,bend=0,motion=0;
 const labels={seek:'请在镜头前举起手',spin:'捏住旋转 · 松开停下',hover:'食指停留点星 · 捏合旋转',duet:'双手缩放 · 靠近蓄力',ready:'现在，迅速拉开双手！',meteor:'流星雨来了',tide:'指尖引潮'};
 const lines=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]];
 const meteors=Array.from({length:54},(_,i)=>[rnd()*1.31+.037,rnd()*.65-.18,.67+rnd()*.72,i*.047]);
 function title(s){if(status.textContent!==s)status.textContent=s}
 function stop(reason){
    if(!running)return;
    ++session;running=false;
    if(request)cancelAnimationFrame(request);request=0;clearTimeout(wait);
    if(stream)stream.getTracks().forEach(t=>t.stop());
    stream=track=null;device.pause();device.srcObject=null;
    if(det)det.close();det=null;
    busy=false;input.clear();trails=[[],[]];lastVideo=-1;bend=0;motion=0;
    pen.clearRect(0,0,304,206);
    body.classList.remove('hands');hud.hidden=true;
    wave.setAttribute('aria-pressed','false');wave.setAttribute('aria-label','摄像头手势');
    wave.title='摄像头手势 (G)';wave.querySelector('span').textContent='手势';
    if(reason)msg(reason)
 }
 function problem(e){
    const msgs={NotAllowedError:'浏览器没有授予摄像头权限。可在地址栏的权限设置里允许相机，或继续用鼠标玩。',NotFoundError:'没有找到摄像头。连接摄像头后再试，或继续用鼠标玩。',NotReadableError:'相机暂时无法读取。请检查它是否被其他应用占用。',SecurityError:'此窗口无法使用相机。请在 Edge 或 Chrome 中直接打开下载的网页。',TimeoutError:'摄像头暂时没有传来画面，请检查设备后重试。'};
    stop();
    err.textContent=msgs[e.name]||'手势识别暂时无法启动。请检查网络或重试，也可以用鼠标继续玩。';
    accept.textContent='再试一次';
    if(!document.hidden&&!guide.open)guide.showModal()
 }
 function toggle(){
    if(running){stop('摄像头已关闭');return}
    if(guide.open){guide.close();return}
    err.textContent='';accept.textContent='开启摄像头';guide.showModal()
 }
 wave.onclick=toggle;
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Escape'&&running)stop('摄像头已关闭');
   if(e.key.toLowerCase()==='g')toggle()
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',()=>stop());
 guide.addEventListener('click',e=>{
    if(e.target!==guide)return;
    const r=guide.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()
 });
 accept.onclick=async()=>{
    if(running)return;
    guide.close();audio();
    const id=++session;running=true;
    wave.setAttribute('aria-pressed','true');wave.setAttribute('aria-label','关闭摄像头');wave.title='关闭摄像头 (Esc)';
    wave.querySelector('span').textContent='关闭';hud.hidden=false;body.classList.add('hands');
    title('等待相机授权…');
    try{
       if(!navigator.mediaDevices?.getUserMedia)throw {name:'SecurityError'};
       const fresh=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
       if(id!==session||document.hidden){fresh.getTracks().forEach(tr=>tr.stop());if(id===session)stop();return}
       stream=fresh;track=fresh.getVideoTracks()[0];
       track.onended=()=>{if(session===id)stop('相机连接已结束')};
       title('载入手势模型 · 首次约 9 MB');
       device.srcObject=fresh;
       wait=setTimeout(()=>{if(session===id)problem({name:'TimeoutError'})},12000);
       await device.play();if(id!==session)return;clearTimeout(wait);
       const next=await startDetector();
       if(id!==session){next.close();return}
       det=next;title(labels.seek);lastSeen=performance.now();capture=0;
       request=requestAnimationFrame(time=>scan(time,id))
    }catch(e){if(id===session)problem(e)}
 };
 function targets(){
   if(!act)return starXY.map(([x,y],i)=>[x+cos(tm*.624+i*1.7)*3-mx*12,y+sin(tm*.624+i*1.7)*5-my*9,i]).filter(p=>!got.has(p[2]));
   if(act===2)return ['reprise','reset'].map((key,i)=>{
     let b=el(key).getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,5+i,41]
   });
   return []
 }
 async function scan(time,id){
    if(!running||session!==id)return;
    request=requestAnimationFrame(t=>scan(t,id));
    if(time-lastSeen>440&&state.points.length){input.clear();title(labels.seek);mini()}
    if(time-lastSeen>12000) {problem({name:'TimeoutError'});return}
    if(busy||time-capture<42||device.readyState<2||lastVideo===device.currentTime)return;
    lastVideo=device.currentTime;capture=time;busy=true;
    try{
       const data=await det.run(device);
       if(!running||id!==session)return;
       lastSeen=performance.now();
       const r=input.feed(data,device.videoWidth/device.videoHeight,lastSeen,{w:W,h:H,cinematic:act===1,targets:targets(),yaw:gy,pitch:gp,zoom:gz});
       if(r.yaw!=null){gy=r.yaw;gp=r.pitch}
       if(r.zoom!=null)gz=r.zoom;
       if(r.pluck!=null)Score.tick(r.pluck);
       if(r.storm){
          fall=tm;
          state.points.forEach(p=>burst(p.x*W,p.y*H,61,true));
          for(let i=0;i<5;i++)setTimeout(()=>{if(session===id)Score.note(i)},138*i)
       }
       if(r.tap!=null){
          if(r.tap<5)star(r.tap);else if(r.tap===5)ending();else reset()
       }
       if(state.points.length){
          let p=state.points[0];tx=p.x-.5;ty=p.y-.5;
          if(!state.grab&&state.points.length===1&&tm-retreat>.085&&trails[0].length){
             const last=trails[0][trails[0].length-1];
             if(Math.hypot(p.x*W-last[0],p.y*H-last[1])>12){
                sparks.push([p.x*W,p.y*H,randBetween(-22,22),randBetween(-23,16),.6,tm,1.4,true]);retreat=tm
             }
          }
       }
       state.points.forEach((p,i)=>{
          let arr=trails[i],l=arr[arr.length-1];
          if(l&&Math.hypot(l[0]-W*p.x,l[1]-H*p.y)>W*.34)arr.length=0;
          arr.push([p.x*W,p.y*H,tm]);if(arr.length>25)arr.shift()
       });
       title(state.mode==='hover'&&act===2?'指尖停在文字上选择':labels[state.mode]);
       mini()
    }catch(e){if(id===session)problem(e)}
    finally{if(id===session)busy=false}
 }
 function randBetween(a,b){return a+(b-a)*rnd()}
 function mini(){
    pen.clearRect(0,0,304,206);
    if(!state.points.length){
       pen.strokeStyle='#e7d09a74';pen.lineWidth=1.3;pen.setLineDash([5,9]);
       pen.beginPath();pen.arc(152,101,62,0,tau);pen.stroke();pen.setLineDash([]);
       pen.font='50px Georgia';pen.fillStyle='#ffdb90';pen.textAlign='center';pen.fillText('✧',152,116);return
    }
    for(let p of state.points){
       const color=state.grab?'#ffc675':'#8ee7fa';
       pen.strokeStyle=color;pen.lineWidth=2.3;
       for(let segment of lines){
          pen.beginPath();for(let i of segment)pen.lineTo(304-304*p.hand[i].x,p.hand[i].y*206);pen.stroke()
       }
       p.hand.forEach(({x,y},i)=>{
          pen.beginPath();pen.arc(304-x*304,y*206,i===8?6:3.1,0,tau);pen.fillStyle=i===8?'#ffcf64':'#fffde8';pen.fill()
       })
    }
 }
 function draw(t,dt){
   let strength=running&&state.points.length?.35-state.points[0].y:0;
   bend+=clamp(dt*4)*(strength-bend);
   if(!running)return;
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(let [u,v,s,d] of meteors){
      const q=(t-fall-d)/s;
      if(q>=0&&q<=1){
         const x=(u-q*.51)*W,y=(v+q*.537)*H;
         streak(x,y,x+.134*W,y-.141*H,sm(0,.14,q)*(1-sm(.48,1,q))*.95)
      }
   }
   if(state.points.length===2){
      const [a,b]=state.points,ax=a.x*W,ay=a.y*H,bx=b.x*W,by=b.y*H;
      for(let j=0;j<5;j++){
         ctx.strokeStyle=j%2?'#77f4ff':'#ffd596';ctx.lineWidth=j===2?1.9:.8;ctx.globalAlpha=j===2?.88:.4;
         ctx.beginPath();
         for(let i=0;i<=50;i++){
            let x=i/50,offset=sin(x*pi)*((j-2)*10+14*sin(t*3.4+x*6+j*1.4));
            ctx.lineTo(mix(ax,bx,x),mix(ay,by,x)+offset)
         }
         ctx.stroke()
      }
      for(let j=0;j<29;j++){
         let f=(t*.38+.381*j)%1;
         ctx.globalAlpha=.52+.46*cos(t*4+j*26);
         dot(mix(ax,bx,f),mix(ay,by,f)+11*sin(f*pi)*cos(f*4+t*3+j),1+j%3*.6,'#d4faff')
      }
   }
   trails.forEach((a,j)=>{
     while(a.length&&t-a[0][2]>.61)a.shift();
     for(let i=1;i<a.length;i++){
       let [x,y,b]=a[i],k=clamp(1-(t-b)/.61);ctx.globalAlpha=k*k*.8;
       ctx.lineWidth=.6+k*k*3.7;ctx.strokeStyle=state.grab?'#ffbc5a':'#64f1ff';ctx.lineCap='round';
       ctx.beginPath();ctx.moveTo(a[i-1][0],a[i-1][1]);ctx.lineTo(x,y);ctx.stroke()
     }
   });
   for(let p of state.points){
      let x=p.x*W,y=p.y*H,k=state.grab||state.target!==-1;
      ctx.globalAlpha=.96;gradient(ctx,x,y,34,[[0,'#fff'],[.17,k?'#ffd287cf':'#98fff8d8'],[1,'#66dffc00']]);
      ctx.strokeStyle=k?'#ffcf76':'#a7ffff';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,state.grab?8.5:14,0,tau);ctx.stroke();
      dot(x,y,3.3,'#fffef3');
      for(let i=0;i<3;i++)dot(x+cos(t*2.6+i*tau/3)*19,y+sin(t*2.6+i*tau/3)*19,1.7,'#ffe3af');
      if(state.fill>0){
          const a=targets().find(q=>q[2]===state.target);
          if(a){ctx.lineWidth=3.6;ctx.beginPath();ctx.arc(a[0],a[1],clamp(H*.052,24,45),-pi*.5,-pi*.5+state.fill*tau);ctx.strokeStyle='#fff3cd';ctx.stroke()}
      }
   }
   ctx.restore()
 }
 return {draw,bend:()=>bend,stop}
})();
