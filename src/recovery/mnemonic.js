// Zero padding is part of the PatternSeed generation format.
function complete(indices,count){
 if(![12,18,24].includes(count)||indices.length!==count-1||indices.some(i=>!Number.isInteger(i)||i<0||i>2047))throw Error('Invalid pattern');
 const ent=count*32/3;
 const prefix=indices.map(i=>i.toString(2).padStart(11,'0')).join('').padEnd(ent,'0');
 const entropy=Uint8Array.from(prefix.match(/.{8}/g),b=>parseInt(b,2));
 try{return PatternSeedCrypto.entropyToMnemonic(entropy,WORDS).split(' ').map(word=>WORD_INDEX.get(word));}finally{entropy.fill(0);}
}
function validate(indices){
 if(![12,18,24].includes(indices.length)||indices.some(i=>!Number.isInteger(i)||i<0||i>2047))return false;
 return PatternSeedCrypto.validateMnemonic(indices.map(i=>WORDS[i]).join(' '),WORDS);
}

