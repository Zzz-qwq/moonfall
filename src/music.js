/* 月落之前 · Before Moonset
   Five notes for a sleeping whale. 12/8, dotted quarter = 70.
   All the sound, including the room response, is built in this file. */
window.Score = (() => {
  "use strict";
  const eighth = 60 / 210, bar = eighth * 12;
  const motif = [66, 69, 71, 76, 74];
  const freq = n => 440 * Math.pow(2, (n - 69) / 12);
  let ctx, master, room, delay, dust, felt, strike, string, glass, air;
  let muted = false, sleepID, timer, next, measure = 0, lastTap = -1;
  let rising = false, movement, hand, colors = 1, seed = 716;
  function rnd() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function gain(value, dest) {
    const g = ctx.createGain();
    g.gain.value = value;
    if (dest) g.connect(dest);
    return g;
  }
  function filter(type, f, q, dest) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    b.connect(dest);
    return b;
  }
  function bus() {
    const g = gain(1, master);
    g.connect(room); g.connect(delay);
    return g;
  }
  function pan(x, dest) {
    if (!ctx.createStereoPanner) return dest;
    const p = ctx.createStereoPanner();
    p.pan.value = x; p.connect(dest);
    return p;
  }
  function timbre(a) {
    return ctx.createPeriodicWave(new Float32Array(a.length + 1), Float32Array.from([0, ...a]));
  }
  function open() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC({latencyHint:'interactive'});
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -15; comp.knee.value = 9; comp.ratio.value = 3;
    comp.attack.value = .006; comp.release.value = .22;
    comp.connect(ctx.destination);
    master = gain(muted ? 0 : .72, filter('highpass', 38, .65, comp));
    felt = timbre([1,.38,.152,.047,.03,.008,.004]);
    strike = timbre([.1,.35,.47,.31,.16,.12,.068,.024,.01,.013]);
    string = timbre([1,.48,.33,.245,.122,.14,.09,.06,.04,.047,.037,.032,.023,.015,.009]);
    glass = timbre([1,.076,.033,.083,.013,.008]);
    air = timbre([1,.27,.034,.052,.025,.03]);
    dust = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .1), ctx.sampleRate);
    const d = dust.getChannelData(0);
    for (let i=0; i<d.length; i++) d[i] = 2*rnd()-1;
    // A timber dome. Discrete early reflections open into a diffuse stereo tail.
    const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 3.3), ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const a = ir.getChannelData(c);
      let lp = 0;
      for (let k = 0; k < a.length; k++) {
        const t = k/ctx.sampleRate;
        lp += (.52 - .11*t) * (2*rnd() - 1 - lp);
        a[k] = lp * Math.max(0,Math.min(1,(t-.019)*23)) * Math.exp(-2.35*t);
      }
      [.018,.028,.041,.056,.072].forEach((t,i) => {
        a[Math.round((t + rnd()*.006)*ctx.sampleRate)] += (i%2 ? -1 : 1) * 5/(1+i);
      });
    }
    room = ctx.createConvolver();
    room.buffer = ir;
    room.connect(filter('highpass', 160, .55, filter('lowpass', 5700, .5, gain(.43, master))));
    // Two quiet, unequal returns, with a little of each sent back to the room.
    delay = gain(1);
    for (let i = 0; i < 2; i++) {
      const echo = ctx.createDelay(2), level = gain(i ? .085 : .125, pan(i ? -.75 : .75, master));
      echo.delayTime.value = eighth * (i ? 3 : 1.5);
      delay.connect(echo); echo.connect(filter('bandpass', 1100, .46, level));
      level.connect(room);
    }
    movement = bus(); hand = bus();
    next = ctx.currentTime + .05;
    loop();
    timer = setInterval(loop, 75);
    return true;
  }
  function voice(wave, hz, t, len, dest, cents = 0) {
    const o = ctx.createOscillator();
    o.setPeriodicWave(wave);
    o.frequency.value = hz; o.detune.value = cents;
    o.connect(dest); o.start(t); o.stop(t + len + .04);
    return o;
  }
  function envelope(t, v, attack, life, dest, round=false) {
    const g = gain(0, dest), a = g.gain;
    a.setValueAtTime(0, t);
    a.linearRampToValueAtTime(v, t + attack);
    if (round) {
      a.linearRampToValueAtTime(v * .71, t + life * .62);
      a.linearRampToValueAtTime(0, t + life);
    } else {
      a.exponentialRampToValueAtTime(v * .31, t + attack + (life-attack)*.26);
      a.exponentialRampToValueAtTime(v * .001, t + life);
    }
    return g;
  }
  function hammer(t, amount, cutoff, dest) {
    const b = ctx.createBufferSource(); b.buffer = dust;
    b.connect(filter('bandpass', cutoff, .68, envelope(t,amount,.0015,.057,dest)));
    b.start(t,rnd()*.025);
  }
  function key(n, t, v, dest = movement, bell = false, x = 0) {
    const hz = freq(n), life = Math.min(6.4,4.45 + (64-n)*.047);
    const out = pan(Math.max(-.9,Math.min(.9, x + (n-65)*.012)),dest);
    const body = envelope(t,v,.007,life,out);
    voice(bell ? glass : felt, hz, t, life, body, -.9);
    voice(glass, hz, t + .003, life, gain(.38,body), 2.9 + rnd()*1.7);
    if (bell) {
      voice(glass,hz*3.012,t,.82,envelope(t,v*.21,.003,.82,out));
      voice(glass,hz*5.37,t,.29,envelope(t,v*.083,.002,.29,out));
    } else {
      voice(strike,hz*1.003,t,.34,envelope(t,v*.43,.003,.34,out));
    }
    hammer(t,v*.17, bell ? 4100 : 1550,out);
  }
  function bow(n,t,v,life,x,bright=0) {
    const hz = freq(n), dest = pan(x, movement);
    const g = envelope(t,v,life*.34,life,dest,true);
    const f = filter('lowpass', Math.min(2600,hz*3.2),.45,g);
    f.frequency.setValueAtTime(hz*1.56,t);
    f.frequency.exponentialRampToValueAtTime(hz*(4+bright*3),t + life*.44);
    f.frequency.exponentialRampToValueAtTime(hz*1.22,t + life);
    for (let sign of [-1,1]) {
      const o = voice(string,hz,t,life,f,sign*4);
      o.detune.setValueAtTime(sign * (3+rnd()*4)-3,t);
      o.detune.linearRampToValueAtTime(sign*2,t+life*.35);
      o.detune.linearRampToValueAtTime(sign*6,t+life);
    }
  }
  function call(n,t,v,x) {
    // A surfacing call, sliding into the key, answered an octave above.
    const out = filter('lowpass',1100,.6,pan(x,movement));
    const hz = freq(n);
    const o = voice(air,hz,t,5.8,envelope(t,v,1.65,5.8,out,true));
    o.frequency.setValueAtTime(hz*.736,t);
    o.frequency.exponentialRampToValueAtTime(hz*.984,t+1.35);
    o.frequency.exponentialRampToValueAtTime(hz*1.008,t+2.24);
    o.frequency.exponentialRampToValueAtTime(hz,t+3.56);
    o.frequency.exponentialRampToValueAtTime(hz*.66,t+5.8);
    voice(glass,hz*2.002,t+1.85,3.2,envelope(t+1.85,v*.31,.95,3.2,out,true));
  }
  // Voicings, low to high. The five melody tones return in a wider register
  // in the last movement, with the fifth delayed across the last bar line.
  const D=[38,45,54,57,64,66], Bm=[35,42,50,57,59,66],
        G=[31,38,47,54,57,62], A=[33,40,52,57,61,64],
        Em=[40,47,55,59,62,66], Fis=[42,45,50,57,62,64],
        G2=[43,50,54,59,62,69], Sus=[33,40,50,57,59,64];
  const night = [D,Bm,G,Sus,Em,Fis,G2,A];
  const wake = [G,Sus,Bm,Fis,G2,Em,Sus,D];
  const quiet = [
    [[0,66],[3,69],[5,71],[9,76]], [[0,74],[8,69]],
    [[1,66],[4,62],[7,64]], [[3,59],[7,57]],
    [[0,71],[2,74],[4,78],[9,76]], [[0,69],[5,66]],
    [[0,64],[4,66],[6,71],[10,69]], [[4,64],[8,61]]
  ];
  const tide = [
    [[0,66],[3,69],[5,71],[9,76]], [[0,74],[6,69],[8,71],[10,76]],
    [[0,78],[3,81],[5,83],[9,88]], [[0,86],[5,81],[7,78],[10,76]],
    [[0,78],[3,74],[5,71],[8,69],[10,71]], [[0,76],[4,78],[6,81],[9,83]],
    [[0,81],[3,78],[5,76],[9,73],[11,76]], [[0,74],[6,69],[9,62]]
  ];
  function phrase(m,t) {
    const j=m%8, turn=Math.floor(m/8)%3;
    const h=(rising?wake:night)[j];
    const lift=rising ? [.78,.93,1,1,.83,.95,.81,.36][j] : 0;
    const parts=[0,2,4];
    if (rising || colors>=3) parts.push(3);
    parts.forEach((k,i)=>bow(h[k],t+.14*i, (.026+.014*lift)*(i?.74:1),bar*1.48,[0,-.52,.45,.11][i],lift));
    if (rising) {
      bow(h[5]+12,t+.22,.016*lift,bar*1.38,-.28,lift);
      if (j===0 || j===4) call(j===0?50:57,t,.042,j===0?-.46:.48);
      if (j===6) bow(61,t+bar*.51,.024,bar*.67,.23,1);
    }
    const steps = rising && j<7 ? [[0,0],[1,1],[2,2],[4,3],[6,1],[7,2],[8,4],[10,3],[11,5]]
      : turn===1 ? [[0,0],[3,1],[5,2],[8,4]] : [[0,0],[2,1],[4,2],[7,3],[10,4]];
    steps.forEach(([p,k],i)=>{
      const v=(i? .028 : .067) * (.88+.26*rnd()) * (1+lift*.27);
      key(h[k],t+eighth*p+rnd()*.032,v,movement,false,-.16);
    });
    const line=(rising?tide:quiet)[j];
    line.forEach(([p,n],i)=>{
      if (!rising && turn===1 && i%2===1) return;
      const at=t+eighth*p+(i===0?.035:.015)+.028*rnd();
      const v=(i===0 ? .073 : .055) * (.92+.16*rnd())*(1+lift*.28);
      key(n,at,v,movement,rising && n>80);
      if (rising && (i===0 || n>=81)) key(n-12,at+.022,.043);
      if (!rising && (turn===2 || colors>1) && i===0 && j%2===0) key(n+12,at+.084,.019,movement,true,.51);
    });
    if (rising && j===7) {
      [50,57,66,69,76,86].forEach((n,i)=>key(n,t+i*.092,.032,movement,true,-.52+i*.17));
    }
  }
  function loop() {
    if (!ctx || ctx.state==='closed' || muted) return;
    const now=ctx.currentTime;
    if (next<now-.1) next=now+.045;
    if (next<now+.19) {
      if (rising && measure===8) { rising=false; measure=8; }
      phrase(measure++,next);
      next+=bar;
    }
  }
  function start() {
    try {
      if (!ctx && !open()) return Promise.resolve(false);
      if (!muted && ctx.state!=='running') return ctx.resume().then(()=>true,()=>false);
      return Promise.resolve(true);
    } catch (_) { return Promise.resolve(false); }
  }
  function mute(value) {
    muted=!!value;
    clearTimeout(sleepID);
    if (!muted) start();
    if (!ctx) return;
    master.gain.setTargetAtTime(muted?0:.72,ctx.currentTime,.04);
    if (muted) sleepID=setTimeout(()=>{
      if (muted && ctx.state==='running') ctx.suspend().catch(()=>{});
    },260);
    else loop();
  }
  function note(i) {
    const k=Math.abs(i|0)%5;
    colors=Math.max(colors,k+1);
    if (muted) return;
    start(); if (!ctx) return;
    const t=ctx.currentTime+.008, n=motif[k], x=(k-2)*.24;
    key(n,t,.105,hand,false,x);
    key(n+12,t+.044,.089,hand,true,x);
    key(n+19,t+.195,.027,hand,true,-x);
    key(n+24,t+.352,.016,hand,true,-x);
  }
  function tick(i) {
    if (muted || !ctx || ctx.currentTime-lastTap<.095) return;
    lastTap=ctx.currentTime;
    const t=lastTap+.005, k=Math.abs(i|0)%5, x=pan((rnd()-.5)*.75,hand);
    hammer(t,.048,2000,x);
    voice(glass,freq(motif[k]+12),t,.29,envelope(t,.021,.002,.29,x));
    voice(felt,freq(motif[k]-12),t,.14,envelope(t,.029,.003,.14,x));
  }
  function finale() {
    if (muted) return;
    start(); if (!ctx) return;
    const old=movement, t=ctx.currentTime+.04;
    old.gain.setTargetAtTime(0,t,.33);
    setTimeout(()=>old.disconnect(),8000);
    movement=bus(); rising=true; measure=0;
    [42,50,57,62,66,69,71,76,81,86,90].forEach((n,i)=>{
      key(n,t+.056*i+.004*i*i,.038+i*.0015,movement,true,-.75+i*.128);
    });
    next=t+.87;
  }
  return Object.freeze({start,mute,note,tick,finale});
})();
