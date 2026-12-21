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
   const style=document.createElement('style');style.textContent=page.css;document.head.append(style);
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
const scenes=[...document.querySelectorAll('.strip button')];
scenes.forEach((b,i)=>b.onclick=()=>{
 el('about').dataset.scene=i; scenes.forEach(x=>x.setAttribute('aria-pressed',x===b))
});
let plan='';
document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{
 plan=b.dataset.plan;
 el('invite').querySelector('small').textContent=plan;
 form.reset();draft.hidden=true;form.hidden=false;el('invite').showModal()
});
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}};
});
const form=el('request'),draft=el('draft'),message=el('message');
form.onsubmit=e=>{
 e.preventDefault();
 const data=new FormData(form),get=k=>data.get(k).trim();
 message.value=['ΛNTΛI / Membership','I’m interested in '+plan+'.',get('note'),get('guest')+'\n'+get('email')].filter(Boolean).join('\n\n');
 draft.hidden=false;form.hidden=true;el('status').textContent='';el('copy').focus()
};
el('edit').onclick=()=>{form.hidden=false;draft.hidden=true;form.elements.guest.focus()};
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(message.value);el('status').textContent='Copied. Send the note to your ΛNTΛI contact.'}
 catch{message.focus();message.select();el('status').textContent='Your note is selected. Use Copy to take it with you.'}
};

if(location.hash==='#club')openGate();
window.addEventListener('hashchange',()=>{if(location.hash==='#club')openGate()});
