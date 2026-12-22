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
 const response=await fetch('assets/envelope.bin',{cache:'no-cache'});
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
function addChip(name){
 const label=document.createElement('label'),box=document.createElement('input'),text=document.createElement('span');
 box.type='checkbox';box.name='interest';box.value=name;text.textContent=name;label.append(box,text);chips.append(label);return box
}
interests.forEach(addChip);
const chip=name=>[...chips.querySelectorAll('input')].find(b=>b.value===name);
// Trip cards and the form's chips are two views of the same choice.
function syncTrips(){
 const chosen=tripButtons.filter(b=>{const on=chip(b.dataset.trip).checked;b.setAttribute('aria-pressed',on);return on});
 const note=el('picked');note.textContent='';
 if(chosen.length){const a=document.createElement('a');a.href='#join';a.textContent='Tell us you’re in';note.append(chosen.map(b=>b.dataset.trip).join(', ')+'. ',a)}
}
tripButtons.forEach(b=>b.onclick=()=>{const c=chip(b.dataset.trip);c.checked=!c.checked;syncTrips();drawPlans();drawMonth()});
chips.onchange=()=>{syncTrips();drawPlans();drawMonth()};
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
const ticket=el('ticket'),over=Date.now()>Date.parse('2027-01-15T19:00:00-08:00');
const left=Math.round((Date.parse('2027-01-15')-Date.parse(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date())))/864e5);
if(!over){
 ticket.hidden=false;el('days').textContent=' '+(left<1?'tonight':left===1?'tomorrow':left+' days left');
 const seen=new Set([door]),watch=new IntersectionObserver(list=>{list.forEach(i=>i.isIntersecting?seen.add(i.target):seen.delete(i.target));ticket.classList.toggle('show',!seen.size)},{rootMargin:'-20% 0px'});
 [door,el('about'),el('next'),el('calendar'),el('join'),document.querySelector('footer')].forEach(s=>watch.observe(s))
}

const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());
const upcoming=events.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
const asDate=d=>new Date(d+'T12:00:00Z'),label=(d,o)=>asDate(d).toLocaleDateString('en-US',{timeZone:'UTC',...o});
function eventLink(e,...parts){const a=document.createElement('a');a.href=e.link;a.append(...parts);return a}
const bold=t=>{const b=document.createElement('b');b.textContent=t;return b};
el('agenda').append(...(upcoming.length?upcoming.map(e=>{
 const li=document.createElement('li'),text=document.createElement('span'),small=document.createElement('small');
 small.textContent=e.time+'. '+e.place;text.append(e.title,small);li.append(eventLink(e,bold(label(e.date,{month:'short',day:'numeric'})),text));return li
}):[Object.assign(document.createElement('li'),{textContent:'Next date soon. Get on the list to hear first.'})]));
// Opens on the month of the next event.
const firstMonth=+today.slice(0,4)*12+ +today.slice(5,7)-1;
let shown=upcoming[0]?+upcoming[0].date.slice(0,4)*12+ +upcoming[0].date.slice(5,7)-1:firstMonth;
// Plans have target dates, not bookings. Saying yes adds them to the signup form.
const short=(d,o)=>label(d,{month:'short',day:'numeric',...o});
const span=([from,to])=>from===to?short(from):short(from)+' to '+(from.slice(0,7)===to.slice(0,7)?+to.slice(8):short(to));
const wants=name=>!!chip(name)?.checked;
// dated: the row already shows its first day in front.
function planRow(plan,dated){
 const [from,to,,title,what]=plan;
 const li=document.createElement('li'),b=document.createElement('button'),text=document.createElement('span'),small=document.createElement('small'),state=document.createElement('i');
 small.textContent=(dated&&from===to?'':span(plan)+'. ')+what;text.append(title,small);b.type='button';b.setAttribute('aria-pressed',wants(title));b.dataset.plan=title;b.append(bold(short(from)),text,state);li.append(b);return li
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-plan]');if(!b)return;
 const name=b.dataset.plan,box=chip(name)||addChip(name),list=b.closest('ul').id;box.checked=!box.checked;
 syncTrips();drawPlans();drawMonth();document.querySelector('#'+list+' [data-plan="'+name+'"]')?.focus({preventScroll:true})
});
let kind='Flagship';
const kindButtons=[...document.querySelectorAll('[data-kind]')];
kindButtons.forEach(b=>b.onclick=()=>{kind=b.dataset.kind;kindButtons.forEach(k=>k.setAttribute('aria-pressed',k===b));drawPlans()});
const open=plans.filter(p=>p[1]>=today);
let pickedDay='';
function drawPlans(){
 el('plans').replaceChildren(...open.filter(p=>p[2]===kind).map(p=>planRow(p,true)));
 const n=open.filter(p=>wants(p[3])).length,note=el('planned');note.textContent='';
 if(n){const a=document.createElement('a');a.href='#join';a.textContent='Tell us you’re in';note.append(n+(n===1?' plan':' plans')+' picked. ',a)}
}
function drawMonth(){
 const y=Math.floor(shown/12),m=shown%12,key=y+'-'+String(m+1).padStart(2,'0'),grid=el('grid');
 el('month').textContent=label(key+'-01',{month:'long',year:'numeric'});grid.textContent='';
 const lead=asDate(key+'-01').getUTCDay(),count=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 for(let d=1;d<=count;d++){
  const date=key+'-'+String(d).padStart(2,'0'),found=events.find(e=>e.date===date),here=open.filter(p=>p[0]<=date&&p[1]>=date);
  const cell=found?eventLink(found,String(d)):document.createElement(here.length?'button':'span'),note=t=>{const n=document.createElement('small');n.textContent=t;cell.append(n)};
  if(found){note(found.title);cell.className='has';cell.setAttribute('aria-label',found.title+', '+label(date,{month:'long',day:'numeric'}))}else cell.textContent=d;
  if(!found&&here.length){
   // A trip prints its name on its first day and again at the start of each week.
   here.forEach(p=>{if(p[0]===date||d===1||(lead+d-1)%7===0)note(p[3])});
   cell.type='button';cell.className='plan';cell.dataset.day=date;cell.setAttribute('aria-pressed',date===pickedDay);
   if(here.some(p=>wants(p[3])))cell.classList.add('mine');
   cell.setAttribute('aria-label',label(date,{month:'long',day:'numeric'})+', planned: '+here.map(p=>p[3]).join(', '))
  }
  if(date<today)cell.classList.add('past');if(date===today)cell.classList.add('today');
  if(d===1)cell.style.gridColumnStart=lead+1;grid.append(cell)
 }
 const day=open.filter(p=>p[0]<=pickedDay&&p[1]>=pickedDay);
 el('day-name').textContent=day.length?label(pickedDay,{weekday:'long',month:'long',day:'numeric'}):'';el('day').replaceChildren(...day.map(p=>planRow(p)));el('day-box').hidden=!day.length;
 const aims=open.filter(p=>p[0].slice(0,7)<=key&&p[1].slice(0,7)>=key);
 el('aim').textContent='Aiming for '+label(key+'-01',{month:'long'});el('aim').hidden=!aims.length;el('aiming').replaceChildren(...aims.map(p=>planRow(p)));
 el('prev').disabled=shown<=firstMonth;el('after').disabled=shown>=firstMonth+14
}
el('prev').onclick=()=>{shown--;pickedDay='';drawMonth()};el('after').onclick=()=>{shown++;pickedDay='';drawMonth()};
el('grid').onclick=e=>{
 const b=e.target.closest('[data-day]');if(!b)return;
 pickedDay=pickedDay===b.dataset.day?'':b.dataset.day;drawMonth();el('grid').querySelector('[data-day="'+b.dataset.day+'"]').focus({preventScroll:true})
};
drawMonth();drawPlans();

