import { createWriteStream } from 'node:fs';
import { rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { open } from 'maxmind';

const file = new URL('../server/city.mmdb', import.meta.url);
const temp = new URL('../server/city.mmdb.tmp', import.meta.url);
const now = new Date();
for (const offset of [0, 1]) {
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()-offset, 1)).toISOString().slice(0,7);
  try {
    const response = await fetch('https://download.db-ip.com/free/dbip-city-lite-'+month+'.mmdb.gz',
      {signal:AbortSignal.timeout(90000)});
    if (!response.ok) throw Error('HTTP '+response.status);
    await pipeline(response.body, createGunzip(), createWriteStream(temp,{flags:'wx'}));
    const db = await open(fileURLToPath(temp));
    if (db.metadata.databaseType !== 'DBIP-City-Lite' || !db.get('8.8.8.8')?.country?.iso_code) throw Error('Invalid city data');
    await rename(temp,file);
    console.log('Installed DB-IP City Lite',month);
    break;
  } catch (error) {
    console.warn('DB-IP City Lite',month,error.message);
    if (offset) process.exitCode=1;
  } finally {
    await rm(temp,{force:true});
  }
}
