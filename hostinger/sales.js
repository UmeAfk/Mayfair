'use strict';
const $=selector=>document.querySelector(selector);
const team=location.pathname==='/team';
const endpoint=team?'/api/team':'/api/crm';
const names={name:'Name',phone:'Mobile',clicks:'Clicks',favourites:'Favourite units',seconds:'Active seconds',registered:'Registered (UTC)',login:'Sales ID',created_at:'Created (UTC)'};
let page=0;
async function request(method='GET',input) {
  const response=await fetch(endpoint+'?page='+page,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store'});
  const data=await response.json();
  if(response.status===401) {
    $('table').replaceChildren();
    for (const el of ['#team','table','footer','#logout']) $(el).hidden=true;
    $('#access').hidden=team;
    $('#title').textContent=team?'Sales team':'Sales sign in';
    document.querySelector('main').classList.toggle('signin',!team);
    if(team) $('#team').before(Object.assign(document.createElement('a'),{href:'/admin',textContent:'Owner sign in'}));
  }
  if(!response.ok && !team) $('table').replaceChildren();
  if(!response.ok) throw Error(data.error||'');
  return data;
}
async function run(fn){
  $('#message').textContent='';
  try{await fn();}catch(e){$('#message').textContent=e.message;}
}
async function load(){
  const data=await request();
  $('main').classList.remove('signin');
  $('#access').hidden=true;
  $('#team').hidden=!team;
  $('#logout').hidden=team;
  $('#title').textContent=team?'Sales team':'Leads';
  $('#sharing').textContent='Shared fields · '+(data.columns.map(k=>names[k]).join(', ')||'None');
  const table=$('table');
  table.replaceChildren();
  const columns=team?['login','created_at']:data.columns;
  const head=table.createTHead().insertRow();
  for(const key of columns) head.appendChild(document.createElement('th')).textContent=names[key];
  if(team) head.appendChild(document.createElement('th')).textContent='Access';
  const rows=team?data.agents:data.leads;
  const body=table.createTBody();
  for(const item of rows){
    const row=body.insertRow();
    for(const key of columns) row.insertCell().textContent=item[key]??'—';
    if(team){
      const remove=row.insertCell().appendChild(document.createElement('button'));
      remove.textContent='Revoke';
      remove.onclick=()=>run(async()=>{
        if(!confirm('Revoke access and end all sessions for '+item.login+'?'))return;
        await request('DELETE',{login:item.login});
        await load();
      });
    }
  }
  table.hidden=!rows.length;
  if(!rows.length) $('#message').textContent=team?'No sales accounts yet.':'No leads yet.';
  $('footer').hidden=team||(!page&&!data.more);
  $('footer span').textContent='Page '+(page+1);
  $('#previous').disabled=!page;
  $('#next').disabled=!data.more;
}
for(const form of [$('#access'),$('#create')]) form.onsubmit=e=>{
  e.preventDefault();
  run(async()=>{
    const btn=form.querySelector('button');
    btn.disabled=true;
    try{
      const data=await request('POST',Object.fromEntries(new FormData(form)));
      form.reset();
      if(team){
        $('code').textContent=data.login+' / '+data.password;
        $('dialog').showModal();
      }
      await load();
    }finally{btn.disabled=false;}
  });
};
$('dialog').onclose=()=>$('code').textContent='';
$('#logout').onclick=()=>run(async()=>{await request('DELETE');location.reload();});
$('#next').onclick=()=>run(async()=>{page++;await load();});
$('#previous').onclick=()=>run(async()=>{page--;await load();});
window.onpageshow=e=>{if(e.persisted)location.reload();};
run(load);
