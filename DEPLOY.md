# Deploying Bake Manager to Netlify + Supabase

## Prerequisites
- A [Supabase](https://supabase.com) project
- A [Netlify](https://netlify.com) account
- Node.js 20+ and pnpm installed locally

## Step 1: Get your Supabase connection string

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Open your project → **Project Settings** → **Database**
3. Under **Connection string**, select **URI** tab
4. Copy the connection string (use the **Transaction** pooler, port 6543)
5. Replace `[YOUR-PASSWORD]` with your database password

It should look like:
```
postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
```

## Step 2: Push database schema to Supabase

Run this from the project root (replace the URL with your actual connection string):

```bash
DATABASE_URL="your-supabase-connection-string" pnpm --filter @workspace/db run push
```

This creates all the required tables in your Supabase database.

## Step 3: Deploy to Netlify

### Option A: Deploy via Netlify CLI

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Initialize the site
netlify init

# Set environment variables
netlify env:set DATABASE_URL "your-supabase-connection-string"
netlify env:set SESSION_SECRET "$(openssl rand -hex 32)"

# Deploy
netlify deploy --prod
```

### Option B: Deploy via Netlify Dashboard

1. Push your code to GitHub
2. Go to [Netlify Dashboard](https://app.netlify.com) → **Add new site** → **Import an existing project**
3. Connect your GitHub repo
4. Build settings are auto-detected from `netlify.toml`:
   - **Build command**: `bash scripts/build-netlify.sh`
   - **Publish directory**: `artifacts/bake-manager/dist/public`
5. Under **Environment variables**, add:
   - `DATABASE_URL` = your Supabase connection string
   - `SESSION_SECRET` = a random secret (run `openssl rand -hex 32` to generate)
6. Click **Deploy**

## Step 4: Verify

Visit your Netlify URL. You should see the login page. Create an account and start managing your bakery!

## Architecture

- **Frontend**: React + Vite → static files served by Netlify CDN
- **Backend**: Express wrapped with `serverless-http` → runs as a Netlify Function
- **Database**: Supabase PostgreSQL via Drizzle ORM
- **Auth**: Custom username/password with bcrypt hashing and DB-backed sessions

## Note on File Storage

The app's file upload feature uses Replit's Object Storage, which won't work on Netlify.
To handle file uploads on Netlify, you can:
- Use Supabase Storage (recommended)
- Use Cloudinary or AWS S3
- Remove the storage routes if not needed

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Supabase PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Random secret for cookie signing |
