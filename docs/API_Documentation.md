# API Documentation

Base URL:
- Local: `http://localhost:5000/api`
- Production: use the deployed backend URL

Authentication:
- Student routes use the `ppp_token` HTTP-only cookie.
- Admin routes use a separate admin auth cookie managed by the backend.
- Most protected routes require `withCredentials: true` on the client.

---

## Auth Routes

### POST `/auth/signup`
Create a student account.

**Auth:** Public

**Body**
```json
{
  "name": "Vishnu",
  "email": "vishnu@example.com",
  "phone": "9876543210",
  "password": "password123",
  "college": "ABC College",
  "branch": "CSE",
  "currentYear": "2nd",
  "targetGradYear": 2027
}
```

**Notes**
- Phone is normalized to a 10-digit Indian mobile number.
- Email verification may be skipped in local/dev mode.

### POST `/auth/login`
Login with email and password.

**Auth:** Public

### POST `/auth/google`
Login with Google credential or access token.

**Auth:** Public

### POST `/auth/forgot-password`
Request password reset email.

**Auth:** Public

### POST `/auth/reset-password/:token`
Reset password using a reset token.

**Auth:** Public

### POST `/auth/logout`
Clear student auth cookie.

**Auth:** Public

### GET `/auth/me`
Return the current authenticated student profile.

**Auth:** Protected

### PUT `/auth/onboarding`
Save onboarding answers and profile completion data.

**Auth:** Protected

### PUT `/auth/profile`
Update editable profile fields.

**Auth:** Protected

### PUT `/auth/change-password`
Change password for the current user.

**Auth:** Protected

### DELETE `/auth/delete-account`
Delete the current user account.

**Auth:** Protected

---

## Dashboard Routes

### GET `/dashboard`
Return dashboard metrics, recent activity, and platform overview.

**Auth:** Protected

**Returns**
- module progress
- streak / XP / stage-style dashboard data
- recent activity summary

---

## Results Routes

### GET `/results/history`
Return test result history for the current user.

**Auth:** Protected

### POST `/results/:module`
Save a test result for one module.

**Auth:** Protected

**Path params**
- `module`: `aptitude | subject | interview | ai_interview`

**Body**
```json
{
  "config": {
    "topicIds": ["arrays", "strings"],
    "difficulty": "Medium"
  },
  "totalQuestions": 10,
  "correctCount": 8,
  "score": 80,
  "totalTimeSec": 420
}
```

### GET `/results/:module`
List saved results for a module.

**Auth:** Protected

### GET `/results/:module/:id`
Get a single result by module and id.

**Auth:** Protected

---

## Community Routes

### GET `/community/experiences`
List interview experiences.

**Auth:** Protected

### POST `/community/experiences`
Create an interview experience post.

**Auth:** Protected

**Body**
```json
{
  "company": "TCS",
  "role": "SDE",
  "experienceText": "Shared my interview round details ...",
  "tags": ["aptitude", "technical"]
}
```

### GET `/community/tips`
List quick tips.

**Auth:** Protected

### POST `/community/tips`
Create a quick tip post.

**Auth:** Protected

---

## Chat Routes

### GET `/chat/conversations`
List conversations visible to the authenticated user.

**Auth:** Protected

### POST `/chat/conversations/dm`
Start a direct message conversation.

**Auth:** Protected

**Body**
```json
{ "peerId": "64b7f0a2c8d2d1a2d2e1f111" }
```

### POST `/chat/clear-all`
Clear conversation state for the current user.

**Auth:** Protected

### DELETE `/chat/conversations/:id`
Hide a conversation for the current user.

**Auth:** Protected

### GET `/chat/conversations/:id/messages`
Fetch messages in a conversation.

**Auth:** Protected

### POST `/chat/conversations/:id/messages`
Send a message.

**Auth:** Protected

**Body**
```json
{ "body": "Hello!" }
```

### DELETE `/chat/conversations/:id/messages/:msgId`
Delete a message.

**Auth:** Protected

**Query**
- `scope=me|everyone`

### POST `/chat/conversations/:id/read`
Mark conversation messages as read.

**Auth:** Protected

### GET `/chat/conversations/:id/export`
Export a conversation's chat history.

**Auth:** Protected

---

## Users Routes

### GET `/users`
List members for the current user.

**Auth:** Protected

**Query**
- `role=senior|peer`

### GET `/users/blocked`
List blocked users.

**Auth:** Protected

### POST `/users/unblock-many`
Unblock multiple users.

**Auth:** Protected

**Body**
```json
{ "ids": ["64b7f0a2c8d2d1a2d2e1f111"] }
```

