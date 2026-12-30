'use strict';
// The browser only receives encrypted data before unlock. No key or plaintext is persisted.
function configureUnlock(onUnlock){
 const form=document.querySelector('#unlock-form'),input=document.querySelector('#passphrase'),button=document.querySelector('#unlock-button'),error=document.querySelector('#unlock-error');
 form.addEventListener('submit',async(event)=>{
  event.preventDefault();error.hidden=true;button.disabled=true;button.textContent='Unlocking…';
  try{
   if(!window.isSecureContext||!crypto.subtle)throw Error('HTTPS required');
   const response=await fetch('itinerary.enc.json',{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw Error('Could not retrieve encrypted itinerary');
   const payload=await response.json();
   const unlocked=await TripCrypto.decrypt(payload,input.value.trim());
   input.value='';await onUnlock(unlocked);document.querySelector('#lock-screen').hidden=true;const main=document.querySelector('#unlocked');main.hidden=false;window.scrollTo(0,0);
  }catch(e){input.value='';error.textContent=e.message==='HTTPS required'?'An HTTPS connection is required.':'Could not unlock. Check the passphrase and try again.';error.hidden=false;input.focus();}
  finally{button.disabled=false;button.textContent='Unlock itinerary →';}
 });
 document.querySelector('#lock-button')?.addEventListener('click',()=>location.reload());
 // Reload on a back-forward cache restore so unlocked data is never restored from history.
 addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
}
