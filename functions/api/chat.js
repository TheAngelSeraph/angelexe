/**
 * POST /api/chat
 *
 * This is the shared AI backend for every visitor — it runs as a
 * Cloudflare Pages Function, right alongside the static site.
 *
 * It uses Cloudflare Workers AI (an "AI" binding, set up once in the
 * Cloudflare dashboard under Pages project → Settings → Functions →
 * Bindings) to call an open-source model hosted on Cloudflare's own
 * GPUs. No visitor ever needs an API key — there isn't one to leak,
 * because the request never leaves Cloudflare's network.
 *
 * Expects JSON body: { character: {...}, history: [{role, content}, ...] }
 */

const MODEL = "@cf/meta/llama-3.1-8b-instruct";

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const { character, history } = body;
  if (!character || !Array.isArray(history)) {
    return jsonResponse({ error: "Missing character or history" }, 400);
  }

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

  try {
    const result = await env.AI.run(MODEL, { messages });
    const reply = result?.response;
    if (!reply) {
      return jsonResponse({ error: "Model returned no text" }, 502);
    }
    return jsonResponse({ reply: reply.trim() });
  } catch (err) {
    return jsonResponse({ error: "AI request failed: " + err.message }, 502);
  }
}

function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
