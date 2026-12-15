let count=0,got=new Set(),stars=[],sparks=[],traces=[],notes=[],last=0,finalTime=0,muted=false,started=false,tips=0;
const shots=Array.from({length:7},(_,i)=>[rnd()*.95+.12,.017+rnd()*.35,1.1+rnd()*.9,i*3.08+rnd()*1.4]);
const dust=Array.from({length:154},()=>[rnd(),rnd(),.27+1.45*rnd()**3,rnd()*tau,rnd()]);
const fireflies=Array.from({length:104},()=>[rnd(),rnd(),.53+1.28*rnd(),rnd()*tau,rnd()]);
const lyrics=['点亮散落的五颗星','一颗星落进钟里','两颗星拨动潮汐','第三颗，唤醒沉睡的海','再一颗，夜空就有了回声','听，有谁在靠近'];
const paths=[[1,0],[0,2],[2,3],[3,4]];
function msg(a){clearTimeout(tips);el('toast').textContent=a;el('toast').style.opacity='1';tips=setTimeout(()=>el('toast').style.opacity='0',2050)}
function audio(){
 if(!muted&&!started){started=true;Score.start();el('sound').className='on';el('sound').setAttribute('aria-label','静音');el('sound').title='静音 (M)'}
}
function silence(){
 if(!started&&!muted){audio();Score.tick(1);return}
 muted=!muted;Score.mute(muted);started=!muted;
 el('sound').className=muted?'off':'on';el('sound').setAttribute('aria-label',muted?'开启音乐':'静音');el('sound').title=(muted?'开启音乐':'静音')+' (M)'
}
function burst(x,y,num=24,cold=false){
 for(let i=0;i<num;i++){
 let a=tau*rnd(),v=24+160*rnd();sparks.push([x,y,cos(a)*v,sin(a)*v,.67+1.11*rnd(),tm,rnd()*1.7+.45,cold])
 }
}
function home(){gy=.274;gp=.197;gz=1; yaw-=Math.round((yaw-gy)/tau)*tau}
function star(i){
 audio();if(act===1)return;
 if(got.has(i)){Score.note(i);burst(...starXY[i],15);return}
 got.add(i);count=got.size;
 const [x,y]=starXY[i];burst(x,y,47);
 traces.push([x,y,tm,i]);
 Score.note(i);
 stars[i].classList.add('done');stars[i].disabled=true;
 $('#scale').children[count-1].classList.add('lit');
 el('lyric').textContent=lyrics[count];
 if(count===5)setTimeout(ending,1130)
}
function ending(){
 if(act===1)return;
 home();act=1;ft=0;finalTime=performance.now();body.classList.remove('ended');el('after').hidden=true;
 body.classList.add('movie');el('home').disabled=true;el('film').textContent='';audio();Score.finale();
 burst(W/2,H*.51,123,true)
}
function reset(){
 got.clear();count=0;act=0;body.classList.remove('ended');el('after').hidden=true;
 el('lyric').textContent=lyrics[0];
 for(let i=0;i<5;i++){stars[i].classList.remove('done');stars[i].disabled=false;$('#scale').children[i].classList.remove('lit')}
 home()
}
function install(){
 for(let i=0;i<5;i++){
    let b=document.createElement('button');b.className='star';b.setAttribute('aria-label','点亮第'+(i+1)+'颗星');
    b.style.setProperty('--a',(-.57*i)+'s');
    b.innerHTML='<svg viewBox="0 0 80 80"><g class="aim" stroke-width=".7"><circle cx="40" cy="40" r="24.5" stroke-width=".8" stroke-dasharray="32 6.485"/><circle cx="40" cy="40" r="29" stroke-dasharray=".7 6.89"/><path d="M40 11v6M40 63v6M11 40h6M63 40h6"/></g><g class="sun"><path class="glint" d="M40 17Q41 36 45 35L51 29 46 36Q45 38 58 40Q45 42 46 44L51 51 44 46Q42 45 40 63Q38 45 36 46L29 51 34 44Q35 42 22 40Q35 38 34 36L29 29 36 34Q38 35 40 17"/></g></svg>';
    b.onclick=()=>star(i);el('stars').appendChild(b);stars.push(b)
 }
 el('home').onclick=()=>{home();audio();Score.tick(0)};
 el('reprise').onclick=ending;el('reset').onclick=reset;
 el('sound').onclick=silence;
 el('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{msg('当前窗口不支持全屏')}};
 el('photo').onclick=save;
 let pointers=new Map(),drag=0,lastGap=0;
 function gap(){let [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.addEventListener('pointerdown',e=>{
    if(act===1)return;audio();canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    drag=0;canvas.classList.add('hold');if(pointers.size===2){lastGap=gap();drag=10}
 });
 window.addEventListener('pointermove',e=>{
    tx=e.clientX/W-.5;ty=e.clientY/H-.5;
    if(act===1||!pointers.has(e.pointerId))return;
    let pt=pointers.get(e.pointerId),x=e.clientX-pt.x,y=e.clientY-pt.y;
    pt.x=e.clientX;pt.y=e.clientY;drag+=abs(x)+abs(y);
    if(pointers.size===2){let g=gap();gz=clamp(gz*g/max(lastGap,1),.58,2.25);lastGap=g}
    else{gy-=x*.009;gp=clamp(gp+y*.006,-.52,1.26)}
 });
 function drop(e){
    if(e.type==='pointerup'&&drag<7&&act!==1){
        let x=e.clientX,y=e.clientY;Score.tick(Math.floor(x/W*5));burst(x,y,21,true)
    }
    pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('hold')
 }
 canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(act!==1)gz=clamp(gz*exp(-e.deltaY*.001),.58,2.25)},{passive:false});
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||el('guide').open)return;
   let k=e.key.toLowerCase();
   if(k==='m')silence();if(k==='f')el('full').click();if(k==='p')save();
   if(act===1)return;
   if(k==='r')home();if(k==='arrowleft')gy+=.38;if(k==='arrowright')gy-=.38;
   if(k==='arrowup')gp=clamp(gp-.1,-.52,1.26);if(k==='arrowdown')gp=clamp(gp+.1,-.52,1.26);
   if(/^[1-5]$/.test(k))star(Number(k)-1)
 })
}
function save(){
 try{
    let c=document.createElement('canvas'),a=c.getContext('2d'),old=renderer.getPixelRatio();
    let r=min(3840/max(W,H),2.5);
    c.width=Math.round(W*r);c.height=Math.round(H*r);
    renderer.setPixelRatio(r);renderer.shadowMap.needsUpdate=true;renderer.render(scene,cam);
    a.drawImage(canvas,0,0,c.width,c.height);a.drawImage(fx,0,0,c.width,c.height);
    renderer.setPixelRatio(old);
    c.toBlob(b=>{
       if(!b){msg('保存失败，请稍后再试');return}
       const href=URL.createObjectURL(b),a=document.createElement('a');a.href=href;a.download='Moonfall-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(href),20000);
       msg('已生成无界面照片')
    },'image/png')
 }catch{setDPR();msg('未能生成照片')}
}
function dot(x,y,r,c){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=c;ctx.fill()
}
function streak(x,y,x1,y1,alpha){
 let g=ctx.createLinearGradient(x,y,x1,y1);
 g.addColorStop(0,'#fffbd7');g.addColorStop(.28,'#ffdf96c2');g.addColorStop(1,'#bfdef500');
 ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.strokeStyle=g;ctx.lineWidth=1.25;ctx.stroke();
 gradient(ctx,x,y,12,[[0,'#ffffdc'],[.14,'#ffc775af'],[1,'#ffd37c00']])
}
function paint(t,dt){
 renderWorld(t,dt);ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
 let isMovie=act===1,z=isMovie?ft:0;
 for(let [u,v,r,p,f] of dust){
    let a=t*(.62+f)+p;
    const x=u*W+cos(a*.13)*6-mx*12,y=v*H*.77+sin(a*.28)*4;
    if(abs(u-.5)<.271/A&&v>.17&&v<.91)continue;
    ctx.globalAlpha=.22+.21*sin(a);dot(x,y,r,'#b8ebff')
 }
 for(let [u,v,s,p] of shots){
    let q=(t+p)%(isMovie?6.88:19.7)/s;if(q>=1)continue;
    let x=(u-q*.39)*W,y=(v+q*.335)*H;
    streak(x,y,x+W*.14,y-H*.121,sm(0,.12,q)*(1-sm(.54,1,q))*.93)
 }
 for(let [u,v,r,p,f] of fireflies){
    let a=t*(.59+f*.64)+p, x=u*W+cos(a*.346)*45+mx*r*26, y=H*(.978-((v+t*(.014+f*.016))%1)*.716)+sin(a*.52)*26;
    ctx.globalAlpha=(.45+.37*sin(a*1.3))*sm(.26,.56,y/H)*(1-sm(.82,1,y/H));
    if(r>1.26)gradient(ctx,x,y,6*r,[[0,'#ffca7c85'],[1,'#ffba4400']]);dot(x,y,r,f<.8?'#ffda89':'#75faff')
 }
 if(!act){
    for(let i=0;i<5;i++){
        let [x,y]=starXY[i],a=t*.624+i*1.7;
        x+=cos(a)*3-mx*12;y+=sin(a)*5-my*9;
        stars[i].style.left=x+'px';stars[i].style.top=y+'px';
        ctx.globalAlpha=.73+.17*sin(a*2.3);
        if(!got.has(i))gradient(ctx,x,y,47,[[0,'#ffffcaba'],[.22,'#ffc87660'],[.56,'#ffb94c19'],[1,'#ffc24d00']]);
        else{gradient(ctx,x,y,20,[[0,'#77f7ffec'],[1,'#5ee4ff00']]);dot(x,y,2.7,'#f4feff')}
    }
    ctx.lineWidth=.75;ctx.setLineDash([1.1,5.4]);ctx.lineCap='round';
    for(let [a,b] of paths){
       if(a===2)continue;
       ctx.globalAlpha=got.has(a)&&got.has(b)?.68:.29;
       ctx.beginPath();ctx.moveTo(...starXY[a]);ctx.lineTo(...starXY[b]);ctx.strokeStyle='#fae6b3';ctx.stroke()
    }
    ctx.setLineDash([])
 }
 for(let [x,y,start,i] of traces){
    let q=(t-start)*1.14;
    for(let n=0;n<28;n++){
       let b=q-.009*n;if(b<0||b>=1)continue;
       let u=mix(x,W/2,b),v=mix(y,H*.353,b)-sin(pi*b)*H*.136;
       ctx.globalAlpha=(1-n/29)*.91;dot(u,v,3.2-n*.067,'#fee4a2')
    }
 }
 traces=traces.filter(a=>t-a[2]<1.18);
 for(let [x,y,vx,vy,life,start,r,c] of sparks){
    let q=(t-start)/life;if(q>=1)continue;
    ctx.globalAlpha=(1-q)**1.56;dot(x+vx*(1-exp(-q*2.24)),y+vy*q+38*q*q,r*(1-.48*q),c?'#86eeff':'#ffda82')
 }
 sparks=sparks.filter(a=>t-a[5]<a[4]);
 if(isMovie){
    let q=sm(.2,3.8,z)*(1-sm(22,27,z));
    if(q>0){
      ctx.globalAlpha=.23*q;gradient(ctx,W*.5,H*.385,max(W,H)*.59,[[0,'#2ee1ff95'],[.5,'#009dff4a'],[1,'#0088ef00']]);
      for(let i=0;i<130;i++){
        let u=(sin(82.34*i)*384.27+386+z*(.013+i%7*.002))%1;
        let x=u*W,y=(.18+(sin(i*69.8)*.208)+sin(z*.6+u*7+i)*.048+u*.18)*H;
        ctx.globalAlpha=q*(.48+.46*sin(i*128+z*(1+i%3*.53)));dot(x,y,.57+i%5*.36,i%3?'#65dfff':'#ffe298')
      }
    }
    const captions=[[.3,5.7,'海从天上醒来。'],[9.6,15.5,'原来星星，也会洄游。'],[19.3,26.8,'今晚，月亮把你送回的光都收到了。']];
    let line='',a=0;
    for(let [s,e,l] of captions)if(z>=s&&z<e){line=l;a=sm(s,s+1.23,z)*(1-sm(e-1.27,e,z))}
    const cap=el('film');if(cap.textContent!==line)cap.textContent=line;cap.style.opacity=a
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
}
function loop(now){
 let dt=last?min((now-last)*.001,.12):0;last=now;tm+=dt;
 if(act===1){
    ft=(now-finalTime)/1000;
    if(ft>28.34){
       act=2;body.classList.remove('movie');el('home').disabled=false;el('film').style.opacity=0;el('after').hidden=false;
       requestAnimationFrame(()=>body.classList.add('ended'))
    }
 }
 paint(tm,dt);gestures.draw(tm,dt);requestAnimationFrame(loop)
}
init().catch(e=>{
  console.error(e);
  const box=el('wait'),message=box.querySelector('div');
  box.classList.add('failed');
  message.textContent='星空未能加载。请检查网络，或使用支持 WebGL 2 的新版浏览器。';
  const link=document.createElement('a');
  link.href='assets/before-moonfall.mp4';link.textContent='观看 44 秒短片 →';box.append(link);
});
