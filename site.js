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
// Any trip, plan or event button fills in the signup form it links to.
const trips=[...document.querySelectorAll('#trips li a')];
const show=a=>trips.forEach(t=>t.classList.toggle('on',t===a));
trips.forEach(a=>{a.onpointerenter=a.onfocus=()=>show(a)});show(trips[0]);
const signup=el('signup'),signupStatus=el('signup-status');
document.querySelectorAll('[data-interest]').forEach(b=>b.addEventListener('click',()=>{el('interest').value=b.dataset.interest}));
// Opens a ready-to-send email, with a copy button for anyone without a mail app.
signup.onsubmit=e=>{
 e.preventDefault();
 const data=Object.fromEntries(new FormData(signup));
 const note=['Name: '+data.name,'Email: '+data.email,data.phone&&'Phone: '+data.phone,'Interested in: '+data.interest,data.message&&'\n'+data.message].filter(Boolean).join('\n');
 const address='antaisocialclub@gmail.com';
 location.href='mailto:'+address+'?subject='+encodeURIComponent('Count me in: '+data.interest)+'&body='+encodeURIComponent(note);
 signupStatus.textContent='Your note is ready in your email app. Hit send and you’re in. Nothing opened? Send it to '+address+'. ';
 const copy=document.createElement('button');copy.type='button';copy.textContent='Copy note';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(note);copy.textContent='Copied'}catch{copy.textContent='Couldn’t copy'}};
 signupStatus.append(copy)
};

if(location.hash==='#club')openGate();
window.addEventListener('hashchange',()=>{if(location.hash==='#club')openGate()});
