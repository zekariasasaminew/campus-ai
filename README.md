# campus-ai

A campus assistant chatbot built entirely on Cloudflare's AI stack. Ask anything about student life, marketplace tips, housing advice, or general campus questions.

Built as a companion to [CampusEx](https://github.com/zekariasasaminew/campusEx) — a student marketplace for buying and selling items on campus.

---

## What it does

campus-ai is a conversational assistant for college students. It maintains memory across a chat session and can answer questions about:

- Campus life and student resources
- Buying and selling tips for student marketplaces
- Housing and off-campus living advice
- General student questions

---

## How it complements CampusEx

CampusEx is a student marketplace where users post listings for textbooks, furniture, electronics, and more. It has two layers of intelligence:

| Layer | Where | What it does |
|---|---|---|
| **AI Moderation Gate** | CampusEx backend | Silently screens every new listing before it goes live — checks for unsafe content, prohibited items, and policy violations using a vision-capable LLM. Listings stay hidden until cleared. |
| **campus-ai assistant** | This repo | Student-facing conversational AI — helps buyers evaluate listings, get advice on what to look for, ask questions about campus resources, and learn how the marketplace works. |

The moderation gate is invisible infrastructure. campus-ai is the visible, interactive counterpart. Together they cover both sides of the trust problem: keeping bad listings out (CampusEx) and helping students make good decisions (campus-ai).

---

## Cloudflare Stack

```
Browser (Cloudflare Pages)
       │
       │  POST /api/chat  { sessionId, message }
       ▼
Cloudflare Worker  (src/worker.ts)
       │  routes /api/* → Durable Object
       │  serves static frontend via ASSETS binding
       ▼
ChatSession Durable Object  (src/chat-session.ts)
       │  stores conversation history in DO storage
       │  calls Workers AI with full message context
       ▼
Workers AI — @cf/meta/llama-3.3-70b-instruct-fp8-fast
```

| Cloudflare Primitive | Role |
|---|---|
| **Workers AI** | LLM — Llama 3.3 70B, no external API key needed |
| **Durable Objects** | Per-session conversation memory + state |
| **Workers** | Request routing, CORS, API layer |
| **Pages / Static Assets** | Chat UI served at the edge |

---

## Local Development

**Prerequisites**: Node.js 18+, a Cloudflare account

```bash
# Install dependencies
npm install

# Authenticate with Cloudflare
npx wrangler login

# Start local dev server
npm run dev
```

Open `http://localhost:8787` — Workers AI runs remotely even in local dev (your account is billed for usage, free tier is generous).

---

## Deploy

```bash
npm run deploy
```

Wrangler will:
1. Bundle and upload the Worker
2. Deploy the frontend as static assets
3. Create the Durable Object namespace
4. Print the deployment URL

---

## Environment Variables

No secrets are required in the Worker code. Workers AI is accessed via the `env.AI` binding configured in `wrangler.toml`.

For Wrangler CLI authentication, either run `wrangler login` or set:

```
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_API_TOKEN=...
```

See `.env.example` for the full list. **Never commit `.env` or `.dev.vars`** — both are in `.gitignore`.

---

## Project Structure

```
campus-ai/
├── src/
│   ├── worker.ts          # Main Worker: routing, CORS, asset serving
│   └── chat-session.ts    # Durable Object: conversation history + AI calls
├── frontend/
│   ├── index.html         # Chat UI
│   ├── chat.css           # Minimalistic styles
│   └── chat.js            # Fetch-based chat logic, session management
├── wrangler.toml          # Cloudflare config
└── package.json
```

---

## Related

- **[CampusEx](https://github.com/zekariasasaminew/campusEx)** — the student marketplace this assistant is built around
- **[Cloudflare Workers AI docs](https://developers.cloudflare.com/workers-ai/)**
- **[Durable Objects docs](https://developers.cloudflare.com/durable-objects/)**
