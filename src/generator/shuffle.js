function shuffle(key){
 const data=new Uint8Array(36);data.set(key);
 let counter=0,block=null,index=8;
 function next(){
  if(index===8){if(block)new Uint8Array(block.buffer,block.byteOffset,block.byteLength).fill(0);new DataView(data.buffer).setUint32(32,counter++);const bytes=sha256(data);block=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);index=0;}
  return block.getUint32(index++*4);
 }
 try{const a=WORDS.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const n=i+1,limit=Math.floor(4294967296/n)*n;let v;do{v=next();}while(v>=limit);const j=v%n;[a[i],a[j]]=[a[j],a[i]];}return a;}
 finally{key.fill(0);data.fill(0);if(block)new Uint8Array(block.buffer,block.byteOffset,block.byteLength).fill(0);}
}
