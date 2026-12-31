'use strict';
const $ = s => document.querySelector(s);
const h = (tag, cls, text) => {const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const statusClass = s => s.toLowerCase().replace(/[^a-z]+/g,'-');
const statusBadge = s => h('span','status '+statusClass(s),s);
// One map action: Android uses its native map handler; iOS uses its system map link.
const android = /Android/i.test(navigator.userAgent);
const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
const maps = q => android ? 'geo:0,0?q='+encodeURIComponent(q) : appleMobile ? 'https://maps.apple.com/?q='+encodeURIComponent(q) : 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
const directions = (a,b) => android ? 'geo:0,0?q='+encodeURIComponent(b) : appleMobile ? 'https://maps.apple.com/?saddr='+encodeURIComponent(a)+'&daddr='+encodeURIComponent(b)+'&dirflg=w' : 'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(a)+'&destination='+encodeURIComponent(b)+'&travelmode=walking';
function link(label,url,cls='text-link'){const a=h('a',cls,label);a.href=url;if(!url.startsWith('geo:'))a.target='_blank';a.rel='noopener noreferrer';return a;}
function safeLink(url){try{const parsed=new URL(url);return ['https:','http:'].includes(parsed.protocol)?parsed.href:null;}catch{return null;}}
let data, active=0;
const locations=()=>Object.fromEntries(data.locations.map(l=>[l.name,l]));
function selectDay(i,scroll=false){hideArchive();active=i;document.querySelectorAll('#day-tabs button').forEach((b,j)=>{b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1;});const panel=$('#day-panel');panel.setAttribute('aria-labelledby','tab-'+i);panel.replaceChildren();
 const d=data.days[i], header=h('header','day-head');header.append(h('span','day-stamp',d.name+' '+d.date),h('h3','',d.title),h('p','',d.description));panel.append(header);const list=h('ol','timeline');
 d.events.forEach(e=>{const li=h('li','event'),time=h('div','event-time',e.time);time.append(h('span','event-category',e.category));const body=h('div','event-main'),heading=h('div','event-heading');const title=h('h4','',e.title);heading.append(title,statusBadge(e.status));if(e.archive)attachArchive(title,e.archive);body.append(heading);if(e.note)body.append(h('p','',e.note));let links=h('div','event-links');if(e.place&&locations()[e.place]){const p=locations()[e.place];links.append(link('Open map ↗',maps(p.address+' '+e.place)));}if(links.children.length)body.append(links);li.append(time,body);list.append(li);});panel.append(list);
 if(scroll)$('#itinerary').scrollIntoView({behavior:'smooth',block:'start'});
}
function setupDays(){const tabs=$('#day-tabs');data.days.forEach((d,i)=>{const b=h('button','');b.type='button';b.id='tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls','day-panel');b.append(h('span','day-name',d.name),h('span','day-date',d.shortDate));b.addEventListener('click',()=>selectDay(i));b.addEventListener('keydown',event=>{let next=i;if(event.key==='ArrowRight')next=(i+1)%data.days.length;else if(event.key==='ArrowLeft')next=(i-1+data.days.length)%data.days.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=data.days.length-1;else return;event.preventDefault();selectDay(next);$('#tab-'+next).focus();});tabs.append(b);});selectDay(0);$('#cruise-jump').addEventListener('click',e=>{e.preventDefault();selectDay(data.highlight?.dayIndex||0,true);});}
function countdown(){const start=new Date(data.start).getTime(),end=new Date(data.end).getTime();const draw=()=>{const now=Date.now(),diff=Math.max(0,start-now);$('#days-left').textContent=Math.floor(diff/86400000);$('#hours-left').textContent=String(Math.floor(diff/3600000)%24).padStart(2,'0');$('#mins-left').textContent=String(Math.floor(diff/60000)%60).padStart(2,'0');$('#count-label').textContent=now<start?'THE COUNTDOWN':now<end?'THE WEEKEND IS HERE':'THAT’S A WRAP';};draw();setInterval(draw,10000);}
function bookingBoard(){let rows=[{title:data.hotel.name,status:data.hotel.status,detail:data.dates,day:null},{title:'Return flights',status:'Booked',detail:data.days[0].name+' → '+data.days.at(-1).name,day:null}];data.days.forEach((d,i)=>d.events.forEach(e=>{if(!['Flexible'].includes(e.status)&&e.category!=='Travel'&&e.category!=='Hotel')rows.push({title:e.title,status:e.status,detail:d.name+' · '+e.time,day:i});}));const groups=[['Booked','Booked'],['Awaiting reply','Enquired'],['Still to arrange','open']];$('#booking-summary').textContent=rows.filter(r=>r.status==='Booked').length+' confirmed · '+rows.filter(r=>r.status==='Enquired').length+' awaiting reply';groups.forEach(([label,type])=>{const selected=rows.filter(r=>type==='open'?!['Booked','Enquired'].includes(r.status):r.status===type);const card=h('article','panel booking-group'),head=h('h3','',label);head.append(h('span','',String(selected.length)));card.append(head);selected.forEach(r=>{const entry=h('div','booking-item');const name=r.day===null?h('div'):h('button');if(r.day!==null){name.type='button';name.addEventListener('click',()=>selectDay(r.day,true));}name.append(h('strong','',r.title),h('span','small',r.detail));entry.append(name,statusBadge(r.status));card.append(entry);});if(!selected.length)card.append(h('p','empty-group','Nothing here yet.'));$('#booking-board').append(card);});}
function setupMap(){const picker=$('#location-picker');data.locations.forEach(p=>{const option=h('option','',p.name+' · '+p.type);option.value=p.name;picker.append(option);});const update=()=>{const p=locations()[picker.value];if(!p)return;const q=p.name+', '+p.address;$('#place-name').textContent=p.name;$('#place-address').textContent=p.address;$('#map-open').href=maps(q);if(android){$('#map-open').removeAttribute('target');$('#map-walk').removeAttribute('target');}$('#map-walk').href=directions(data.hotel.name+', '+data.hotel.address,q);$('#map-walk').hidden=android||p.name===data.hotel.name;if(!$('#map-frame').hidden)$('#map-frame').src='https://maps.google.com/maps?q='+encodeURIComponent(q)+'&t=&z=15&ie=UTF8&iwloc=&output=embed';};picker.addEventListener('change',update);$('#load-map').addEventListener('click',()=>{$('#map-frame').hidden=false;$('#load-map').hidden=true;update();});update();}
function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,3200);}
$('#share').addEventListener('click',async()=>{try{if(navigator.share){await navigator.share({title:document.title,url:location.href.split('#')[0]});}else if(navigator.clipboard){await navigator.clipboard.writeText(location.href.split('#')[0]);toast('Trip link copied');}else{prompt('Copy this trip link:',location.href.split('#')[0]);}}catch(e){if(e.name!=='AbortError')toast('Could not share. Copy the address from your browser.');}});

