const ROOT=document.currentScript.getAttribute('src').replace('app.js','');
const ACCOUNTS={'user@demo.com':'user','faculty@demo.com':'faculty','admin@demo.com':'admin','owner@demo.com':'owner'};
const ACCESS={faculty:['faculty','owner'],admin:['admin','owner'],owner:['owner']};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const passed=new URLSearchParams(location.search).get('s');
const here0=location.pathname.endsWith('login.html');
const me=here0?null:(ACCOUNTS[passed]?passed:read('session',null)),role=ACCOUNTS[me];
const withSession=(url,who)=>{const u=new URL(url,location.href);u.searchParams.set('s',who);return u.href};
document.addEventListener('click',e=>{const l=e.target.closest('a[href]');if(l&&role)l.href=withSession(l.href,me)},true);
const here=location.pathname.split('/').pop().replace('.html','')||'index';
const mine=k=>['likes','follows','requests'].includes(k)?k+':'+me:k;
const get=(k,d)=>read(mine(k),d);
const set=(k,v)=>{try{localStorage.setItem(mine(k),JSON.stringify(v))}catch{}};
const $=s=>document.querySelector(s);
const el=(t,text,parent)=>{const e=document.createElement(t);e.textContent=text;parent.append(e);return e};
document.documentElement.classList.toggle('dark',get('dark',false));
const toggle=(key,id)=>{const a=get(key,[]),i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);set(key,a)};
function paint(){
  for(const [attr,key,off,on] of [['like','likes','Like','Liked'],['follow','follows','Follow','Following'],['request','requests','Request swap','Requested']]){
    const a=get(key,[]);
    document.querySelectorAll(`[data-${attr}]`).forEach(b=>{const y=a.includes(b.dataset[attr]);b.textContent=y?on:off;b.classList.toggle('on',y)});
  }
}
function feed(){
  const f=$('#feed');if(!f)return;f.innerHTML='';
  const items=[...get('posts',[]).map(t=>['Community post',t,null]),...MEMBERS.slice(0,15).map(m=>[m[1],`Teaches ${m[2]}, wants to learn ${m[3]}`,m[0]])];
  for(const [n,t,id] of items){const a=el('article','',f);el('h3',n,a);el('p',t,a);if(id){el('a','View profile',a).href=`members/${id}.html`;el('button','',a).dataset.like='feed'+id}}
}
let limit=20;
function explore(){
  const r=$('#results');if(!r)return;r.innerHTML='';
  const q=$('#search').value.toLowerCase();
  const found=MEMBERS.filter(m=>!get('suspended',[]).includes(m[0])&&m.join(' ').toLowerCase().includes(q));
  for(const m of found.slice(0,limit)){const a=el('article','',r);el('a',m[1],a).href=`members/${m[0]}.html`;el('p',`${m[2]} for ${m[3]}, ${m[4]}`,a)}
  if(!found.length)el('p','No members match. Try a skill or a city.',r);
  $('#more').hidden=found.length<=limit;
}
function requests(){
  const r=$('#reqs');if(!r)return;r.innerHTML='';
  const a=get('requests',[]);
  if(!a.length)el('p','No requests yet. Open a profile and request a swap.',r);
  for(const x of a){const c=el('article','',r);el('p',x,c);el('p',get('approved',[]).includes(me+'|'+x)?'Approved by faculty':'Waiting for faculty review',c);el('button','Cancel request',c).onclick=e=>{e.stopPropagation();toggle('requests',x);requests()}}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if('theme' in b.dataset){set('dark',document.documentElement.classList.toggle('dark'));return}
  if(b.id==='more'){limit+=20;explore()}
  for(const [attr,key] of [['like','likes'],['follow','follows'],['request','requests']]) if(attr in b.dataset)toggle(key,b.dataset[attr]);
  paint();
});
$('#post')?.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input');if(!i.value.trim())return;set('posts',[me.split('@')[0]+': '+i.value.trim(),...get('posts',[])]);i.value='';feed();paint()});
$('#search')?.addEventListener('input',()=>{limit=20;explore();paint()});
function stats(box,list){const g=el('section','',box);g.className='stats';for(const [k,v] of list){const c=el('div','',g);el('strong',v,c);el('span',k,c)}}
function bars(box,title,col){el('h2',title,box);const n={};MEMBERS.forEach(m=>n[m[col]]=(n[m[col]]||0)+1);const max=Math.max(...Object.values(n));
  for(const [k,v] of Object.entries(n).sort((a,b)=>b[1]-a[1])){const row=el('div','',box);row.className='bar';el('span',k,row);el('i','',row).style.width=v/max*55+'%';el('b',v,row)}}
