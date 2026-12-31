'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {publicAddress, locate}=require('../server/location.cjs');
const request=(ip,peer='127.0.0.1')=>({socket:{remoteAddress:peer},headers:{'x-real-ip':ip,'x-forwarded-for':'8.8.8.8'}});
test('Location uses only one public address from the local proxy',async()=>{
  assert.equal(publicAddress(request('::ffff:8.8.8.8','::1')),'8.8.8.8');
  assert.equal(publicAddress(request('8.8.8.8','8.8.4.4')),undefined);
  for(const ip of [undefined,'192.168.1.10','127.0.0.1','::1','fc00::1','8.8.8.8, 8.8.4.4','bad']){
    assert.deepEqual(await locate(request(ip)),{city:'',region:'',country:''});
  }
});
test('City Lite returns only approximate names for IPv4 and IPv6',{skip:!require('fs').existsSync('server/city.mmdb')},async()=>{
  for(const ip of ['8.8.8.8','2404:6800:4002::1']){
    const place=await locate(request(ip));
    assert.deepEqual(Object.keys(place),['city','region','country']);
    assert.ok(place.city && place.region && place.country);
  }
});
