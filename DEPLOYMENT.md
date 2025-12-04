# WorldCraft AI - Deployment Guide

This guide will walk you through deploying WorldCraft AI to production with Supabase and Stripe integration.

## Prerequisites

- [ ] Supabase account and project
- [ ] Stripe account (test and live mode)
- [ ] Vercel account (or preferred hosting platform)
- [ ] Gemini API key

---

## Step 1: Supabase Setup

### 1.1 Create Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Fill in project details and create

### 1.2 Run Database Migrations

1. Open SQL Editor in Supabase Dashboard
2. Copy the contents of `supabase/schema.sql`
3. Paste and execute the SQL
4. Verify tables are created: `users`, `payments`

### 1.3 Configure Authentication

1. Go to Authentication → Providers
2. Enable **Email** provider
3. Configure email templates (optional):
   - Customize magic link email template
   - Set your app URL as redirect URL

### 1.4 Get API Credentials

Go to Project Settings → API and copy:
- **Project URL**: `https://xxxxx.supabase.co`
- **Anon/Public Key**: `eyJhbGc...`
- **Service Role Key**: `eyJhbGc...` (keep this secret!)

---

## Step 2: Stripe Setup

### 2.1 Create Stripe Account

1. Sign up at [Stripe Dashboard](https://dashboard.stripe.com)
2. Complete account verification
3. Switch to **Test Mode** for development

### 2.2 Get API Keys

Go to Developers → API keys:
- **Publishable key**: `pk_test_...`
- **Secret key**: `sk_test_...`

### 2.3 Create Products and Prices

Go to Products → Add Product and create:

**Product 1: Starter Pack**
- Name: "10 Token Pack"
- Price: $20.00 (one-time)
- Copy Price ID: `price_xxxxx`

**Product 2: Pro Pack**
- Name: "50 Token Pack"
- Price: $80.00 (one-time)
- Copy Price ID: `price_xxxxx`

**Product 3: Unlimited**
- Name: "Unlimited Tokens"
- Price: $900.00 (monthly recurring)
- Copy Price ID: `price_xxxxx`

### 2.4 Configure Webhooks (After Deployment)

1. Go to Developers → Webhooks
2. Click "Add endpoint"
3. Endpoint URL: `https://your-domain.com/api/webhook`
4. Select events:
   - `checkout.session.completed`
   - `invoice.paid`
   - `customer.subscription.created`
   - `customer.subscription.deleted`
   - `customer.subscription.updated`
5. Copy **Webhook signing secret**: `whsec_...`

---

## Step 3: Environment Variables

### 3.1 Local Development

Create `.env.local` file in project root:

```env
# Supabase
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# Stripe (Test Mode)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price IDs
VITE_STRIPE_PRICE_STARTER=price_...
VITE_STRIPE_PRICE_PRO=price_...
VITE_STRIPE_PRICE_UNLIMITED=price_...

# Gemini AI
VITE_GEMINI_API_KEY=your_gemini_api_key

# App URL
VITE_APP_URL=http://localhost:5173
```

### 3.2 Production Environment

When deploying to Vercel, add these environment variables in:
**Project Settings → Environment Variables**

Use the same variables as above, but:
- Use **Live Mode** Stripe keys (`pk_live_...`, `sk_live_...`)
- Update `VITE_APP_URL` to your production domain
- Update webhook secret after configuring production webhook

---

## Step 4: Deploy to Vercel

### 4.1 Install Vercel CLI (Optional)

```bash
npm install -g vercel
```

### 4.2 Deploy via GitHub (Recommended)

1. Push your code to GitHub
2. Go to [Vercel Dashboard](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Configure:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
6. Add all environment variables from Step 3.2
7. Click "Deploy"

### 4.3 Deploy via CLI

```bash
# Login to Vercel
vercel login

# Deploy
vercel

# Deploy to production
vercel --prod
```

---

## Step 5: Post-Deployment Configuration

### 5.1 Update Stripe Webhook

1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://your-domain.vercel.app/api/webhook`
3. Select the same events as before
4. Copy the new webhook secret
5. Update `STRIPE_WEBHOOK_SECRET` in Vercel environment variables
6. Redeploy the application

### 5.2 Update Supabase Redirect URLs

1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Add your production URL to:
   - Site URL: `https://your-domain.vercel.app`
   - Redirect URLs: `https://your-domain.vercel.app/**`

### 5.3 Test the Integration

1. Visit your production URL
2. Sign up with email (check magic link)
3. Try generating a world (should deduct credits)
4. Click "Top Up" and test each pricing tier
5. Complete a test purchase
6. Verify credits are added
7. Check Supabase `payments` table for transaction record

---

## Step 6: Going Live

### 6.1 Switch Stripe to Live Mode

1. Complete Stripe account verification
2. Recreate products in Live Mode
3. Update environment variables with live keys
4. Update webhook endpoint in Live Mode
5. Redeploy

### 6.2 Production Checklist

- [ ] All environment variables set correctly
- [ ] Stripe webhook configured and tested
- [ ] Supabase RLS policies enabled
- [ ] Email templates customized
- [ ] Test complete payment flow
- [ ] Monitor Stripe Dashboard for payments
- [ ] Monitor Supabase logs for errors
- [ ] Set up error tracking (Sentry, LogRocket, etc.)

---

## Troubleshooting

### Credits not updating after payment

1. Check Stripe webhook logs in Dashboard
2. Verify webhook secret is correct
3. Check Vercel function logs
4. Ensure Supabase service role key is set

### Magic link not working

1. Check Supabase email settings
2. Verify redirect URLs are configured
3. Check spam folder
4. Test with different email provider

### API routes not working

1. Verify `vercel.json` is configured correctly
2. Check Vercel function logs
3. Ensure all environment variables are set
4. Redeploy after adding env vars

---

## Support

For issues:
- Supabase: [docs.supabase.com](https://docs.supabase.com)
- Stripe: [stripe.com/docs](https://stripe.com/docs)
- Vercel: [vercel.com/docs](https://vercel.com/docs)
