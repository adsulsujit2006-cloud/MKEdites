# MK Edits: Website and Admin Panel

A website that shows video and photo designs, with an admin panel to manage them.

- **Frontend:** React and Vite (`shadiedit/`)
- **Backend:** Node.js and Express (`backend/`)
- **Database:** MySQL (stores file URLs and details)
- **File storage:** Cloudinary (stores the videos and photos)

## Features

- Upload, edit and delete videos and photos
- Categories and sub-categories, 10 sizes and 15 shape styles
- Admin register with email OTP, login and forgot password
- Editable home page slider text and highlights
- WhatsApp order button and mobile-friendly layout

## Requirements

- Node.js 20.11 or newer
- MySQL, running
- A Cloudinary account with an unsigned upload preset
- A Gmail account with 2-Step Verification and an App Password

## Setup

### 1. Backend environment

Create `backend/.env`:

```dotenv
PORT=5000
DB_HOST=localhost
DB_USER=
DB_PASSWORD=
DB_NAME=mkedits
TOKEN_SECRET=replace-with-a-long-random-text
CLOUD_NAME=your-cloud-name

# only these emails can register (separate with commas)
ADMIN_EMAILS=you@example.com
SMTP_USER=you@gmail.com
SMTP_PASS=your-app-password
```

The cloud name and upload preset are also set in `shadiedit/src/utils/cloudinary.js`. The cloud name must match `CLOUD_NAME`.

### 2. Start the backend

```bash
cd backend
npm install
npm install nodemailer
npm start
```

The database and tables are created automatically.

### 3. Start the frontend (second terminal)

```bash
cd shadiedit
npm install
npm run dev
```

| Page | Address |
|---|---|
| Website | http://localhost:5173 |
| Admin | http://localhost:5173/admin |

### 4. Create the first admin

1. Open `/admin` and click **Create account**.
2. Use an email listed in `ADMIN_EMAILS`.
3. Enter the OTP sent to that email (check spam).
4. Log in.

## Project structure

```text
backend/
  server.js        starts the API
  db.js            MySQL connection and items table
  routes.js        login and design routes
  auth.js          login, token check, admins table
  authRouter.js    register and verify OTP
  forgot.js        forgot and reset password
  hero.js          slider text
shadiedit/src/
  App.jsx          website page and filters
  admin/           Admin.jsx, HeroEditor.jsx, admin.css
  components/      Header, Hero, VideoCard, Modal, Thumb
  data/            videos.js (categories), shapes.js
  utils/           cloudinary.js
```

## API routes

| Method | Route | Login needed |
|---|---|---|
| POST | /api/admin/register | No |
| POST | /api/admin/verify-otp | No |
| POST | /api/admin/login | No |
| POST | /api/admin/forgot-password | No |
| POST | /api/admin/reset-password | No |
| GET | /api/items | No |
| POST | /api/items | Yes |
| PUT | /api/items/:id | Yes |
| DELETE | /api/items/:id | Yes |
| GET | /api/hero | No |
| PUT | /api/hero | Yes |

Protected routes need the header `Authorization: Bearer <token>`. The token lasts 8 hours and is kept in the browser's Session Storage.

## Using the admin panel

- **Add a design:** choose type, category, price, size, shape and file, then click **Upload design**.
- **Slider text:** click **Edit slider text**, fill every field and click **Save slider text**.
- **Categories:** edit `shadiedit/src/data/videos.js`.

## Production

```bash
cd shadiedit
npm run build
cd ../backend
npm start
```

The backend then serves the website and admin on port 5000.

## Security

- Never upload `.env` to GitHub. Add `.env` and `node_modules` to `.gitignore`.
- Use a strong `TOKEN_SECRET`, and don't use the MySQL `root` account on a public server.
- Serve the live site over HTTPS.
- The unsigned Cloudinary preset is visible in the browser. Limit file types and size in Cloudinary.

## Troubleshooting

| Problem | Fix |
|---|---|
| `ENOENT package.json` | Run commands inside `backend` or `shadiedit` |
| `ECONNREFUSED` / `Access denied` | Start MySQL, check the login in `.env` |
| `Route not found` | Check `server.js` and restart the backend |
| `EADDRINUSE` | Close the old backend using port 5000 |
| `This email is not in ADMIN_EMAILS` | Add the email to `.env` and restart |
| `Email not sent` | Check `SMTP_USER` and the App Password |
| Vite `Failed to resolve import` | Create the missing file named in the error |

## Known limits

- Deleting a design does not delete the file from Cloudinary.
- Very large videos (about 100 MB or more) need chunked upload, which is not included.
