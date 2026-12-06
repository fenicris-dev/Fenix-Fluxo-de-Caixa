const call=(o,a)=>window.__fs(JSON.stringify([o,a])).then(r=>JSON.parse(r));
const K='stub:user'; let cbs=[];
const cur=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(e){return null}};
const emit=()=>cbs.forEach(c=>c(cur()));
const auth={get currentUser(){return cur()}};
export const getAuth=()=>auth;
export const onAuthStateChanged=(a,cb)=>{cbs.push(cb);setTimeout(()=>cb(cur()),30);return()=>{}};
const ent=async(op,e,s)=>{const r=await call(op,[e,s]);if(r.err){const x=new Error(r.err);x.code=r.err;throw x}localStorage.setItem(K,JSON.stringify(r.user));setTimeout(emit,10);return{user:r.user}};
export const signInWithEmailAndPassword=(a,e,s)=>ent('login',e,s);
export const createUserWithEmailAndPassword=(a,e,s)=>ent('signup',e,s);
export const signOut=async()=>{localStorage.removeItem(K);setTimeout(emit,10)};
export class GoogleAuthProvider{setCustomParameters(){}}
export const signInWithPopup=async()=>{const r=await call('login',['google@x.com','g']);const u=r.user||(await call('signup',['google@x.com','g'])).user;localStorage.setItem(K,JSON.stringify(u));setTimeout(emit,10);return{user:u}};
export const signInWithRedirect=async()=>{};export const getRedirectResult=async()=>null;
export const sendPasswordResetEmail=async()=>{window.__reset=true};
export const EmailAuthProvider={credential:(e,s)=>({e,s})};
export const reauthenticateWithCredential=async(u,c)=>{const r=await call('login',[c.e,c.s]);if(r.err){const x=new Error(r.err);x.code=r.err;throw x}};
export const deleteUser=async u=>{await call('deluser',[u.email]);localStorage.removeItem(K);setTimeout(emit,10)};
export const signInAnonymously=async()=>({user:{uid:'anon'}});
