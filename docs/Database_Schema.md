# Database Schema

This document describes the MongoDB collections used by PPP.

---

## 1) users

Primary account and profile collection.

### Fields
- `name` — string, required
- `email` — string, required, unique, lowercase
- `phone` — string, optional, sparse
- `password` — string, optional for Google users, hidden from queries
- `googleId` — string, hidden from queries
- `isGoogleUser` — boolean, default `false`
- `college` — string
- `branch` — string
- `currentYear` — string
- `targetGradYear` — number
- `targetCompanies` — array of strings
- `targetDate` — date
- `learningLanguage` — string, default `English`
- `comfortLevel` — enum: `beginner | basic | intermediate | advanced`
- `dailyHours` — number, default `2`
- `isEmailVerified` — boolean, default `false`
- `emailVerifyToken` — string, hidden
- `emailVerifyExpires` — date, hidden
- `passwordResetToken` — string, hidden
- `passwordResetExpires` — date, hidden
- `accountStatus` — enum: `active | suspended`
- `adminNotes` — string
- `lastLoginAt` — date
- `onboardingComplete` — boolean
- `diagnosticComplete` — boolean
- `skillVector` — object with:
  - `dsa`
  - `aptitude`
  - `coreCS`
  - `oops`
  - `communication`
- `currentStage` — number, default `1`
- `streak` — number, default `0`
- `lastActiveDate` — date
- `streakFreezeAvailable` — number, default `1`
- `role` — enum: `user | admin`
- `theme` — enum: `light | dark`
- `isSenior` — boolean
- `isVerified` — boolean
- `company` — string
- `jobRole` — string
- `gradYear` — number
- `bio` — string
- `xp` — number, default `0`
- `blockedUsers` — array of user ObjectIds

### Important behaviors
- Password is hashed before save.
- `comparePassword()` compares candidate password.
- `toPublic()` returns safe user profile fields.
- `toCard()` returns a lighter public card view.

### Indexes
- `{ isSenior: 1, xp: -1 }`
- `{ company: 1 }`

---

## 2) test_results

Stores quiz/test outcomes for aptitude, subjects, interview, and AI interview modules.

### Fields
- `userId` — ObjectId ref `User`, required
- `module` — enum: `aptitude | subject | interview | ai_interview`
- `config` — object
  - `topicIds` — array of strings
  - `difficulty` — enum: `All | Easy | Medium | Hard`
- `totalQuestions` — number, required
- `correctCount` — number, required
- `score` — number, required, 0 to 100
- `totalTimeSec` — number
- `takenAt` — date, default now

### Indexes
- `{ userId: 1, module: 1, takenAt: -1 }`
- `{ userId: 1, score: -1 }`
- `{ "config.topicIds": 1 }`
- `{ module: 1, score: -1 }`

---

## 3) reviews

User review / feedback messages.

### Fields
- `userId` — ObjectId ref `User`, required
- `userName` — string, required
- `message` — string, required

### Indexes
- `{ createdAt: -1 }`
- `{ userId: 1, createdAt: -1 }`

---

## 4) support_tickets

Support/feedback tickets raised by users.

### Fields
- `userId` — ObjectId ref `User`
- `userName` — string, required
- `userEmail` — string, required, lowercase
- `category` — enum:
  - `bug_report`
  - `feature_request`
  - `general_feedback`
  - `account_issue`
  - `placement_guidance`
- `subject` — string, required
- `message` — string, required
- `status` — enum: `open | in_progress | resolved | rejected`
- `adminNotes` — string
- `replies` — embedded array of:
  - `message`
  - `sentAt`
  - `sentBy`
- `statusHistory` — embedded array of:
  - `status`
  - `changedAt`
  - `changedBy`

### Indexes
- `{ status: 1, createdAt: -1 }`
- `{ category: 1, createdAt: -1 }`
- `{ userEmail: 1 }`
- text index on `subject`, `message`, `userName`, `userEmail`

---

## 5) notifications

In-app notifications for users.

