# Garfield AI Receptionist & Lead Capture Engine

24/7 lead capture, booking, and a client dashboard for busy local businesses,
teachers, consultants, and service providers. Fully English UI.

## What is included

- **Receptionist app** (`public/receptionist.html`): landing header, chat
  receptionist (FAQ, hours, pricing, location, booking, human handoff),
  lead + booking form with validation.
- **Client dashboard**: analytics summary, leads with search and status
  pipeline (new/contacted/qualified/won/lost), bookings, conversation log,
  business settings (name, hours, services, FAQs), CSV lead export.
- **Embeddable widget** (`public/widget.js`): drop-in chat launcher for any
  website. Demo mode makes no network calls.
- **Offline demo mode**: everything works with localStorage, no account,
  no API key. Optional sync to Supabase and a sales-alert webhook from
  Settings, only when you configure them.
- **Server** (`server.js`, Express): static hosting, `GET /api/health`,
  `POST /api/leads` with validation, optional Supabase insert, optional
  Slack/Telegram/WhatsApp channels, optional Gemini replies.
- Existing marketing pages, Chrome extension, and Vercel serverless API
  (`api/index.js`) are kept.

## Run the demo

```bash
npm install
npm start          # http://localhost:3000/receptionist.html
npm test           # core logic tests
```

No `.env` is required for the demo.

## Embed the widget

```html
<script src="https://YOUR-DOMAIN/widget.js"
  data-business="Your Business" data-color="#f59e0b"></script>
```

Add `data-webhook-url="https://..."` only if you want lead alerts posted to
your own webhook.

## Supabase setup (optional)

1. Create a Supabase project and a `leads` table with columns:
   `id uuid default gen_random_uuid()`, `created_at timestamptz default now()`,
   `name text`, `email text`, `phone text`, `notes text`,
   `channel_source text`, `client_id text`.
2. Copy `.env.example` to `.env` locally (never commit it) or set the same
   variables in Vercel: `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
3. Or paste the project URL + anon key into Dashboard > Settings for
   browser-side sync. Use row-level security policies appropriate for
   insert-only public access.

## Deployment

- **Vercel**: import the repo, set environment variables from
  `.env.example`, deploy. `vercel.json` and `api/index.js` are included.
- **Any Node host**: `npm install && npm start`.
- **Static only**: host `public/` anywhere; the receptionist app and widget
  run fully in the browser.

## Honest limits

- Demo replies are rule-based FAQ/intent matching, not a live LLM, unless
  you set `GEMINI_API_KEY` and install `@google/genai` on the server.
- No real telephony/voice calling is included.
- Dashboard data lives in the browser (localStorage) unless Supabase sync
  is configured; there is no multi-user login in this build.
- Rotate any keys that were ever committed to this repository, and purge
  them from git history if they were real. `.env` is gitignored now.

## License

All rights reserved unless a separate license is provided by the owner.
