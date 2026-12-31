'use strict';
const { randomBytes } = require('node:crypto');
const { passwordHash } = require('../server/crm.cjs');
if (!process.stdout.isTTY) throw Error('Run in an interactive local terminal only.');
const password=randomBytes(24).toString('base64url');
passwordHash(password).then(hash=>{
  console.log('Save this owner password privately before closing the terminal.\n'+password);
  console.log('Set ADMIN_PASSWORD_HASH in hPanel to the complete line below.\n'+hash);
});
