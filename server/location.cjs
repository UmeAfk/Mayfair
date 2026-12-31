'use strict';
const ipaddr = require('ipaddr.js');
const {isIP} = require('node:net');
const path = require('node:path');
const empty = {city:'', region:'', country:''};
let database;

function publicAddress(req) {
  const peer = req.socket?.remoteAddress;
  if (!isIP(peer) || ipaddr.process(peer).range() !== 'loopback') return;
  // Hostinger overwrites X-Real-IP. Forwarded-for can contain client-supplied entries.
  const value = req.headers['x-real-ip'];
  if (typeof value !== 'string' || !isIP(value)) return;
  const address = ipaddr.process(value);
  if (address.range() === 'unicast') return address.toString();
}

async function locate(req) {
  const address = publicAddress(req);
  if (!address) return empty;
  database ??= require('maxmind').open(path.join(__dirname,'city.mmdb')).catch(()=>{
    console.warn('DB-IP City Lite unavailable');
    return null;
  });
  try {
    const result = (await database)?.get(address);
    const name = field => field?.names?.en?.slice(0,100) || '';
    return {city:name(result?.city),region:name(result?.subdivisions?.[0]),country:name(result?.country)};
  } catch { return empty; }
}
module.exports = {locate,publicAddress};
