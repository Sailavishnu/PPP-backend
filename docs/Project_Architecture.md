# Project Architecture

## High-level view

PPP is split into a React frontend and an Express/MongoDB backend.

```mermaid
flowchart LR
  U[Student / Admin] --> F[React Frontend]
  F -->|REST + cookies| B[Express API]
  B --> M[(MongoDB)]
  B --> G[Groq AI]
  B --> O[Google OAuth]
  B --> S[SMTP Email Service]
```

---

## Frontend architecture

### Main layers
- `pages/` — route-level screens
- `components/` — reusable UI blocks
- `services/` — API wrappers built on Axios
- `store/` — Zustand state slices
- `admin/` — separate admin application, auth context, layout, pages, and services
- `lib/` — AI helper utilities and resume-processing helpers
- `data/` — static mock/resource data

### Flow
1. User opens the app.
2. Route guards check auth state from Zustand.
3. Pages call the service layer.
4. Axios sends credentials with requests.
5. Responses update store state.
6. UI rerenders.

```mermaid
flowchart TD
  A[Route] --> B[Page]
  B --> C[Service]
  C --> D[Axios API]
  D --> E[Backend]
  E --> C
  C --> F[Zustand Store]
  F --> B
```

---

## Backend architecture

### Main layers
- `routes/` — endpoint definitions
- `controllers/` — request handlers
- `middleware/` — auth, validation, rate limit, origin and maintenance guards
- `schemas/` — Joi validation rules
- `models/` — Mongoose collections
- `services/` — email, admin, audit, activity, XP, and utility logic

### Flow
1. Request hits Express route.
2. Middleware validates origin, auth, and payload.
3. Controller calls service/model logic.
4. Mongoose reads/writes MongoDB.
5. Response returns JSON to frontend.

```mermaid
flowchart TD
  A[HTTP Request] --> B[Route]
  B --> C[Middleware]
  C --> D[Controller]
  D --> E[Service]
  E --> F[(MongoDB)]
  F --> D
  D --> G[JSON Response]
```

---

## Authentication flow

### Student auth
- Signup or login creates a JWT.
- Token is stored in the `ppp_token` HTTP-only cookie.
- Frontend uses `withCredentials: true`.
- Protected routes call `auth` middleware.

### Admin auth
- Admin login uses separate admin auth endpoints.
- Admin token is stored in a separate cookie.
- Admin middleware protects `/api/admin/*`.

```mermaid
sequenceDiagram
  participant UI as Frontend
  participant API as Express
  participant DB as MongoDB

  UI->>API: POST /api/auth/login
  API->>DB: Verify user
  DB-->>API: User record
  API-->>UI: Set httpOnly cookie + JSON

  UI->>API: GET protected route with cookie
  API->>DB: Read current user
  DB-->>API: User data
  API-->>UI: Protected response
```

---

## AI module flow

AI features use Groq through backend routes.

### AI interview
- Frontend sends mode + company + turns.
- Backend builds interview prompt.
- Groq returns the next question / assessment.
- Response goes back to the UI.

### Resume analysis
- Frontend sends raw resume text.
- Backend evaluates text with rule score or JD matching input.
- Groq returns structured feedback.

```mermaid
flowchart TD
  A[AI UI] --> B[Backend AI Route]
  B --> C[Prompt Builder]
  C --> D[Groq API]
  D --> E[Parsed AI Response]
  E --> A
```

---

## Chat module flow

- Conversations store participants and unread state.
- Messages store body, author, read state, and deletion state.
- Export endpoint generates downloadable chat history.
- Read endpoint marks messages as seen.

```mermaid
flowchart TD
  U1[User A] --> C[Conversation]
  U2[User B] --> C
  C --> M[Messages]
  M --> N[Notifications]
```

---

## Notification flow

- User notifications are stored in `notifications`.
- Admin notification campaigns are stored in `admin_notifications`.
- Frontend fetches notifications and marks them as read or read-by-target.
- Admin panel can draft, send, and track notification campaigns.

---

## Admin flow

- Admin logs in from `/admin/login`.
- Admin layout loads dashboard, analytics, users, support, requests, content, notifications, and settings pages.
- Backend admin routes enforce authentication and authorization.
- Admin actions are written to `admin_history`.

```mermaid
flowchart TD
  A[Admin Login] --> B[Admin Session]
  B --> C[Admin Dashboard]
  C --> D[Users]
  C --> E[Support]
  C --> F[Notifications]
  C --> G[Settings]
  C --> H[History Log]
```
