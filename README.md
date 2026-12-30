# Free AI

A small AI chat application built with HTML, CSS, and JavaScript.

The frontend is hosted on GitHub Pages, authentication and chat history are handled by Supabase, and AI requests go through a Cloudflare Worker so the OpenRouter and Tavily API keys never need to be exposed to the browser.

## Features

* Google sign-in with Supabase Auth
* Persistent conversations
* Multiple chat conversations
* Chat history stored in Supabase
* Row Level Security for user-owned chats and messages
* Streaming AI responses
* OpenRouter integration
* `openrouter/free` model routing
* Optional web search with Tavily
* Markdown rendering
* Code blocks with copy button
* Dark Discord-like interface
* Light/dark theme
* Responsive layout
* Stop generation
* Local session persistence
* GitHub Pages frontend

## Architecture

```text
                         GitHub Pages
                              │
                    ┌─────────┴─────────┐
                    │                   │
                index.html          chat.html
                    │                   │
                    │ Google Login      │
                    ▼                   │
               Supabase Auth            │
                    │                   │
                    │ access token      │
                    └─────────┬─────────┘
                              │
                              ▼
                     Cloudflare Worker
                              │
                ┌─────────────┼─────────────┐
                │             │             │
                ▼             ▼             ▼
            JWT verify      Tavily      OpenRouter
            locally        (optional)     streaming
                │             │             │
                └─────────────┴─────────────┘
                              │
                              ▼
                         AI response
                              │
                              ▼
                         chat.html
                              │
                              ▼
                           Supabase
                         chats/messages
```

The Worker verifies Supabase JWTs locally using the project's JWKS keys instead of making an Auth API request for every message. This reduces an unnecessary network round trip.

## Project structure

```text
open-router-simple-ai/
│
├── .github/workflows/
│   ├── deploy-worker.yml          Deploys worker.js to Cloudflare
│   └── supabase-keepalive.yml     Pings Supabase every 12 hours
│
├── index/                         Landing page
│   ├── index.html
│   ├── styles.css
│   └── script.js
│
├── login/                         Google sign-in page
│   ├── index.html
│   ├── styles.css
│   └── script.js
│
├── chat.html                      Chat application
├── worker.js                      Cloudflare Worker (API proxy)
├── wrangler.toml                  Worker configuration
├── index.html                     Redirects to index/
├── .gitignore
├── favicon files, apple-touch-icon.png, site.webmanifest
├── README.md
└── LICENSE
```

The project intentionally uses plain HTML, CSS, and JavaScript. There is no frontend framework or build step.

## Technologies

* HTML5
* CSS3
* JavaScript
* Supabase Auth
* Supabase PostgreSQL
* Supabase Row Level Security
* Cloudflare Workers
* OpenRouter
* Tavily
* Marked.js
* DOMPurify

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/hosseinb1111/open-router-simple-ai.git
cd open-router-simple-ai
```

### 2. Configure Supabase

Create a Supabase project and run the SQL schema from this project in:

```text
Supabase Dashboard
→ SQL Editor
→ New query
```

The database contains:

```text
profiles
chats
messages
```

Row Level Security is enabled so authenticated users can only access their own conversations.

### 3. Configure Google Login

In Supabase:

```text
Authentication
→ Providers
→ Google
```

Enable Google and provide your Google OAuth Client ID and Client Secret.

For your GitHub Pages application, the JavaScript origin is:

```text
https://hosseinb1111.github.io
```

The Supabase callback URL should be added to your Google OAuth application's authorized redirect URIs.

Your Supabase redirect configuration should also include:

```text
https://hosseinb1111.github.io/open-router-simple-ai/chat.html
```

For local development, you can additionally use:

```text
http://localhost:3000/chat.html
```

## Frontend configuration

The frontend reads its Supabase settings from `window.APP_CONFIG`, which is defined in `config.js`. The GitHub Pages workflow creates that file on every deploy from two repository secrets:

```text
SUPABASE_URL
SUPABASE_ANON_KEY
```

You don't edit Supabase values in the code. To switch projects, update the two secrets and redeploy.

For local development, copy the template and fill it in:

```bash
cp config.example.js config.js
```

`config.js` is in `.gitignore`, so it is never committed.

The Supabase publishable key is meant for browsers, so anyone who opens the site can read it. Security comes from Row Level Security, not from hiding the key. Never put the `service_role` key anywhere in the frontend.

`WORKER_URL` in `chat.html` is not a secret. It is the public URL of the Worker, which is named `api` in `wrangler.toml`, so the URL is `https://api.<your-subdomain>.workers.dev/`.

## Cloudflare Worker

The Worker acts as the secure backend between the browser and the AI APIs.

It is responsible for:

* verifying the Supabase user's access token
* validating requests
* calling Tavily when web search is enabled
* calling OpenRouter
* streaming the OpenRouter response back to the browser

Its configuration lives in `wrangler.toml`, which contains no secrets:

```text
name = "api"
main = "worker.js"
```

### Secrets

The deploy workflow reads these from GitHub Actions secrets and sends them to Cloudflare:

```text
SUPABASE_URL
SUPABASE_ANON_KEY     (the Supabase publishable key)
OPENROUTER_API_KEY
TAVILY_API_KEY
```

Do not commit these values to GitHub.

## OpenRouter

The Worker uses:

