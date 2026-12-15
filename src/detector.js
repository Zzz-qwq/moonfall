// The same local detector runs in a worker, with a main-thread fallback.
async function offlineDetector(parts){
 const tmp=[];
 async function unpack(i){
    const stream=new Blob([parts[i]]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer())
 }
 async function url(i,type){
    const id=URL.createObjectURL(new Blob([await unpack(i)],{type}));tmp.push(id);return id
 }
 try{
   const pkg=await import(await url(0,"text/javascript"));
   const assets={wasmLoaderPath:await url(1,"text/javascript"),wasmBinaryPath:await url(2,"application/wasm")};
   const modelAssetBuffer=await unpack(3);
   const live=await pkg.HandLandmarker.createFromOptions(assets,{
      baseOptions:{modelAssetBuffer,delegate:"CPU"},runningMode:"VIDEO",numHands:2,
      minHandDetectionConfidence:.5,minHandPresenceConfidence:.49,minTrackingConfidence:.48
   });
   return live
 }finally{for(let p of tmp)URL.revokeObjectURL(p)}
}
async function startDetector(){
 const source=await Promise.all(['vision','loader','runtime','hand'].map(async key=>{
   const res=await fetch('vendor/'+key+'.bin');
   if(!res.ok)throw Error('Model data unavailable');
   return res.arrayBuffer()
 }));
 if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap==='function'){
    const workerSource=offlineDetector.toString()+`
    let tracker;
    self.onmessage=async({data})=>{
       try{
          if(data.start){tracker=await offlineDetector(data.start);postMessage({ready:true})}
          else{
             try{const output=tracker.detectForVideo(data.img,data.time);postMessage({hands:output.landmarks})}
             finally{data.img.close()}
          }
       }catch(err){postMessage({error:err.message||String(err)})}
    }`;
    let u=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'})),w;
    try{
       w=new Worker(u);let pending,closed=false;
       w.onmessage=({data})=>{if(pending) data.error?pending.reject(Error(data.error)):pending.resolve(data)};
       w.onerror=e=>{if(pending)pending.reject(Error(e.message||'hand worker'))};
       const ask=(q,files=[],timeout=5000)=>new Promise((resolve,reject)=>{
           const id=setTimeout(()=>{pending=null;reject(Error('timeout'))},timeout);
           pending={resolve:v=>{clearTimeout(id);pending=null;resolve(v)},reject:e=>{clearTimeout(id);pending=null;reject(e)}};
           w.postMessage(q,files)
       });
       await ask({start:source},[],28000);
       return {mode:'worker',async run(video){
           let img=await createImageBitmap(video);
           if(closed){img.close();return []}
           const {hands}=await ask({img,time:performance.now()},[img]);
           return hands
       },close(){closed=true;w.terminate();if(pending)pending.reject(Error('closed'))}}
    }catch(err){w?.terminate();console.info('Hand tracker fallback',err.message)}
    finally{URL.revokeObjectURL(u)}
 }
 const tracker=await offlineDetector(source);
 return {mode:'local',async run(video){return tracker.detectForVideo(video,performance.now()).landmarks},close(){tracker.close()}}
}
