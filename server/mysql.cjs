'use strict';
const mysql = require('mysql2/promise');
const { MYSQL_DATABASE: database, MYSQL_USER: user, MYSQL_PASSWORD: password } = process.env;
if (!database || !user || !password) throw new Error('Missing project MySQL credentials');
const pool = mysql.createPool({
  host:'127.0.0.1', port:Number(process.env.MYSQL_PORT || 3306), database, user, password,
  connectionLimit:4, queueLimit:64, connectTimeout:5000, charset:'utf8mb4',
  jsonStrings:true, decimalNumbers:true, multipleStatements:false
});
// Complete a fresh installation before accepting application queries.
let ready;
async function initialize() {
  const [rows]=await pool.query("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mayfair_visitor_summary'");
  if (rows.length) return;
  const sql=require('node:fs').readFileSync(require('node:path').join(__dirname,'mysql.sql'),'utf8');
  for (const statement of sql.split(';').map(s=>s.trim()).filter(Boolean)) {
    await pool.query(statement.replace('CREATE TABLE ', 'CREATE TABLE IF NOT EXISTS ')
      .replace('CREATE SQL SECURITY INVOKER VIEW ', 'CREATE OR REPLACE SQL SECURITY INVOKER VIEW '));
  }
}
exports.query = async (sql, params=[]) => {
  ready ||= initialize().catch(error=>{ready=null;throw error;});
  await ready;
  const values=[];
  const statement=sql.replace(/\$(\d+)/g, (_, n) => {
    values.push(params[Number(n)-1]);
    return '?';
  });
  const [rows]=await pool.execute(statement,values);
  return Array.isArray(rows) ? rows : [];
};
exports.close = () => pool.end();
