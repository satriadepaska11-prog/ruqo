import 'dotenv/config'
import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'fs'
const e = process.env, name = e.DB_NAME || 'ruqo'
const c = await mysql.createConnection({ host: e.DB_HOST || 'localhost', user: e.DB_USER || 'root', password: e.DB_PASSWORD || '', port: +(e.DB_PORT || 3306), ssl: e.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined, multipleStatements: true })
await c.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4`); await c.query(`USE \`${name}\``)
await c.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
// Migrasi untuk database lama (aman diulang)
await c.query("ALTER TABLE messages MODIFY senderRole ENUM('admin','owner','tenant') NOT NULL")
for (const [c1, ddl] of [['type', "ADD COLUMN `type` ENUM('text','image','location') NOT NULL DEFAULT 'text'"], ['data', 'ADD COLUMN `data` LONGTEXT NULL']]) {
  const [[x]] = await c.query("SELECT COUNT(*) n FROM information_schema.columns WHERE table_schema=? AND table_name='messages' AND column_name=?", [name, c1])
  if (!x.n) await c.query('ALTER TABLE messages ' + ddl)
}
const [[col]] = await c.query("SELECT COUNT(*) n FROM information_schema.columns WHERE table_schema=? AND table_name='payments' AND column_name='orderId'", [name])
if (!col.n) await c.query('ALTER TABLE payments ADD COLUMN orderId VARCHAR(60) NULL')
const mk = async (id, n, email, pw, role) => { if (!pw) return console.warn(`! ${role}: password kosong di .env, akun dilewati`); await c.query('INSERT IGNORE INTO users SET ?', [{ id, name: n, email, password: await bcrypt.hash(pw, 10), role }]) }
await mk('user-admin', 'Admin RUQO', e.ADMIN_EMAIL || 'admin@ruqo.com', e.ADMIN_PASSWORD, 'admin')
await mk('user-owner', 'Pemilik Ruko', e.OWNER_EMAIL || 'pemilik@ruqo.com', e.OWNER_PASSWORD, 'owner')
const [[{ n }]] = await c.query('SELECT COUNT(*) n FROM properties'), [[ow]] = await c.query("SELECT id FROM users WHERE id='user-owner'")
if (!n) {
  const F = ['Parkir luas', 'Listrik 24 jam', 'Keamanan 24 jam', 'Akses jalan utama', 'Air PDAM']
  const R = [['Ruko Golden Boulevard','BSD City','Jl. Pahlawan Seribu Blok B No. 12, BSD City',90,180,3,3,6600,18500000],['Ruko Scientia Square','Gading Serpong','Jl. Boulevard Gading Serpong Blok M5 No. 8',84,168,3,2,5500,16000000],['Ruko Alam Sutera Point','Alam Sutera','Jl. Jalur Sutera Barat No. 21, Alam Sutera',100,200,3,3,6600,21000000],['Ruko Pamulang Central','Pamulang','Jl. Raya Pamulang No. 45, Pamulang',72,120,2,2,3500,9500000],['Ruko Bintaro Jaya Plaza','Bintaro','Jl. Bintaro Utama Sektor 3A No. 7, Bintaro',96,192,3,3,6600,19000000],['Ruko Ciputat Raya','Ciputat','Jl. Ir. H. Juanda No. 90, Ciputat',60,90,2,1,3500,7500000],['Ruko Lippo Karawaci Walk','Karawaci','Jl. Boulevard Diponegoro No. 18, Karawaci',108,216,4,4,10600,24500000],['Ruko Serpong Utara','Serpong','Jl. Raya Serpong Km 7 No. 33, Serpong',80,160,3,2,5500,14000000]]
  for (const [i, [nm, location, address, landArea, buildingArea, floors, bathrooms, power, priceMonthly]] of R.entries()) {
    const code = 'RKO' + String(i + 1).padStart(3, '0')
    await c.query('INSERT INTO properties SET ?', [{ id: 'prop-' + code, code, ownerId: ow?.id || null, name: nm, location, address, landArea, buildingArea, floors, bathrooms, power, priceMonthly, status: code === 'RKO006' ? 'MAINTENANCE' : 'AVAILABLE', facilities: JSON.stringify(F.slice(0, 3 + (i % 3))), description: `${nm} berada di kawasan ${location} dengan akses mudah dan lingkungan komersial ramai.` }])
  }
}
console.log('Database siap:', name); await c.end()
