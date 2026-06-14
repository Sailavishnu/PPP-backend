# Deployment Guide

This project is designed for:
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

---

## 1. Database setup: MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. Create a database user.
3. Whitelist your IP or allow access from anywhere during testing.
4. Copy the connection string.
5. Set `MONGO_URI` in the backend environment variables.

Example:
```env
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/PPP
```

---

## 2. Backend deployment: Render

### Service type
Use **Web Service**.

### Build command
```bash
npm install
```

### Start command
```bash
node server.js
```

### Required environment variables
```env
MONGO_URI=
PORT=5000
JWT_SECRET=
JWT_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=
GROQ_API_KEY=

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

CLIENT_URL=https://your-vercel-app.vercel.app

ADMIN_EMAIL=
ADMIN_PASSWORD=
ADMIN_PASSWORD_HASH=
ADMIN_JWT_SECRET=
ADMIN_JWT_EXPIRES_IN=8h

NODE_ENV=production
SKIP_EMAIL_VERIFY=false
```

### Important settings
- Make sure `CLIENT_URL` points to your Vercel frontend.
- Use `NODE_ENV=production`.
- Keep all secrets in Render environment variables only.
- If cookies are failing, confirm `sameSite` and `secure` behavior in production.

### Common backend problems
- Wrong `MONGO_URI`
- Missing `JWT_SECRET`
- Missing `GROQ_API_KEY`
- SMTP not configured
- CORS blocked because `CLIENT_URL` is wrong
- Admin login unavailable because admin env values are missing

---

## 3. Frontend deployment: Vercel

### Build command
```bash
npm install && npm run build
```

### Output directory
```bash
dist
```

### Required environment variables
```env
VITE_API_URL=https://your-render-backend.onrender.com/api
VITE_ADMIN_API_URL=https://your-render-backend.onrender.com/api/admin
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

### Important settings
- Set the backend URLs to the Render domain.
- Make sure `withCredentials: true` remains enabled in Axios.
- Rebuild after changing environment variables.

---

## 4. CORS and cookies

The backend uses cookie-based auth, so production settings must match:

- frontend URL in `CLIENT_URL`
- `credentials: true` in CORS
- secure cookie settings in production
- HTTPS on both frontend and backend

If cookies do not persist:
1. Check the deployed frontend URL.
2. Check backend CORS origin.
3. Check browser cookie settings.
4. Verify that requests are sent with credentials.

---

## 5. Deployment checklist

- [ ] MongoDB Atlas cluster created
- [ ] Backend env variables added on Render
- [ ] Frontend env variables added on Vercel
- [ ] Backend health endpoint works
- [ ] Student login works
- [ ] Admin login works
- [ ] Google login works
- [ ] Forgot/reset password works
- [ ] Chat works
- [ ] AI routes work
- [ ] Notifications load correctly
- [ ] Support ticket creation works
- [ ] CORS verified in production
- [ ] Cookies verified in production
- [ ] Screenshots captured for README
