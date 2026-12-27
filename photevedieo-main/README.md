# MkEdits: website + admin panel

Needs Node 20.11+ and a running MySQL (root / root). The database and table are created automatically.

    cd backend && npm install && npm start          # terminal 1
    cd shadiedit && npm install && npm run dev      # terminal 2

- Website: http://localhost:5173
- Admin:   http://localhost:5173/admin  (password: admin123, change it in backend/.env)

Live server: `npm run build` in shadiedit, then `npm start` in backend; open port 5000.

| Method | Route | Login needed |
|---|---|---|
| POST | /api/admin/login | no |
| GET | /api/items | no |
| POST | /api/items | yes |
| PUT | /api/items/:id | yes |
| DELETE | /api/items/:id | yes |