if(ticketPage){
 document.querySelectorAll('[data-interest=Masquerade]').forEach(a=>{a.href=ticketPage;a.textContent='Get tickets'});
 ticket.href=ticketPage;ticket.querySelector('strong').textContent='Get tickets'
}

// Where someone came from: ?from=flyer on a link, else the site that sent them.
const listUrl='https://br-billowing-wildflower-bllx47b9-list.compute.c-17.us-east-1.aws.neon.tech/';
let source='direct';
try{
 source=sessionStorage.source||new URLSearchParams(location.search).get('from')||(document.referrer&&new URL(document.referrer).host!==location.host?new URL(document.referrer).host:'direct');
 if(!sessionStorage.source){sessionStorage.source=source;save({visit:true}).catch(()=>{})}
}catch{}
async function save(data){
 const r=await fetch(listUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,source}),keepalive:true});
 if(!r.ok)throw new Error('not saved')
}
let sending=false;
signup.onsubmit=async e=>{
 e.preventDefault();if(sending)return;
 const data=new FormData(signup),get=k=>data.get(k).trim(),interests=data.getAll('interest');
 sending=true;signupStatus.textContent='Adding you…';
 try{
  // The list takes 20 choices at a time and merges them by email.
  for(let i=0;i===0||i<interests.length;i+=20)await save({name:get('name'),email:get('email'),contact:get('contact'),website:get('website'),interests:interests.slice(i,i+20)});
  signup.classList.add('done');signupStatus.textContent='You’re on the list, '+get('name').split(' ')[0]+'. Bring someone. ';
  const share=document.createElement('button');share.type='button';share.textContent='Send it to a friend';share.onclick=()=>el('send').click();signupStatus.append(share);el('join').scrollIntoView()
 }catch{
  const note='Name: '+get('name')+'\nEmail: '+get('email')+(get('contact')?'\nInstagram or phone: '+get('contact'):'')+(interests.length?'\nIn for: '+interests.join(', '):''),mail=document.createElement('a');
  mail.href='mailto:antaisocialclub@gmail.com?subject='+encodeURIComponent('Count me in')+'&body='+encodeURIComponent(note);mail.textContent='email it to us';
  signupStatus.textContent='That didn’t save. Try again, or ';signupStatus.append(mail,'.')
 }finally{sending=false}
};

if(location.hash==='#club')openGate();
window.addEventListener('hashchange',()=>{if(location.hash==='#club')openGate()});
