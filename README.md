# WorldCraft AI 🌍✨

Transform text into immersive 4K 3D experiences powered by Gemini Veo.

## Features

- 🎨 **AI-Powered World Generation** - Create stunning 3D worlds from text prompts
- 🔐 **Secure Authentication** - Magic link authentication via Supabase
- 💳 **Flexible Pricing** - Three pricing tiers to suit your needs
- ⚡ **Real-time Credits** - Track your usage with live credit updates
- 🌟 **Premium UI** - Modern, glassmorphic design with smooth animations
- 🆓 **Free AI Access** - Powered by Puter.js - no API keys required!

## Pricing Tiers

- **Starter Pack**: 10 tokens for $20
- **Pro Pack**: 50 tokens for $80 (Most Popular)
- **Unlimited**: Unlimited tokens for $900/month

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **3D Rendering**: Three.js, React Three Fiber
- **AI**: Puter.js (Free Gemini & GPT access - no API keys!)
- **Authentication**: Supabase Auth (Magic Links)
- **Database**: Supabase (PostgreSQL)
- **Payments**: Stripe
- **Deployment**: Vercel

## Quick Start

### Prerequisites

- Node.js 18+
- Supabase account
- Stripe account
- **No AI API keys needed!** ✨

### Installation

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Add your credentials to .env.local
# See .env.example for required variables

# Run development server
npm run dev
```

Visit `http://localhost:5173` to see the app.

## Project Structure

```
worldcraft-ai/
├── api/                    # Serverless API routes
│   ├── checkout.ts        # Stripe checkout session
│   └── webhook.ts         # Stripe webhook handler
├── components/            # React components
│   ├── PricingModal.tsx  # Pricing tiers UI
│   ├── ThreeWorld.tsx    # 3D world renderer
│   └── UIComponents.tsx  # Reusable UI components
├── lib/                   # Core services
│   ├── backend.ts        # Supabase client & helpers
│   └── stripeService.ts  # Stripe integration
├── services/             # External services
│   └── geminiService.ts  # Gemini AI integration
├── supabase/             # Database
│   └── schema.sql        # Database schema & migrations
├── App.tsx               # Main application
├── types.ts              # TypeScript definitions
└── vercel.json           # Deployment config
```

## Environment Variables

See [.env.example](.env.example) for all required environment variables.

Key variables:
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anonymous key
- `VITE_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `STRIPE_SECRET_KEY` - Stripe secret key
- **No Gemini API key needed!** - AI powered by Puter.js

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for comprehensive deployment instructions.

### Quick Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/worldcraft-ai)

1. Click the button above
2. Add environment variables
3. Deploy!

After deployment:
- Configure Stripe webhook endpoint
- Update Supabase redirect URLs
- Test the complete flow

## Database Setup

Run the SQL migration in your Supabase project:

```bash
# Copy the contents of supabase/schema.sql
# Paste into Supabase SQL Editor
# Execute
```

This creates:
- `users` table with credit management
- `payments` table for transaction history
- Row Level Security (RLS) policies
- Helper functions for credit operations

## Payment Flow

1. User signs up → receives 10 free credits
2. User generates worlds → credits deducted
3. User runs out of credits → pricing modal appears
4. User selects tier → redirects to Stripe Checkout
5. User completes payment → webhook processes
6. Credits added → user can continue creating

## Development

```bash
# Run dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Testing Payments

Use Stripe test cards:
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`

See [Stripe Testing Docs](https://stripe.com/docs/testing) for more test cards.

## Documentation

- [DEPLOYMENT.md](DEPLOYMENT.md) - Deployment guide
- [PRODUCTION-CHECKLIST.md](PRODUCTION-CHECKLIST.md) - Production readiness checklist
- [Walkthrough](C:\Users\mdabd\.gemini\antigravity\brain\2ec56c30-8d75-4c43-96b3-5236c0a3898c\walkthrough.md) - Implementation details

## Security

- ✅ Row Level Security (RLS) enabled on all tables
- ✅ Webhook signature verification
- ✅ Environment variables never committed
- ✅ Service role key only used server-side
- ✅ Input validation on all endpoints

## Support

For issues or questions:
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for common issues
- Review [PRODUCTION-CHECKLIST.md](PRODUCTION-CHECKLIST.md)
- Consult Supabase/Stripe documentation

## License

MIT

---

**Built with ❤️ using React, Supabase, and Stripe**
