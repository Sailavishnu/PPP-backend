# ⚙️ PPP — Backend API

> The Node.js/Express backend for the Placement Preparation Platform (PPP), powering the REST API, AI integrations, and real-time features.

## 🛠 Tech Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express 5
- **Database**: MongoDB (Mongoose)
- **Authentication**: JWT, Google OAuth 2.0
- **AI Integration**: Groq API
- **Email Delivery**: Nodemailer
- **Security**: Helmet, express-rate-limit, CORS, express-validator

## 📁 Folder Structure

```
src/
├── config/         # Database and third-party configuration
├── controllers/    # Request handlers containing business logic
├── middleware/     # Auth, error handling, and validation middleware
├── models/         # Mongoose database schemas
├── routes/         # Express router definitions
└── utils/          # Helpers for JWT, email formatting, AI prompts
server.js           # Application entry point
```

## 🚀 Setup & Installation

### Prerequisites
- Node.js (v18+)
- MongoDB instance (local or Atlas)
- Groq API Key
- Google OAuth Client ID & Secret

### Installation
1. Navigate to the backend directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` based on `.env.example` and populate your secrets.
4. Start the server:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## 🔐 Environment Variables

Key variables required in `.env`:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GROQ_API_KEY=your_groq_api_key
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email
SMTP_PASS=your_password
CLIENT_URL=http://localhost:5173
```

## 🛡 Security & Best Practices
- **Password Hashing**: bcryptjs
- **Rate Limiting**: Applied to login and API endpoints to prevent brute-force attacks.
- **Validation**: express-validator ensures clean incoming data.
- **Stateless Auth**: JWT-based session management.
