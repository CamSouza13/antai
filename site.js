const el=id=>document.getElementById(id);
const door=el('door'),palm=el('palm'),club=el('club'),publicPage=el('public'),gate=el('gate'),code=el('code'),gateStatus=el('gate-status');
const instantTop=()=>window.scrollTo({top:0,behavior:'instant'});
let timer,held=false;
function cancel(){clearTimeout(timer);timer=null;palm.classList.remove('holding')}
// The hand slides up and the club gate appears underneath it.
function openGate(){
 cancel();club.hidden=true;door.hidden=false;publicPage.hidden=true;instantTop();
 door.classList.add('open');gate.inert=false;history.replaceState(null,'','#club');
 gate.querySelector('h1').focus({preventScroll:true})
}
function closeGate(){
 cancel();club.hidden=true;door.hidden=false;publicPage.hidden=false;
 door.classList.remove('open');gate.inert=true;gate.reset();gateStatus.textContent='';
 history.replaceState(null,'','#door');instantTop();palm.focus({preventScroll:true})
}
palm.onpointerdown=e=>{
 held=false;
 if(!e.isPrimary||e.button!==0||door.classList.contains('open'))return;
 palm.setPointerCapture(e.pointerId);palm.classList.add('holding');timer=setTimeout(()=>{held=true;openGate()},2000)
};
palm.onpointerup=palm.onpointercancel=palm.onlostpointercapture=cancel;
palm.oncontextmenu=e=>e.preventDefault();
el('cue').querySelector('button').onclick=()=>palm.click();
palm.onclick=e=>{
 if(held){held=false;return}
 if(door.classList.contains('open')){closeGate();return}
 if(e.shiftKey){openGate();return}
 el('about').scrollIntoView();publicPage.querySelector('h1').focus({preventScroll:true})
};
window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',cancel);
document.querySelectorAll('.mark').forEach(b=>b.onclick=closeGate);
el('gate-back').onclick=closeGate;
gate.onkeydown=e=>{if(e.key==='Escape')closeGate()};

// envelope.bin holds the club pages as salt(16) + iv(12) + AES-GCM ciphertext.
// The access code derives the key, so nothing readable ships in this repository.
async function unlock(value){
 const response=await fetch('assets/envelope.bin');
 if(!response.ok)throw new Error('unavailable');
 const data=new Uint8Array(await response.arrayBuffer());
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(value),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:data.slice(0,16),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt']);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28)},key,data.slice(28));
 return JSON.parse(new TextDecoder().decode(plain))
}
let busy=false,opened=false;
gate.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 busy=true;gateStatus.textContent='Checking…';
 try{
  const page=await unlock(code.value.toUpperCase().replace(/[^A-Z0-9]/g,''));
  if(!door.classList.contains('open'))return;
  if(!opened){
   const style=document.createElement('style');style.textContent=page.css;document.head.prepend(style);
   club.innerHTML=page.html;
   const script=document.createElement('script');script.textContent=page.js;document.body.append(script);
   club.querySelectorAll('.mark').forEach(b=>b.onclick=closeGate);opened=true
  }
  gate.reset();gateStatus.textContent='';door.hidden=true;club.hidden=false;instantTop();
  club.querySelector('h1').focus({preventScroll:true})
 }catch(err){
  gateStatus.textContent=err.name==='OperationError'?'That code didn’t work.':'Couldn’t check the code. Try again.';code.select()
 }finally{busy=false}
};
const signup=el('signup'),signupStatus=el('signup-status'),chips=el('chips');
const tripButtons=[...document.querySelectorAll('[data-trip]')];
const interests=['Masquerade','Local meetups','Local plan','Explorer plan','Expeditionist plan',...tripButtons.map(b=>b.dataset.trip)];
for(const name of interests){
 const label=document.createElement('label'),box=document.createElement('input'),text=document.createElement('span');
 box.type='checkbox';box.name='interest';box.value=name;text.textContent=name;label.append(box,text);chips.append(label)
}
const chip=name=>[...chips.querySelectorAll('input')].find(b=>b.value===name);
// Trip cards and the form's chips are two views of the same choice.
function syncTrips(){
 const chosen=tripButtons.filter(b=>{const on=chip(b.dataset.trip).checked;b.setAttribute('aria-pressed',on);return on});
 const note=el('picked');note.textContent='';
 if(chosen.length){const a=document.createElement('a');a.href='#join';a.textContent='Tell us you’re in';note.append(chosen.map(b=>b.dataset.trip).join(', ')+'. ',a)}
}
tripButtons.forEach(b=>b.onclick=()=>{const c=chip(b.dataset.trip);c.checked=!c.checked;syncTrips()});
chips.onchange=syncTrips;
document.querySelectorAll('[data-interest]').forEach(b=>b.addEventListener('click',()=>{
 const name=b.dataset.interest;
 if(name.endsWith(' plan'))interests.filter(i=>i.endsWith(' plan')).forEach(i=>{chip(i).checked=false});
 chip(name).checked=true
}));

const tabs=[...document.querySelectorAll('[role=tab]')];
function pick(tab){tabs.forEach(t=>{const on=t===tab;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;el(t.getAttribute('aria-controls')).hidden=!on})}
tabs.forEach((t,i)=>{t.onclick=()=>pick(t);t.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=tabs[(i+d+tabs.length)%tabs.length];pick(n);n.focus()}}});

el('send').onclick=async()=>{
 const url='https://camsouza13.github.io/antai/#next',text='Masquerade on the Bay. Friday, January 15. You’re coming.';
 try{
  if(navigator.share)await navigator.share({title:'Masquerade on the Bay',text,url});
  else{await navigator.clipboard.writeText(text+' '+url);el('send-status').textContent='Link copied'}
 }catch(err){if(err.name!=='AbortError')el('send-status').textContent=url}
};

// The event bar shows between the event and the form, and retires itself after the night.
const ticket=el('ticket'),left=Math.ceil((Date.parse('2027-01-15T19:00:00-08:00')-Date.now())/864e5);
if(left>0){
 ticket.hidden=false;el('days').textContent=' '+(left===1?'1 day left':left+' days left');
 const seen=new Set([door]),watch=new IntersectionObserver(list=>{list.forEach(i=>i.isIntersecting?seen.add(i.target):seen.delete(i.target));ticket.classList.toggle('show',!seen.size)},{rootMargin:'-20% 0px'});
 [door,el('about'),el('next'),el('join'),document.querySelector('footer')].forEach(s=>watch.observe(s))
}

// Opens a ready-to-send email, with a copy button for anyone without a mail app.
signup.onsubmit=e=>{
 e.preventDefault();
 const data=new FormData(signup),want=data.getAll('interest').join(', ')||'Whatever’s next',contact=data.get('contact').trim();
 const note=['Name: '+data.get('name'),'Email: '+data.get('email'),contact&&'Instagram or phone: '+contact,'In for: '+want].filter(Boolean).join('\n');
 const address='antaisocialclub@gmail.com';
 location.href='mailto:'+address+'?subject='+encodeURIComponent('Count me in')+'&body='+encodeURIComponent(note);
 signupStatus.textContent='Your note is ready in your email app. Hit send and you’re in. Nothing opened? Send it to '+address+'. ';
 const copy=document.createElement('button');copy.type='button';copy.textContent='Copy note';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(note);copy.textContent='Copied'}catch{copy.textContent='Couldn’t copy'}};
 signupStatus.append(copy)
};

if(location.hash==='#club')openGate();
window.addEventListener('hashchange',()=>{if(location.hash==='#club')openGate()});