```javascript
const MODEL = "openrouter/free";
```

This allows OpenRouter to select an available free model instead of locking the application to one specific model.

The Worker enables streaming with:

```javascript
stream: true
```

The frontend reads the Server-Sent Event stream and displays the response as it is generated.

OpenRouter's free model availability and limits can change over time, so `openrouter/free` should not be treated as an unlimited or guaranteed-free service.

## Tavily

Web search is optional.

The user can turn on the search button in the chat interface.

When enabled:

```text
User message
    ↓
Cloudflare Worker
    ↓
Tavily
    ↓
Search results
    ↓
OpenRouter
    ↓
Streaming answer
```

Tavily is only called when web search is enabled.

The Tavily API key stays inside the Cloudflare Worker.

## Security

The application is designed so that the most important API credentials never reach the browser.

### Safe to expose in frontend

```text
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
```

The Supabase publishable key is not intended to be a secret. Access to your database is controlled using Row Level Security.

### Keep private

```text
OPENROUTER_API_KEY
TAVILY_API_KEY
SUPABASE_SERVICE_ROLE_KEY
Google OAuth Client Secret
```

These should never be committed to the repository or placed in frontend JavaScript.

## Database

The main database tables are:

### `profiles`

Stores basic information associated with authenticated users.

```text
id
email
full_name
avatar_url
created_at
updated_at
```

### `chats`

Stores individual conversations.

```text
id
user_id
title
created_at
updated_at
```

### `messages`

Stores messages belonging to each conversation.

```text
id
chat_id
role
content
created_at
```

The relationship is:

```text
User
 │
 └── chats
       │
       └── messages
```

Row Level Security ensures that users can only access their own chats and the messages inside those chats.

## Local development

You can run the project using a simple local HTTP server.

For example, with Python:

```bash
python -m http.server 3000
```

Then open:

```text
http://localhost:3000
```

Google OAuth does not work reliably when opening the HTML files directly with `file://`, so use an HTTP server during development.

Add your local callback URL to Supabase:

```text
http://localhost:3000/chat.html
```

and configure the appropriate Google OAuth settings.

## Deployment

### Frontend: GitHub Pages via GitHub Actions

`.github/workflows/deploy-pages.yml` builds the site and publishes it on every push to `main`. During the build it writes `config.js` from the `SUPABASE_URL` and `SUPABASE_ANON_KEY` secrets.

One-time setup: go to **Settings → Pages** and set **Source** to **GitHub Actions**. Until you do, the site is still served from the branch, and this workflow's output is not used.

Production URL:

```text
https://hosseinb1111.github.io/open-router-simple-ai/
```

### Worker: GitHub Actions to Cloudflare

`.github/workflows/deploy-worker.yml` deploys the Worker automatically. It runs when `worker.js` or `wrangler.toml` changes on `main`, and it can also be started by hand from the Actions tab. Only the Worker is deployed by this workflow.

One-time setup:

1. In Cloudflare, create an API token from the **Edit Cloudflare Workers** template.
2. In GitHub, go to **Settings → Secrets and variables → Actions** and add these repository secrets:

```text
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
SUPABASE_URL
SUPABASE_ANON_KEY
OPENROUTER_API_KEY
TAVILY_API_KEY
```

The deploy workflow stops with a clear error if any of them is missing.

### Supabase keep-alive

Free Supabase projects pause after about a week without activity. `.github/workflows/supabase-keepalive.yml` reads one row from `profiles` every 12 hours and retries up to three times if Supabase does not answer with HTTP 200.

It uses the same `SUPABASE_URL` and `SUPABASE_ANON_KEY` secrets as above.

Keep in mind:

* A keep-alive prevents inactivity pausing. It does not protect against a Supabase outage or against exceeding your plan's limits.
* GitHub turns off scheduled workflows in public repositories after 60 days without repository activity. If the pings stop, open the **Actions** tab and re-enable the workflow.

## Environment variables and secrets

Never commit real keys, and never commit `config.js`. `.gitignore` already excludes `config.js`, `.env`, `.dev.vars` and `.wrangler/`.

Where each value lives:

```text
GitHub repository secrets
├── SUPABASE_URL          → config.js (frontend) and the Worker
├── SUPABASE_ANON_KEY     → config.js (frontend) and the Worker
├── OPENROUTER_API_KEY    → the Worker
├── TAVILY_API_KEY        → the Worker
└── CLOUDFLARE_*          → the deploy workflows only
```

The frontend values are public by design: the publishable key runs in the browser, and Row Level Security protects the data. The Worker secrets never reach the browser.

## Known limitations

The application currently depends on free AI and search services, so availability and limits can vary.

OpenRouter's free routing can have:

* lower rate limits
* slower response times
* changing model availability
* temporary provider congestion

Tavily usage is also subject to the limits of the selected Tavily plan.

The Cloudflare Worker currently provides the security boundary for API credentials, but additional rate limiting can be added later if the application gets significant traffic.

## License

This project is licensed under the MIT License.

See the `LICENSE` file for details.

## Disclaimer

This project is not affiliated with OpenRouter, Supabase, Cloudflare, Tavily, Google, OpenAI, Meta, or any individual AI model provider.

AI-generated information can be inaccurate. Verify important information before relying on it.

---

Built as a personal project for experimenting with AI APIs, authentication, web search, and modern web development.
