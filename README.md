# Vouch — Setup Guide

This guide will take you from zero to a live app your friends can use. No coding experience needed. Follow each step exactly.

---

## What You'll Set Up

1. **GitHub** — stores your code (free)
2. **Supabase** — your database and user accounts (free)
3. **Vercel** — hosts your website (free)

Total cost: **$0**
Total time: **~45 minutes**

---

## Step 1: Create a GitHub Account

1. Go to [github.com](https://github.com) and sign up (it's free)
2. Once logged in, click the **+** button in the top right → **New repository**
3. Name it `vouch-app`
4. Keep it set to **Public**
5. Click **Create repository**
6. You'll see instructions on the page — keep this tab open

---

## Step 2: Upload Your Code to GitHub

### Option A: Using the GitHub website (easiest)

1. On your new repository page, click **"uploading an existing file"** link
2. Drag ALL the files from your `vouch-app` folder onto the page
   - Make sure you include the `src/` folder, `supabase/` folder, `package.json`, `index.html`, `vite.config.js`, `vercel.json`
3. Click **Commit changes**

### Option B: Using the terminal (if comfortable)

```bash
cd vouch-app
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/vouch-app.git
git push -u origin main
```

---

## Step 3: Set Up Supabase (Your Database)

1. Go to [supabase.com](https://supabase.com) and sign up (free)
2. Click **New Project**
3. Name it `vouch`
4. Set a database password — **save this somewhere safe**
5. Choose the region closest to you
6. Click **Create new project** and wait ~2 minutes

### Create Your Database Tables

1. In your Supabase project, click **SQL Editor** in the left sidebar
2. Click **New query**
3. Open the file `supabase/schema.sql` from your project
4. Copy the ENTIRE contents and paste it into the SQL editor
5. Click **Run** (the play button)
6. You should see "Success. No rows returned" — that's correct!

### Get Your API Keys

1. In Supabase, go to **Settings** (gear icon) → **API**
2. Copy the **Project URL** — it looks like `https://abcdefgh.supabase.co`
3. Copy the **anon / public** key (the long string under "Project API keys")
4. Save both — you'll need them in Step 5

### Enable Email Auth

1. Go to **Authentication** → **Providers**
2. Make sure **Email** is enabled (it should be by default)
3. For testing, go to **Authentication** → **Settings**
4. Turn OFF "Confirm email" — this makes testing easier (turn it back on before sharing publicly)

---

## Step 4: Create Your First Invite Code

Since Vouch is invite-only, you need to create the first invite code manually.

1. In Supabase, go to **SQL Editor**
2. Run this query:

```sql
-- First, sign up through the app (Step 6), then come back here
-- and run this to create invite codes for yourself:
-- Replace YOUR_USER_ID with your actual user ID from the auth.users table

-- To find your user ID:
SELECT id, email FROM auth.users;

-- Then generate invites (replace the ID below):
SELECT generate_invites_for_user('paste-your-user-id-here');
```

Don't worry — the guide will remind you when to do this.

---

## Step 5: Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign up with your GitHub account
2. Click **Add New** → **Project**
3. Find `vouch-app` in your repository list and click **Import**
4. Under **Environment Variables**, add these two:

   | Name | Value |
   |------|-------|
   | `VITE_SUPABASE_URL` | Your Supabase Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Your Supabase anon key |

5. Click **Deploy**
6. Wait ~1 minute. Vercel will give you a URL like `vouch-app.vercel.app`

**That's your live app!** 🎉

---

## Step 6: First-Time Setup

1. Open your Vercel URL on your phone
2. Tap **Sign up** and create an account
3. You'll be asked to enter an invite code — but there are none yet!

### Bootstrap your first account:

Since you're the first user, temporarily disable the invite requirement:

1. Go to Supabase → **SQL Editor**
2. Run: `SELECT id, email FROM auth.users;`
3. Copy your user ID
4. Run: `SELECT generate_invites_for_user('your-user-id-here');`
5. Run: `SELECT invite_code FROM invites WHERE inviter_id = 'your-user-id-here';`
6. You'll see 3 invite codes — share these with your first 3 friends!

---

## Step 7: Add Your Custom Domain (Optional)

1. Buy a domain on [Namecheap](https://namecheap.com) (e.g., `vouch.dating` or `getvouch.app`)
2. In Vercel, go to your project → **Settings** → **Domains**
3. Add your domain
4. Follow Vercel's instructions to update your DNS settings

---

## Day-to-Day: How to Make Changes

### Editing the code:

1. Make changes to files in your `vouch-app` folder
2. Push to GitHub (upload updated files)
3. Vercel automatically redeploys — your live site updates in ~1 minute

### Monitoring users:

- **Supabase Dashboard** → **Authentication** to see who's signed up
- **Supabase Dashboard** → **Table Editor** to see profiles, recommendations, matches

### Common tasks:

- **See all users:** Table Editor → profiles
- **See recommendations:** Table Editor → recommendations
- **Create more invites for a user:** SQL Editor → `SELECT generate_invites_for_user('user-id');`

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Invalid invite code" on signup | Make sure you've generated invite codes (Step 6) |
| White screen after deploy | Check that environment variables are set in Vercel |
| Can't log in | In Supabase → Auth → Settings, make sure "Confirm email" is OFF for testing |
| Friends don't show up | Both users need to have signed up with invite codes from each other's circle |

---

## What This Version Includes

✅ User accounts (signup/login)
✅ Invite-only access (3 invite codes per user)
✅ Profile creation (name, bio, age, avatar, tags)
✅ Friend connections (automatic when someone uses your invite)
✅ Recommending people for friends with vouch notes
✅ Circle browsing (see people in your network)
✅ Profile detail with friend insights tab
✅ 8-question compatibility questionnaire
✅ Compatibility scores and breakdowns
✅ Mobile-first responsive design

## What You'd Add Next

- Push notifications (when you get a match or recommendation)
- Photo uploads (replace emoji avatars)
- Match reveal screen with real weekly match logic
- Chat/messaging between matched users
- "Not for me" feedback loop
- Friend request system beyond invite codes

---

## Need Help?

Come back to Claude and share any error messages you see. I can help debug!
