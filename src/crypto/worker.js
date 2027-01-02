self.onmessage=async A=>{
  let B=new Uint8Array(A.data),I;
  try{
    I=await j({
      password:B,
      salt:new Uint8Array([23,83,19,190,37,105,236,53,112,188,202,6,89,47,230,80,53,117,214,203,64,136,119,51,251,38,194,31,149,164,227,100]),
      parallelism:1,iterations:15,memorySize:131072,hashLength:32,outputType:"binary"
    }),
    self.postMessage(I.buffer,[I.buffer])
  }catch{
    self.postMessage({error:!0})
  }finally{
    B.fill(0),I&&I.byteLength&&I.fill(0),self.close()
  }
};
