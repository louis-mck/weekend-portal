'use strict';
// Encrypted payload format v1: AES-256-GCM with a 96-bit nonce; PBKDF2-HMAC-SHA-256
// derives a non-extractable key from a high-entropy passphrase and a random 128-bit salt.
// Each export uses a fresh nonce and retains the salt so the same key can re-encrypt.
const TripCrypto=(()=>{
 const ITERATIONS=600000, enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true}), aad=enc.encode('trip-portal:p1');
 function b64(bytes){let result='';for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(result);}
 function bytes(str){if(typeof str!=='string')throw Error('Invalid encrypted file');return Uint8Array.from(atob(str),c=>c.charCodeAt(0));}
 function verify(p){if(!p||p.version!==1||p.algorithm!=='AES-256-GCM'||p.kdf!=='PBKDF2-SHA256'||p.iterations!==ITERATIONS)throw Error('Unsupported encrypted file');const salt=bytes(p.salt),iv=bytes(p.iv),ciphertext=bytes(p.ciphertext);if(salt.length!==16||iv.length!==12||ciphertext.length<17)throw Error('Invalid encrypted file');return {salt,iv,ciphertext};}
 async function derive(password,salt){if(!crypto.subtle)throw Error('HTTPS required');const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
 async function decrypt(p,password){const {salt,iv,ciphertext}=verify(p);const key=await derive(password,salt);const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,ciphertext);return {data:JSON.parse(dec.decode(plain)),key,salt};}
 async function encrypt(data,key,salt){const iv=crypto.getRandomValues(new Uint8Array(12));const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,enc.encode(JSON.stringify(data)));return {version:1,algorithm:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(ciphertext))};}
 return {decrypt,encrypt,derive,iterations:ITERATIONS};
})();
