'use strict';
const { randomBytes, createHash, scrypt } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);
const { query, attempts, mysql } = require('./curation-store.cjs');
const { authorised, body, checkPassword } = require('../api/admin.js');
const digest = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('hex');
const cookie = mysql ? '__Host-sales' : 'local_sales';
const fields = {
  name:'v.name', phone:'v.phone',
  clicks:'(SELECT COALESCE(SUM(click_count),0) FROM mayfair_activity WHERE visitor_id=v.id)',
  favourites:'(SELECT GROUP_CONCAT(unit) FROM mayfair_favourites WHERE visitor_id=v.id)',
  seconds:'(SELECT COALESCE(SUM(active_seconds),0) FROM mayfair_activity WHERE visitor_id=v.id)',
  registered:'v.created_at'
};
function allowed() {
  const selected = new Set((process.env.CRM_FIELDS || '').split(',').map(x=>x.trim()));
  return Object.keys(fields).filter(key=>selected.has(key));
}
async function passwordHash(password) {
  const salt=randomBytes(16).toString('hex');
  const key=await derive(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  return ['scrypt',32768,8,1,salt,key.toString('hex')].join('$');
}
function setSession(res,value,age) {
  res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(mysql?'; Secure':''));
}
async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Robots-Tag','noindex');
  function send(status,data) {
    res.writeHead(status,{'Content-Type':'application/json'});
    res.end(JSON.stringify(data));
  }
  try {
    const url=new URL(req.url,'http://localhost');
    const method=req.method;
    if (!['GET','POST','DELETE'].includes(method)) return send(405,{});
    if (method!=='GET' && req.headers.origin!==(mysql?'https://':'http://')+req.headers.host) return send(403,{});
    const columns=allowed();
    if (url.pathname==='/api/team') {
      const hash=process.env.ADMIN_PASSWORD_HASH?.trim();
      if (!hash || !await authorised(req,hash)) return send(401,{error:'Sign in as owner at /admin first.'});
      if (method==='GET') return send(200,{columns,agents:await query('SELECT login,created_at FROM crm_agents ORDER BY login')});
      const login=(await body(req))?.login;
      if (typeof login!=='string'||!/^[a-z0-9][a-z0-9_-]{2,47}$/.test(login)) return send(400,{error:'Use 3–48 lowercase letters, numbers, underscores or dashes.'});
      if (method==='DELETE') {
        await query('DELETE FROM crm_agents WHERE login=$1',[login]);
        return send(200,{revoked:true});
      }
      const password=randomBytes(18).toString('base64url');
      await query('INSERT INTO crm_agents (login,password_hash,created_at) VALUES ($1,$2,$3)',[login,await passwordHash(password),new Date().toISOString()]);
      return send(201,{login,password});
    }
    const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);
    const now=new Date().toISOString();
    if (method==='DELETE') {
      if(raw) await query('DELETE FROM crm_sessions WHERE token_hash=$1',[digest(raw)]);
      setSession(res,'',0);
      return send(200,{});
    }
    if (!columns.length) return send(403,{error:'CRM sharing is disabled for this project.'});
    if (method==='POST') {
      const input=await body(req);
      const login=String(input?.login||'').trim().toLowerCase();
      const bucket=Math.floor(Date.now()/900000);
      if (await attempts('sales:'+bucket,bucket)>100 || await attempts('agent:'+digest(login)+':'+bucket,bucket)>8)
        return send(429,{error:'Too many attempts. Try again in 15 minutes.'});
      const [agent]=await query('SELECT login,password_hash FROM crm_agents WHERE login=$1',[login]);
      const pass=input?.password;
      const dummy=['scrypt',32768,8,1,'0'.repeat(32),'0'.repeat(128)].join('$');
      if(typeof pass!=='string'||pass.length>128||!await checkPassword(pass,agent?.password_hash||dummy)||!agent)
        return send(401,{error:'Incorrect ID or password.'});
      const key=token();
      await query('DELETE FROM crm_sessions WHERE expires_at<=$1',[now]);
      await query('DELETE FROM mayfair_admin_limits WHERE bucket<$1',[bucket-1]);
      await query('INSERT INTO crm_sessions (token_hash,login,expires_at) VALUES ($1,$2,$3)',[digest(key),agent.login,new Date(Date.now()+28800000).toISOString()]);
      setSession(res,key,28800);
      return send(200,{login:agent.login});
    }
    const [session]=raw ? await query('SELECT login FROM crm_sessions WHERE token_hash=$1 AND expires_at>$2',[digest(raw),now]) : [];
    if(!session) return send(401,{});
    const page=Math.max(0,Math.min(100000,parseInt(url.searchParams.get('page'),10)||0));
    const select=columns.map(k=>fields[k]+' AS '+k).join(', ');
    const leads=await query('SELECT '+select+' FROM mayfair_visitors v WHERE v.sales_opt_in=1 ORDER BY v.created_at DESC,v.id LIMIT 51 OFFSET $1',[page*50]);
    return send(200,{login:session.login,columns,leads:leads.slice(0,50),more:leads.length>50});
  } catch(e) {
    if (['ER_DUP_ENTRY','ERR_SQLITE_ERROR'].includes(e.code)&&/duplicate|unique/i.test(e.message)) return send(409,{error:'That ID already exists.'});
    return send(e.status||503,{error:'Request failed. Please try again.'});
  }
}
module.exports={handler,passwordHash};
