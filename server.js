'use strict';
const express = require('express');
const path = require('node:path');
const fs = require('node:fs');
const app = express();
const local = process.env.YB_PREVIEW==='1' && process.env.NODE_ENV!=='production';
if (local) {
  delete process.env.DATABASE_URL;
  delete process.env.DB_ENGINE;
  process.env.MAYFAIR_LOCAL_DB=path.resolve('.local-data/hosting-preview.sqlite');
} else {
  process.env.DB_ENGINE='mysql';
  if (!process.env.ADMIN_PASSWORD_HASH || !/^https:\/\/[a-z0-9.-]+$/.test(process.env.SITE_ORIGIN||'')) throw Error('Set SITE_ORIGIN and ADMIN_PASSWORD_HASH');
  require('./server/mysql.cjs');
}
const dist=path.resolve('dist');
const ui=path.resolve('hostinger');
const admin=require('./api/admin');
const curation=require('./api/curation');
const {handler}=require('./server/crm.cjs');
const headers=require('./vercel.json').headers[0].headers;
app.disable('x-powered-by');
app.enable('strict routing');
app.use((req,res,next)=>{
  for(const {key,value} of headers) if(!local||key!=='Strict-Transport-Security') res.set(key,value);
  res.set('Cache-Control','private, no-store');
  if(!local && ('https://'+req.headers.host!==process.env.SITE_ORIGIN ||
    (!['GET','HEAD'].includes(req.method)&&req.headers.origin!==process.env.SITE_ORIGIN))) return res.sendStatus(403);
  next();
});
app.all('/api/curation',curation);
app.all('/api/admin',admin);
app.all(['/api/crm','/api/team'],handler);
app.get(['/crm','/team'],(req,res)=>res.sendFile(path.join(ui,'sales.html')));
app.get('/sales.js',(req,res)=>res.sendFile(path.join(ui,'sales.js')));
app.get('/project.css',(req,res)=>res.sendFile(path.join(ui,'project.css')));
app.get('/admin',(req,res)=>res.type('html').send(fs.readFileSync(path.join(dist,'admin.html'),'utf8')
  .replace('<button id="logout"','<a href="/team">Sales team</a><button id="logout"')));
app.get('/privacy',(req,res)=>res.sendFile(path.join(dist,'privacy.html')));
const services=[['interactive-web','Interactive web','Explore floor plans, homes and interiors','front/day']];
for (const [slug,title,caption,image,target] of [
  ['ue-archviz','Unreal Engine','Enter the real-time walkthrough','back/golden',process.env.UE_URL],
  ['heritage','Heritage','Discover the heritage experience','front/night',process.env.HERITAGE_URL]
]) {
  if(!target) continue;
  const url=new URL(target);
  if(url.protocol!=='https:'||url.username||url.password) throw Error('Invalid service URL');
  app.get('/'+slug,(req,res)=>res.redirect(302,url.href));
  services.push([slug,title,caption,image]);
}
const cards=services.map(([slug,title,caption,image])=>
  `<a class="experience" href="/${slug}"><img src="/assets/hero/${image}.webp" alt=""><span><strong>${title} ↗</strong>${caption}</span></a>`).join('');
app.get('/',(req,res)=>res.type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Metropolitan Mayfair</title>
<link rel="stylesheet" href="/project.css"><main><small>Vastuchitra</small><h1>Metropolitan Mayfair</h1>
<div class="services">${cards}</div></main></html>`));
app.get('/interactive-web',(req,res)=>res.redirect(302,'/interactive-web/'+req.url.slice('/interactive-web'.length)));
for(const prefix of ['', '/interactive-web']){
  app.use(prefix+'/assets',express.static(path.join(dist,'assets'),{index:false,redirect:false,maxAge:'1h',setHeaders(res){res.setHeader('Cache-Control','public,max-age=3600');}}));
  app.use(prefix+'/src',express.static(path.join(dist,'src'),{index:false,redirect:false}));
}
app.get('/interactive-web/',(req,res)=>res.sendFile(path.join(dist,'index.html')));
for(const page of ['floor-plan','gallery','privacy']){
  app.get('/interactive-web/'+page,(req,res)=>res.sendFile(path.join(dist,page+'.html')));
}
app.use((err,req,res,next)=>{if(res.headersSent)return next(err);res.sendStatus(err.status===404?404:500);});
module.exports=app;
if(require.main===module) app.listen(Number(process.env.PORT)||4180,local?'127.0.0.1':'0.0.0.0');