### GET `/users/:id`
Get a single user card/profile.

**Auth:** Protected

### POST `/users/:id/block`
Block a user.

**Auth:** Protected

### POST `/users/:id/unblock`
Unblock a user.

**Auth:** Protected

---

## Notifications Routes

### GET `/notifications`
List notifications for the current user.

**Auth:** Protected

### POST `/notifications/read-all`
Mark all notifications as read.

**Auth:** Protected

### POST `/notifications/read-by-target`
Mark notifications by target URL.

**Auth:** Protected

**Body**
```json
{ "targetUrl": "/app/messages?chat=..." }
```

### POST `/notifications/:id/read`
Mark one notification as read.

**Auth:** Protected

---

## AI Routes

### POST `/ai/interview/start`
Start an AI interview session.

**Auth:** Protected

**Body**
```json
{ "mode": "Technical", "company": "Amazon" }
```

### POST `/ai/interview/answer`
Submit an AI interview answer and get the next question/score feedback.

**Auth:** Protected

**Body**
```json
{
  "mode": "Technical",
  "company": "Amazon",
  "currentAnswer": "My answer...",
  "turns": [
    { "question": "Tell me about yourself", "answer": "..." }
  ]
}
```

### POST `/ai/resume/analyze`
Analyze resume text against a rule score.

**Auth:** Protected

**Body**
```json
{
  "resumeText": "resume contents...",
  "ruleScore": 72
}
```

### POST `/ai/resume/jd-match`
Compare resume text with a job description.

**Auth:** Protected

### POST `/ai/resume/rewrite`
Return AI-based rewrite suggestions for a resume.

**Auth:** Protected

---

## Admin Auth Routes

### POST `/admin/auth/login`
Admin login.

**Auth:** Public

**Body**
```json
{
  "email": "admin@example.com",
  "password": "admin-password"
}
```

### POST `/admin/auth/logout`
Admin logout.

**Auth:** Public

### GET `/admin/auth/session`
Check admin session state.

**Auth:** Public

---

## Admin Routes

All admin routes require admin authentication and authorization.

### GET `/admin/dashboard`
Admin dashboard metrics and recent activity.

### GET `/admin/analytics`
Analytics summary.

### GET `/admin/users`
List users with pagination/search/status filters.

**Query**
- `page`
- `limit`
- `search`
- `status`

### GET `/admin/users/:id`
Fetch one user with admin detail view.

### PATCH `/admin/users/:id/suspend`
Suspend a user.

### PATCH `/admin/users/:id/reactivate`
Reactivate a suspended user.

### PATCH `/admin/users/:id/notes`
Update admin notes for a user.

**Body**
```json
{ "notes": "Needs follow-up." }
```

### GET `/admin/support`
List support tickets.

### GET `/admin/support/:id`
Get a specific support ticket.

### PATCH `/admin/support/:id`
Update ticket status and admin notes.

**Body**
```json
{
  "status": "in_progress",
  "adminNotes": "Investigating the issue."
}
```

### POST `/admin/support/:id/reply`
Reply to a support ticket.

**Body**
```json
{
  "message": "We are looking into this.",
  "status": "in_progress"
}
```

### GET `/admin/notifications`
List admin notification drafts/sent items.

### GET `/admin/notifications/:id`
Get one admin notification record.

### POST `/admin/notifications/draft`
Save a notification draft.

### POST `/admin/notifications/send`
Create and send a notification campaign.

### GET `/admin/settings`
Fetch system settings.

### PUT `/admin/settings/general`
Update general settings.

### PUT `/admin/settings/notification`
Update notification/email settings.

### PUT `/admin/settings/maintenance`
Update maintenance mode settings.

### POST `/admin/settings/reset`
Reset settings to defaults.

### GET `/admin/history`
List admin action history.

---

## Reviews Routes

### GET `/reviews`
List reviews.

**Auth:** Public

### POST `/reviews`
Create a review.

**Auth:** Protected

**Body**
```json
{ "message": "Great platform." }
```

---

## Support Routes

### GET `/support`
List current user's support tickets.

**Auth:** Protected

### POST `/support`
Create a support ticket.

**Auth:** Protected

**Body**
```json
{
  "category": "bug_report",
  "subject": "Login issue",
  "message": "I am unable to login with Google."
}
```

---

## Common responses

Most endpoints use JSON responses with patterns like:
- `200 OK` for success
- `201 Created` for new records
- `400 Bad Request` for validation issues
- `401 Unauthorized` for auth failures
- `403 Forbidden` for role-based access failures
- `404 Not Found` for missing records
- `500 Internal Server Error` for server-side errors
