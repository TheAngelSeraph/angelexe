# angelexe

A character hub: create characters, worlds, and scenarios, then chat with them.
Fully static (HTML/CSS/vanilla JS) so it runs on GitHub Pages for free — the AI
itself comes from whatever open-source model backend you point it at.

## What's in here

```
index.html          hub page — grid of your characters
create.html          character creation / edit form
chat.html             chat interface for one character
settings.html         where you point the site at an AI backend
css/style.css         all styling
js/characters.js       character storage (localStorage CRUD)
js/ai.js               talks to the AI endpoint
data/example-characters.json   a few seed characters shown on first visit
CNAME                  tells GitHub Pages this domain is angelexe.xyz
```

## Running it locally

No build step. Just open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

then visit `http://localhost:8000`.

## How data works right now

Everything — characters, chat history, AI settings — lives in **the visitor's
own browser** via `localStorage`. There's no database and no shared server.
That means:

- Characters you create only show up on your own device/browser.
- Nobody's chat is visible to anyone else.
- It costs nothing to host and there's no backend to maintain.

This is genuinely the right setup for "I'm building this for myself." If you
want characters and worlds to be shared publicly across visitors (so anyone
can browse characters *other people* made), that needs a real backend — a
small database (Supabase, Firebase, or your own API) instead of localStorage.
Happy to help you build that layer whenever you're ready for it.

## The AI backend (built in, works automatically)

Chat is powered by **Cloudflare Workers AI** through a Pages Function at
`functions/api/chat.js` — this runs alongside the static site on Cloudflare
Pages, no separate server needed. It calls an open-source model
(`@cf/meta/llama-3.1-8b-instruct` by default) hosted on Cloudflare's own
GPUs. Every visitor's chat hits this same endpoint automatically. No one
configures anything, and no API key ever sits in the browser — the request
never leaves Cloudflare's network.

**One-time setup after deploying to Cloudflare Pages:**

1. In the Cloudflare dashboard, open your Pages project.
2. Go to **Settings → Functions → Bindings**.
3. Add a binding: type **AI**, variable name **AI** (must match exactly —
   the code reads `env.AI`).
4. Save and redeploy (or just push a commit — it redeploys automatically).

That's it — `/api/chat` now works for every visitor.

**Usage limits:** the free tier is 10,000 "neurons" per day *for the whole
site*, shared across all visitors — roughly 15–25 chat replies/day before
you'd need the paid tier. Paid usage beyond that is billed at $0.011 per
1,000 neurons, which is inexpensive even at real traffic. Worth watching in
the Cloudflare dashboard once the site has actual visitors.

**Want a different model?** Change the `MODEL` constant at the top of
`functions/api/chat.js` to any text-generation model in Cloudflare's
Workers AI catalog.

### Optional: letting visitors bring their own connection instead

`settings.html` also includes an advanced, opt-in override: a visitor can
point their *own* chats at a custom OpenAI-compatible endpoint (their own
local Ollama, etc.) instead of the built-in one. That override lives only in
their own browser and never affects anyone else's session — it's there for
power users, not required for the site to work.

## Deploying to angelexe.xyz (Cloudflare Pages)

Since the domain already lives on Cloudflare, deploy directly there instead
of GitHub Pages — one less moving part, and it's what runs the AI function.

1. Push this folder to a GitHub repo, with these files at the repo root.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git** → pick the repo.
3. Build settings: framework preset **None**, build command blank, output
   directory `/`.
4. **Save and Deploy** — you'll get a `*.pages.dev` URL within a minute.
5. In the project → **Custom domains** → add `angelexe.xyz` (and `www` if
   wanted) — since the domain's already on Cloudflare, DNS gets added
   automatically.
6. Do the one-time AI binding setup described above (**Settings → Functions
   → Bindings** → add **AI**).

The `CNAME` file from the old GitHub Pages setup isn't needed here — Pages
handles the custom domain from its own dashboard instead.

## A note on making this public

Once real people can create characters and chat that others might see, it's
worth thinking through, up front:

- **Moderation** for user-created characters and content, if you ever move
  storage server-side so characters are shared.
- **An age gate / terms of service**, especially since chatbot-companion
  sites like this often attract requests for romantic or adult content —
  worth deciding your policy on that early rather than after the fact.
- **Who pays for AI usage** once more than one person is using it — see the
  API key note above.

None of this blocks getting a personal version live today — it only matters
once other people's data or content enters the picture.
