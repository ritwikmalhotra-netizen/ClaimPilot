# ClaimPilot

ClaimPilot is a deployable Next.js MVP for an agentic warranty-claim case-handling website. It helps consumers prepare, track, and escalate warranty claims for electronics, appliances, phones, furniture, and other products.

It is intentionally not a chatbot. The core experience is a structured case dashboard: claim intake, generated documents, timeline, reminders, approval-first actions, and escalation packs.

## What the MVP includes

- Public landing page, dashboard, new claim flow, claim detail workspace, pricing, and settings
- Prisma + SQLite local database
- Production Postgres schema in `prisma/schema.postgres.prisma`
- Email/password sign-up and sign-in with secure HTTP-only sessions
- Stripe-compatible checkout and webhook routes for subscriptions
- Deterministic warranty agent in `src/lib/agent/warrantyAgent.ts`
- Mock LLM adapter in `src/lib/ai/llmProvider.ts`
- Production-ready adapter interfaces for email, storage, OCR, payments, and notifications
- Premium gating for Agent Mode, follow-ups, escalation drafts, and exports
- Mock approval flow for email preparation
- Local mock file upload storage in `public/uploads`
- Seed users and sample warranty claims
- Unit tests for warranty logic and plan gates

## Safety disclaimer

ClaimPilot helps prepare and organize warranty claim communication. It is not a law firm and does not guarantee outcomes.

The MVP never sends email automatically. Approval buttons record a mock send / prepared email status only.

## Setup

```bash
npm install
cp .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Public website deployment

This is a standard Next.js App Router project and is structured for deployment to a public host such as Vercel, Render, Railway, Fly.io, or a container platform. For production, replace SQLite with a hosted database, set the same environment variables in the host dashboard, and wire real email/payment providers behind the existing mock interfaces.

## Environment variables

```bash
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
AUTH_SECRET=""
CLAIMPILOT_AI_PROVIDER="mock"
CLAIMPILOT_EMAIL_PROVIDER="mock"
CLAIMPILOT_STORAGE_PROVIDER="local"
CLAIMPILOT_OCR_PROVIDER="mock"
CLAIMPILOT_PAYMENT_PROVIDER="mock"
CLAIMPILOT_NOTIFICATION_PROVIDER="mock"
CLAIMPILOT_EMAIL_FROM=""
CLAIMPILOT_DEFAULT_BRAND_EMAIL=""
OPENAI_API_KEY=""
EMAIL_API_KEY=""
PAYMENTS_API_KEY=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
STRIPE_PRICE_ID_PREMIUM=""
STRIPE_PRICE_ID_PRO=""
STORAGE_BUCKET=""
STORAGE_REGION=""
STORAGE_ACCESS_KEY_ID=""
STORAGE_SECRET_ACCESS_KEY=""
OCR_API_KEY=""
NOTIFICATION_API_KEY=""
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

Mock mode is the default. API keys are placeholders for future integrations and are not required for local development.

## Production integration adapters

ClaimPilot keeps external services behind small provider interfaces under `src/lib/integrations`.

| Capability | Interface file | Default provider | Production replacement examples |
| --- | --- | --- | --- |
| Email sending | `src/lib/integrations/email/emailProvider.ts` | `MockEmailProvider` | Resend, Amazon SES, SendGrid, Postmark |
| File storage | `src/lib/integrations/storage/fileStorageProvider.ts` | `LocalFileStorageProvider` | S3, Google Cloud Storage, Azure Blob, UploadThing |
| OCR / document extraction | `src/lib/integrations/ocr/documentExtractionProvider.ts` | `MockDocumentExtractionProvider` | Google Document AI, AWS Textract, Azure Document Intelligence, OCR + vision model |
| Payments / subscriptions | `src/lib/integrations/payments/subscriptionProvider.ts` | `MockSubscriptionProvider` | Stripe, Razorpay, Paddle |
| Notifications / reminders | `src/lib/integrations/notifications/notificationProvider.ts` | `MockNotificationProvider` | Inngest, Trigger.dev, Knock, Novu, Twilio, WhatsApp Business, email queue |

The app already calls these adapters from production-facing seams:

- Claim file uploads call `getFileStorageProvider()`.
- Uploaded documents call `getDocumentExtractionProvider()`.
- User-approved claim actions call `getEmailProvider()`.
- Plan upgrades call `getSubscriptionProvider()`.
- Premium follow-up reminders call `getNotificationProvider()`.

## Replacing mock providers

1. Pick the relevant provider file in `src/lib/integrations`.
2. Add a production class that implements the existing interface.
3. Keep credentials in environment variables only.
4. Update the `get...Provider()` factory to return your production class when the matching `CLAIMPILOT_*_PROVIDER` env var is selected.
5. Preserve approval-first behavior for emails: the provider should only send from routes that already require explicit user approval.

Example pattern:

```ts
export function getEmailProvider(): EmailProvider {
  if ((process.env.CLAIMPILOT_EMAIL_PROVIDER ?? "mock") === "resend") {
    return new ResendEmailProvider(process.env.EMAIL_API_KEY);
  }

  return new MockEmailProvider();
}
```

Do not commit real credentials. Set provider keys in the deployment platform environment settings.

## Auth

ClaimPilot now includes built-in email/password auth:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- Sign-in page: `/sign-in`
- Sign-up page: `/sign-up`

Sessions are stored in the database in `AuthSession` and sent as HTTP-only cookies. Google sign-in has a placeholder route at `/api/auth/oauth/google`; to make it real, add OAuth handling behind `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

## Payments

The pricing buttons call `POST /api/billing/checkout`.

Local default:

- `CLAIMPILOT_PAYMENT_PROVIDER="mock"`
- Plan changes are simulated.
- No payment is collected.

Stripe production mode:

```env
CLAIMPILOT_PAYMENT_PROVIDER="stripe"
STRIPE_SECRET_KEY="sk_live_or_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_ID_PREMIUM="price_..."
STRIPE_PRICE_ID_PRO="price_..."
NEXT_PUBLIC_APP_URL="https://your-domain.com"
```

Webhook endpoint:

```text
https://your-domain.com/api/billing/webhook
```

Configure Stripe to send at least:

- `checkout.session.completed`
- `customer.subscription.updated`

## Production database

Local development uses SQLite through `prisma/schema.prisma`.

Production should use a hosted Postgres database through `prisma/schema.postgres.prisma`.

Example production build command:

```bash
npm install
npm run db:push:prod
npm run build:prod
```

Example production start command:

```bash
npm start
```

Production `DATABASE_URL` must look like:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
```

Use Neon, Supabase Postgres, Railway Postgres, Render Postgres, or any managed Postgres provider.

## Useful commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run test
npm run db:push
npm run db:seed
npm run db:studio
```

## Seed data

The seed script creates:

- Free demo user: `free@claimpilot.local`
- Premium demo user: `premium@claimpilot.local`
- Phone warranty claim
- Washing machine service delay
- Laptop repair quote dispute

The live UI uses the free demo user by default so free-tier gating can be tested.

## Product roadmap

- Authentication and user-owned workspaces
- Real OCR for invoices, warranty cards, and job sheets
- Real OpenAI provider implementation behind the existing adapter
- Email sending with explicit user approval and audit trail
- WhatsApp/SMS reminder integration
- Payment provider integration for Premium and Pro plans
- Consumer grievance portal export helpers
- Team workflows for repair shops, consultants, and housing societies
