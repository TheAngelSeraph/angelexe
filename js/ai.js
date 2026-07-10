/* ============================================
   ANGELEXE — AI connection

   By default, chat messages go to /api/chat — a Cloudflare Pages
   Function that calls an open-source model via Workers AI. This is
   the shared backend: every visitor uses it automatically, no setup
   required, no API key ever touches the browser.

   Advanced users can override this in settings.html to point at
   their own OpenAI-compatible endpoint instead (e.g. a locally
   running Ollama). That override is stored only in that visitor's
   own browser and used only by them.
   ============================================ */

const SETTINGS_KEY = "angelexe_ai_settings";

function getSettings() {
  const raw = localStorage.getItem(SETTINGS_KEY);
  return raw ? JSON.parse(raw) : { useCustom: false, endpoint: "", model: "", apiKey: "" };
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * Sends the conversation and returns the character's reply as a string.
 * Uses the built-in shared backend unless the visitor has opted into
 * a custom endpoint in settings.
 */
async function requestReply(character, history) {
  const settings = getSettings();

  if (settings.useCustom && settings.endpoint) {
    return requestFromCustomEndpoint(character, history, settings);
  }
  return requestFromBuiltIn(character, history);
}

async function requestFromBuiltIn(character, history) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ character, history }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Backend returned ${res.status}`);
  }
  if (!data.reply) {
    throw new Error("Backend response didn't contain a reply.");
  }
  return data.reply;
}

async function requestFromCustomEndpoint(character, history, settings) {
  const systemPrompt = [
    `You are ${character.name}.`,
    character.personality ? `Personality and background: ${character.personality}` : "",
    "Stay in character at all times. Respond as this character would, in first person.",
    "Keep replies conversational — a few sentences, not an essay — unless the scene calls for more.",
  ]
    .filter(Boolean)
    .join("\n");

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({
      role: m.role === "char" ? "assistant" : "user",
      content: m.content,
    })),
  ];

  const res = await fetch(settings.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(settings.apiKey ? { Authorization: `Bearer ${settings.apiKey}` } : {}),
    },
    body: JSON.stringify({ model: settings.model, messages, temperature: 0.9 }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Custom endpoint returned ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error("Custom endpoint response didn't contain a message.");
  return reply.trim();
}