### Fields
- `userId` — ObjectId ref `User`, required
- `kind` — enum: `message | reply | like | system`
- `fromUserId` — ObjectId ref `User`
- `title` — string, required
- `body` — string
- `targetUrl` — string

### Indexes
- `{ userId: 1, createdAt: -1 }`

---

## 6) admin_notifications

Admin-created notification campaign records.

### Fields
- `title` — string, required
- `subject` — string, required
- `message` — string, required
- `recipientType` — enum: `all_users | active_users | specific_user`
- `recipientUserId` — ObjectId ref `User`
- `recipientCount` — number
- `status` — enum: `draft | sent | failed`
- `sentBy` — string, required
- `sentDate` — date
- `deliveryStatus` — string

### Indexes
- `{ createdAt: -1 }`
- `{ status: 1, createdAt: -1 }`
- `{ recipientType: 1, createdAt: -1 }`

---

## 7) admin_settings

Singleton system settings document.

### Fields
- `key` — string, unique, default `singleton`
- `general.platformName`
- `general.supportEmail`
- `general.contactEmail`
- `general.footerText`
- `notification.senderName`
- `notification.senderEmail`
- `notification.replyToEmail`
- `notification.emailFooter`
- `maintenance.enabled`
- `maintenance.message`

### Notes
- Used for platform name, support emails, notification sender identity, and maintenance mode content.

---

## 8) admin_history

Audit log for admin actions.

### Fields
- `adminId` — ObjectId ref `User`
- `adminEmail` — string, required
- `action` — string, required
- `module` — enum: `authentication | users | support | notifications | settings | general`
- `metadata` — mixed object

### Indexes
- `{ createdAt: -1 }`
- `{ adminId: 1, createdAt: -1 }`

---

## 9) conversations

Direct message conversation records.

### Fields
- `type` — string, default `dm`
- `participants` — array of User ObjectIds
- `lastMessageAt` — date, default now
- `hiddenFor` — array of User ObjectIds

### Indexes
- `{ participants: 1, lastMessageAt: -1 }`

---

## 10) messages

Chat messages inside a conversation.

### Fields
- `conversationId` — ObjectId ref `Conversation`, required
- `authorId` — ObjectId ref `User`, required
- `body` — string, required
- `readBy` — array of User ObjectIds
- `deletedFor` — array of User ObjectIds
- `deletedForEveryone` — boolean

### Notes
- Supports read tracking.
- Supports soft delete for one user.
- Supports unsend / delete-for-everyone inside the allowed window.

### Indexes
- `{ conversationId: 1, createdAt: 1 }`

---

## 11) interview_experiences

Community posts for interview experiences.

### Fields
- `userId` — ObjectId ref `User`, required
- `company` — string, required
- `role` — string, required
- `experienceText` — string, required
- `tags` — array of strings

### Indexes
- `{ createdAt: -1 }`
- `{ company: 1, createdAt: -1 }`
- `{ userId: 1, createdAt: -1 }`

---

## 12) quick_tips

Community quick-tip posts.

### Fields
- `userId` — ObjectId ref `User`, required
- `title` — string, required
- `tipContent` — string, required
- `category` — string

### Indexes
- `{ createdAt: -1 }`
- `{ userId: 1, createdAt: -1 }`

---

## Relationship summary

```mermaid
erDiagram
  USERS ||--o{ TEST_RESULTS : takes
  USERS ||--o{ REVIEWS : writes
  USERS ||--o{ SUPPORT_TICKETS : raises
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ ADMIN_HISTORY : acts_as_admin
  USERS ||--o{ INTERVIEW_EXPERIENCES : posts
  USERS ||--o{ QUICK_TIPS : posts
  USERS ||--o{ MESSAGES : writes
  CONVERSATIONS ||--o{ MESSAGES : contains
  CONVERSATIONS }o--o{ USERS : participants
  USERS ||--o{ ADMIN_NOTIFICATIONS : receives_campaigns
  USERS ||--o{ ADMIN_SETTINGS : configures
```