function action(box,label,fn){el('button',label,box).onclick=e=>{e.stopPropagation();fn();dashboard()}}
function dashboard(){
  const d=$('#dash');if(!d)return;d.innerHTML='';const off=get('suspended',[]),posts=get('posts',[]);
  const view=d.dataset.role;
  if(view==='faculty'){
    el('h2','Review swap requests',d);const ok=get('approved',[]);let n=0;
    for(const u in ACCOUNTS)for(const x of read('requests:'+u,[])){n++;const id=u+'|'+x,c=el('article',`${u} asked for ${x} `,d);action(c,ok.includes(id)?'Withdraw approval':'Approve',()=>toggle('approved',id))}
    if(!n)el('p','No requests yet. Sign in as a user and request a swap.',d);
    el('h2','Post an announcement',d);const t=el('input','',d);t.maxLength=200;t.placeholder='Announcement text';
    action(d,'Publish announcement',()=>{if(t.value.trim())set('posts',['Faculty notice: '+t.value.trim(),...posts])});
  }
  if(view==='user'){
    stats(d,[['All posts',posts.length],['Likes',get('likes',[]).length],['Following',get('follows',[]).length],['Swap requests',get('requests',[]).length]]);
    el('h2','People you follow',d);const f=get('follows',[]);
    if(!f.length)el('p','Follow a member from their profile to see them here.',d);
    f.forEach(id=>el('a',MEMBERS[id-1][1],el('article','',d)).href=`members/${id}.html`);
  }
  if(view==='admin'){
    stats(d,[['Members',MEMBERS.length],['Suspended',off.length],['Posts',posts.length]]);
    el('h2','Moderate posts',d);if(!posts.length)el('p','Publish a post on the feed to moderate it here.',d);
    posts.forEach((t,i)=>{const a=el('article',t,d);action(a,'Remove post',()=>{posts.splice(i,1);set('posts',posts)})});
    el('h2','Manage members (first 25)',d);
    MEMBERS.slice(0,25).forEach(m=>{const a=el('article',`${m[1]}, ${m[4]} `,d);action(a,off.includes(m[0])?'Restore':'Suspend',()=>toggle('suspended',m[0]))});
  }
  if(view==='owner'){
    stats(d,[['Members',MEMBERS.length],['Skills',new Set(MEMBERS.map(m=>m[2])).size],['Cities',new Set(MEMBERS.map(m=>m[4])).size],['Suspended',off.length]]);
    bars(d,'Members by skill taught',2);bars(d,'Members by city',4);
  }
}
function start(){
  const nav=$('nav');
  if(here==='login'){
    nav.hidden=true;
    $('#msg').textContent='';
    document.querySelectorAll('[data-fill]').forEach(b=>b.onclick=()=>{const f=$('#login');f.email.value=b.dataset.fill+'@demo.com';f.pass.value='demo123'});
    $('#login').onsubmit=e=>{e.preventDefault();const f=e.target,m=f.email.value.trim().toLowerCase();
      if(ACCOUNTS[m]&&f.pass.value.trim()==='demo123'){set('session',m);location.href=withSession(ROOT+'index.html',m)}else $('#msg').textContent='Email or password is wrong. Use a demo account listed below.'};
    return document.body.classList.add('ready','signin');
  }
  if(!role)return location.replace(ROOT+'login.html');
  nav.querySelectorAll('a').forEach(l=>{const p=l.getAttribute('href').split('/').pop().replace('.html','');if(ACCESS[p]&&!ACCESS[p].includes(role))l.remove();else if(p===here)l.classList.add('here')});
  $('#who').textContent=me+' ('+role+')';
  $('#out').onclick=()=>{try{localStorage.removeItem('session')}catch{}location.href=ROOT+'login.html'};
  document.body.classList.add('ready');
  if(ACCESS[here]&&!ACCESS[here].includes(role)){$('main').innerHTML='<h1>Access denied</h1><p>Your role cannot open this page.</p>';return}
  const q=new URLSearchParams(location.search).get('q');if(q&&$('#search'))$('#search').value=q;
feed();explore();requests();dashboard();paint();
}
start();
