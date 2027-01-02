let activeDerivation=null,mapJob=null,mapEpoch=0;
function cancelDerivation(){if(activeDerivation)activeDerivation();activeDerivation=null;mapJob=null;mapEpoch++;}
function deriveMapKey(password){
 const bytes=new TextEncoder().encode(password.normalize('NFKD'));
 return new Promise((resolve,reject)=>{
  let worker,url,done=false;
  const finish=(key,error)=>{if(done)return;done=true;if(worker)worker.terminate();if(url)URL.revokeObjectURL(url);if(bytes.byteLength)bytes.fill(0);if(activeDerivation===cancel)activeDerivation=null;if(error)reject(error);else resolve(key);};
  const cancel=()=>finish(null);activeDerivation=cancel;
  try{url=URL.createObjectURL(new Blob([ARGON_WORKER_SOURCE],{type:'text/javascript'}));worker=new Worker(url);
   worker.onmessage=event=>{if(event.data instanceof ArrayBuffer)finish(new Uint8Array(event.data));else finish(null,new Error('Argon2id failed'));};
   worker.onerror=()=>finish(null,new Error('Argon2id unavailable'));
   worker.postMessage(bytes.buffer,[bytes.buffer]);
  }catch(error){finish(null,error);}
 });
}
