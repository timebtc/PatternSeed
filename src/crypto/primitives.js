const WORDS=PatternSeedCrypto.wordlist;
const WORD_INDEX=new Map(WORDS.map((word,index)=>[word,index]));
// SHA-256 from @noble/hashes 2.0.1, bundled locally.
const sha256=PatternSeedCrypto.sha256;
