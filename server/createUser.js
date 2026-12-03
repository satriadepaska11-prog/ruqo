// Pemakaian: node createUser.js email "Nama" owner|admin|tenant password
import 'dotenv/config'
import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'
const [email, name, role, pw] = process.argv.slice(2)
if (!pw || pw.length < 8 || !['admin', 'owner', 'tenant'].includes(role)) { console.log('Pemakaian: node createUser.js email "Nama" owner|admin|tenant password(min 8)'); process.exit(1) }
const e = process.env, c = await mysql.createConnection({ host: e.DB_HOST || 'localhost', user: e.DB_USER || 'root', password: e.DB_PASSWORD || '', port: +(e.DB_PORT || 3306), ssl: e.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined, database: e.DB_NAME || 'ruqo' })
await c.query('INSERT INTO users SET ?', [{ id: 'user-' + Math.random().toString(36).slice(2, 10), name, email: email.toLowerCase(), password: await bcrypt.hash(pw, 10), role }]); console.log('User dibuat:', email, role); await c.end()