function safeImage(url){return typeof url==='string'&&/^data:image\/(?:png|jpeg|webp|avif);base64,[A-Za-z0-9+/=]+$/.test(url);}
// Private photo reveals. Images and captions come exclusively from the decrypted payload.
let archiveAnchor=null, archiveId=null, archivePinned=false, archiveTimer=0, lastInteraction=0;
const hoverCapable=()=>matchMedia('(hover: hover) and (pointer: fine)').matches;
function hideArchive(){
 const pop=$('#archive-pop');if(!pop)return;
 clearTimeout(archiveTimer);pop.hidden=true;pop.classList.remove('archive-peek');$('#archive-photo').removeAttribute('src');
 archiveAnchor?.setAttribute('aria-expanded','false');archiveAnchor=null;archiveId=null;archivePinned=false;
}
function showArchive(id,anchor=null,pinned=false,peek=false){
 const a=data?.archives?.[id];if(!a||!safeImage(a.image))return;
 hideArchive();const pop=$('#archive-pop');archiveAnchor=anchor;archiveId=id;archivePinned=pinned;
 anchor?.setAttribute('aria-expanded','true');$('#archive-photo').src=a.image;$('#archive-caption').textContent=a.caption||'';
 pop.classList.toggle('archive-peek',peek);pop.hidden=false;pop.style.left='';pop.style.top='';
 if(anchor&&hoverCapable()&&!peek){const r=anchor.getBoundingClientRect(), w=pop.offsetWidth, ht=pop.offsetHeight;
  const left=Math.max(10,Math.min(innerWidth-w-10,r.right+12));const top=Math.max(10,Math.min(innerHeight-ht-10,r.top-12));
  pop.style.left=left+'px';pop.style.top=top+'px';
 }
 if(peek)archiveTimer=setTimeout(hideArchive,4500);
}
function attachArchive(heading,id){
 if(!data?.archives?.[id]||!safeImage(data.archives[id].image))return;
 const button=h('button','archive-trigger','✦');button.type='button';button.setAttribute('aria-label','Reveal a hidden photo');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','archive-pop');
 heading.append(button);
 let leaving;
 const enter=()=>{clearTimeout(leaving);if(hoverCapable()&&!archivePinned)showArchive(id,button);};
 const leave=()=>{clearTimeout(leaving);if(hoverCapable())leaving=setTimeout(()=>{if(!archivePinned&&archiveId===id&&!$('#archive-pop').matches(':hover'))hideArchive();},150);};
 heading.addEventListener('pointerenter',enter);heading.addEventListener('pointerleave',leave);
 button.addEventListener('click',()=>{if(archiveId===id&&archivePinned)hideArchive();else showArchive(id,button,true);});
}
function setupArchives(){
 const ids=Object.keys(data.archives||{});if(!ids.length)return;
 $('#archive-close').addEventListener('click',()=>{const anchor=archiveAnchor;hideArchive();anchor?.focus();});
 $('#archive-pop').addEventListener('pointerleave',()=>{if(!archivePinned)hideArchive();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const anchor=archiveAnchor;hideArchive();anchor?.focus();}});
 document.addEventListener('pointerdown',e=>{lastInteraction=Date.now();if(!$('#archive-pop').contains(e.target)&&!e.target.closest('.archive-trigger')&&archivePinned)hideArchive();});
 document.addEventListener('scroll',()=>{lastInteraction=Date.now();if(archiveAnchor&&!archivePinned)hideArchive();},{passive:true});
 addEventListener('resize',hideArchive);
 let clicks=0, clickedAt=0;
 $('.topbar .brand').addEventListener('click',e=>{
  const now=Date.now();clicks=now-clickedAt<1800?clicks+1:1;clickedAt=now;
  if(clicks>=3){e.preventDefault();clicks=0;showArchive(ids[Math.floor(Math.random()*ids.length)],null,true);}
 });
 // One brief, optional cameo per unlock, only when the device is idle.
 setTimeout(()=>{if(!archiveId&&!document.hidden&&Date.now()-lastInteraction>12000&&scrollY<innerHeight&&!matchMedia('(prefers-reduced-motion: reduce)').matches)showArchive(ids[Math.floor(Math.random()*ids.length)],null,false,true);},35000);
}
function render({data:unlocked}) {
 data=unlocked;
 if(!Array.isArray(data.days)||!data.hotel||!data.theme||!Array.isArray(data.locations))throw Error('Invalid itinerary');
 const t=data.theme;
 document.title=data.title;
 $('#brand-text').textContent=t.brand;$('#footer-brand').textContent=t.brand;$('#footer-copy').textContent=data.title+' · '+data.dates;
 $('#hero-label').textContent=t.label;$('#hero-sub').textContent=t.subtitle;$('#hero-credit').textContent=t.credit;
 $('#hero-title').replaceChildren(...t.titleLines.map((line,i)=>h(i===1?'em':'span','line',line)));
 if(safeImage(t.heroImage))$('#hero').style.backgroundImage='url("'+t.heroImage+'")';
 $('#trip-dates').textContent=data.dates;$('#count-dates').textContent=data.dates.toUpperCase();$('#trip-group').textContent=data.groupSize+' people';
 $('#trip-hotel').textContent=data.hotel.name;$('#hotel-name').textContent=data.hotel.name;$('#hotel-dates').textContent=data.dates;$('#hotel-status').replaceWith(statusBadge(data.hotel.status));
 $('#hotel-address').textContent=data.hotel.address;$('#hotel-note').textContent=data.hotel.note;$('#hotel-directions').href=maps(data.hotel.name+', '+data.hotel.address);if(android)$('#hotel-directions').removeAttribute('target');if(data.hotel.archive)attachArchive($('#hotel-name'),data.hotel.archive);
 if(safeImage(data.groomPhoto)){$('#groom-photo').src=data.groomPhoto;$('#groom-card').hidden=false;}
 const hi=data.highlight;
 if(hi){const day=data.days[hi.dayIndex];const event=day?.events.find(e=>e.title===hi.eventTitle);if(event){$('#highlight-day').textContent=day.name.toUpperCase()+' HIGHLIGHT';$('#highlight-title').textContent=event.title;$('.highlight-time').textContent=event.time;$('#highlight-status').replaceWith(statusBadge(event.status));$('#highlight-note').textContent=hi.note;$('.highlight-card').hidden=false;}}
 $('#map-note').textContent=data.mapNote||'Confirmed locations are listed here.';setupDays();countdown();bookingBoard();setupMap();setupArchives();
}
configureUnlock(render);
