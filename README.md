# RUQO – Ruko Rental Management System
Peran: admin, pemilik ruko, penyewa. Frontend React/Vite, backend Express + MySQL/MariaDB, pembayaran Midtrans.

## Backend
cd server && npm install && copy .env.example .env   (isi DB_*, JWT_SECRET, ADMIN_PASSWORD, OWNER_PASSWORD, MIDTRANS_SERVER_KEY)
npm run db:init   (buat database/tabel/akun awal; aman diulang, sekaligus migrasi DB lama)
npm run dev       (API di http://localhost:3000)
Akun tambahan: node createUser.js email@x.com "Nama" owner|tenant|admin passwordKuat123

## Frontend
npm install && npm run dev   (http://localhost:5173)
