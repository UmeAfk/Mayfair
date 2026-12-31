'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('Hostinger service routes and private paths',{skip:!fs.existsSync('dist/index.html')},async t=>{
  process.env.YB_PREVIEW='1';
  process.env.NODE_ENV='test';
  process.env.UE_URL='https://example.org/tour';
  delete process.env.HERITAGE_URL;
  const app=require('../server.js');
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await require('node:events').once(server,'listening');
  const get=path=>fetch('http://127.0.0.1:'+server.address().port+path,{redirect:'manual'});
  const home=await (await get('/')).text();
  assert.match(home,/interactive-web/);
  assert.match(home,/ue-archviz/);
  assert.doesNotMatch(home,/heritage/);
  assert.equal((await get('/ue-archviz')).headers.get('location'),'https://example.org/tour');
  assert.equal((await get('/interactive-web?floor=9')).headers.get('location'),'/interactive-web/?floor=9');
  for(const route of ['/interactive-web/','/interactive-web/floor-plan','/interactive-web/gallery','/interactive-web/src/js/viewer.js','/assets/hero/front/day.webp','/admin','/crm','/team','/sales.js','/privacy'])
    assert.equal((await get(route)).status,200,route);
  for(const route of ['/heritage','/server/mysql.sql','/.env','/server.js','/package.json'])
    assert.equal((await get(route)).status,404,route);
});
