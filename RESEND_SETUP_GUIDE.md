# 📧 Resend Email Setup Guide

## ✅ **Installation Complete!**

Resend has been integrated into your backend. Now you need to get your API key.

---

## 🚀 **Step-by-Step Setup (5 minutes)**

### **1. Create Free Resend Account**

Go to: **https://resend.com**

- Click "Sign Up" (top right)
- Use your GitHub account or email
- **No credit card required** for free tier!

---

### **2. Get Your API Key**

After signing up:

1. You'll be redirected to the dashboard
2. Click **"API Keys"** in the left sidebar
3. Click **"Create API Key"**
4. Give it a name: `PPP Production`
5. Click **"Create"**
6. **Copy the API key** (starts with `re_...`)

⚠️ **Important:** Copy it now! You won't be able to see it again.

---

### **3. Add to Your .env File**

Open: `d:\PPP root\Backend\.env`

Add these lines:

```env
# Resend Email Service
RESEND_API_KEY=re_YourActualAPIKeyHere
RESEND_FROM=PPP <onboarding@resend.dev>
```

**Example:**
```env
RESEND_API_KEY=re_123abc456def789ghi
RESEND_FROM=PPP <onboarding@resend.dev>
```

---

### **4. Restart Your Backend Server**

```bash
# Stop the server (Ctrl+C)
# Then start again:
node server.js
```

You should see:
```
✅ Resend email service initialized successfully
📧 Sending from: PPP <onboarding@resend.dev>
```

---

## 📊 **Free Tier Limits**

✅ **3,000 emails per month** (more than enough!)  
✅ **100 emails per day**  
✅ **No credit card required**  
✅ **Free forever**  

---

## 🎯 **Testing Your Setup**

### **Test 1: Register New User**

1. Go to: http://localhost:5173/
2. Click "Get Started"
3. Switch to "Email" tab
4. Create account with **your real email**
5. Check inbox for verification email

✅ **If you receive the email: SUCCESS!**

---

### **Test 2: Password Reset**

1. Click "Forgot Password"
2. Enter email
3. Check inbox for OTP

✅ **If you receive OTP: SUCCESS!**

---

## 🔧 **Troubleshooting**

### **Issue: "RESEND_API_KEY is not configured"**

**Solution:** Check your `.env` file:
- Make sure the line starts with `RESEND_API_KEY=` (no spaces)
- API key should start with `re_`
- Restart server after adding

---

### **Issue: Emails not arriving**

**Check 1: Spam Folder**
- Resend emails might go to spam initially
- Mark as "Not Spam"

**Check 2: API Key Valid**
- Go to https://resend.com/api-keys
- Verify your key is active
- Create new key if needed

**Check 3: Console Logs**
- Look for: `📧 Email sent via Resend to email@example.com: xxx`
- If you see this, email was sent successfully

---

### **Issue: "Email send failed"**

**Check:** Server logs for detailed error message

**Common causes:**
- Invalid API key
- Rate limit exceeded (100/day)
- Invalid "from" email format

---

## 🌟 **Upgrade to Custom Domain (Optional)**

For better deliverability, use your own domain:

### **1. Add Domain to Resend**

1. Go to: https://resend.com/domains
2. Click "Add Domain"
3. Enter your domain: `yourdomain.com`
4. Add DNS records (Resend shows you exactly what to add)

### **2. Update .env**

```env
RESEND_FROM=PPP <noreply@yourdomain.com>
```

### **Benefits:**
- ✅ Better deliverability
- ✅ Professional appearance
- ✅ Higher trust from email providers
- ✅ Less likely to go to spam

---

## 📈 **Production Checklist**

Before deploying to production:

- [ ] Added `RESEND_API_KEY` to production environment variables
- [ ] Updated `RESEND_FROM` with custom domain (optional)
- [ ] Tested email delivery in production
- [ ] Emails arrive in inbox (not spam)
- [ ] Email templates look good on mobile

---

## 💡 **Why Resend is Better Than SMTP**

| Feature | Resend | Traditional SMTP |
|---------|--------|------------------|
| Setup Time | 5 minutes | 30+ minutes |
| Reliability | 99.9% uptime | Variable |
| Deliverability | Excellent | Often goes to spam |
| Free Tier | 3,000/month | Usually limited |
| Production Ready | ✅ Yes | ⚠️ Depends |
| Analytics | ✅ Built-in | ❌ No |
| Webhooks | ✅ Available | ❌ No |

---

## 🔗 **Useful Links**

- **Dashboard:** https://resend.com/overview
- **API Keys:** https://resend.com/api-keys
- **Domains:** https://resend.com/domains
- **Docs:** https://resend.com/docs
- **Status:** https://resend.com/status

---

## 🎉 **You're All Set!**

Once you add your `RESEND_API_KEY` to `.env` and restart the server, your email system will work **flawlessly** in both development and production!

No more email delivery issues! 🚀

---

**Need Help?**  
Check server logs or Resend dashboard for detailed delivery information.

**Last Updated:** December 5, 2026
