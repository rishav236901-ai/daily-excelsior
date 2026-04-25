# Deployment Guide - Daily Excelsior Proofing System

## Overview
Deploy backend to **Render** and frontend to **Netlify**.

---

## Step 1: Deploy Backend to Render

### Option A: Using Render Dashboard (Recommended)

1. **Create GitHub Repository**
   ```bash
   # Push your code to GitHub first
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/daily-excelsior.git
   git push -u origin main
   ```

2. **Go to Render.com**
   - Sign up/login at https://render.com
   - Click "New" → "Web Service"
   - Connect your GitHub repository

3. **Configure Web Service:**
   - **Name**: `daily-excelsior-backend`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm run render-start` (or `bash render-start.sh`)
   - **Plan**: Free

4. **Set Environment Variables:**
   ```
   NODE_ENV=production
   PORT=10000
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   MAX_FILE_SIZE=100
   TEMP_DIR=/tmp/temp
   UPLOADS_DIR=/tmp/uploads
   ```

5. **Add Disk (for file uploads):**
   - Name: `uploads`
   - Mount Path: `/tmp/uploads`
   - Size: 1 GB

6. **Click "Create Web Service"**

7. **Copy the deployed URL** (e.g., `https://daily-excelsior-backend.onrender.com`)

---

## Step 2: Update Frontend API URL

1. **Edit** `@/Users/rishavthappa/Daily excelsior proofing/client/src/config/api.ts`

2. **Replace the placeholder URL:**
   ```typescript
   export const API_BASE_URL = 'https://daily-excelsior-backend.onrender.com/api';
   // Replace with your actual Render URL + /api
   ```

3. **Save the file**

---

## Step 3: Deploy Frontend to Netlify

### Option A: Using Netlify CLI

```bash
# 1. Build the client
cd client
npm install
npm run build
cd ..

# 2. Install Netlify CLI if not already installed
npm install -g netlify-cli

# 3. Login to Netlify
netlify login

# 4. Initialize and deploy
netlify init
# Follow prompts, choose "Create & configure a new site"

# 5. Deploy
netlify deploy --prod --dir=client/dist
```

### Option B: Using Netlify Drop (Easiest)

1. **Build the frontend:**
   ```bash
   cd client
   npm install
   npm run build
   ```

2. **Go to https://app.netlify.com/drop**

3. **Drag and drop** the `client/dist` folder

4. **Your site is live instantly!** 🎉

5. **(Optional) Set custom domain:**
   - Go to Site Settings → Domain Management
   - Add your custom domain or use the free Netlify subdomain

### Option C: Connect Git Repository (Auto-deploy)

1. **Push code to GitHub** (if not done already)

2. **Go to https://app.netlify.com/**

3. **Click "Add new site" → "Import an existing project"**

4. **Connect GitHub repository**

5. **Configure build settings:**
   - **Base directory**: (leave empty or `/`)
   - **Build command**: `cd client && npm install && npm run build`
   - **Publish directory**: `client/dist`

6. **Click "Deploy site"**

---

## Step 4: Enable CORS on Backend

Your backend needs to accept requests from your Netlify frontend.

**Check** `@/Users/rishavthappa/Daily excelsior proofing/server/index.ts` - the CORS config should already allow all origins in production:

```typescript
app.use(cors({
  origin: true, // Allows all origins
  credentials: true
}));
```

If you want to restrict to your Netlify domain:
```typescript
app.use(cors({
  origin: ['https://your-netlify-site.netlify.app', 'http://localhost:5173'],
  credentials: true
}));
```

---

## Step 5: Verify Deployment

### Test Backend:
```bash
curl https://daily-excelsior-backend.onrender.com/api/health
```
Should return: `{"status":"ok","timestamp":"..."}`

### Test Frontend:
1. Open your Netlify URL
2. Go to Settings page
3. Add your Gemini API key
4. Try uploading a PDF

---

## Deployment Files Reference

| File | Purpose |
|------|---------|
| `render.yaml` | Render service configuration |
| `render-start.sh` | Render startup script |
| `netlify.toml` | Netlify build configuration |
| `client/src/config/api.ts` | API URL configuration |

---

## Troubleshooting

### Backend Issues:
- **Build fails**: Check that all dependencies are in `package.json`
- **Port errors**: Render uses dynamic ports, use `process.env.PORT`
- **File uploads fail**: Ensure disk is mounted at `/tmp/uploads`
- **CORS errors**: Check CORS middleware is configured

### Frontend Issues:
- **API 404 errors**: Check `API_BASE_URL` matches your backend URL
- **Build fails**: Run `npm run lint` to check for TypeScript errors
- **Blank page**: Check browser console for errors

### Common Mistakes:
1. ❌ Forgetting to update `API_BASE_URL` after deploying backend
2. ❌ Not setting `GEMINI_API_KEY` in Render environment variables
3. ❌ Wrong build command in Netlify (should be `cd client && npm run build`)
4. ❌ Wrong publish directory (should be `client/dist`)

---

## Free Tier Limits

### Render (Free):
- Web services spin down after 15 min of inactivity
- First request after spin-down takes ~30 seconds
- 750 hours/month
- 512 MB RAM

### Netlify (Free):
- 100 GB bandwidth/month
- 300 build minutes/month
- Unlimited sites

---

**Copyright Rishav Thappa** - Your app will be live at two URLs:
- **Frontend**: `https://your-site.netlify.app`
- **Backend**: `https://daily-excelsior-backend.onrender.com`
