import { ChatSession } from "./chat-session";

export { ChatSession };

export interface Env {
  AI: Ai;
  CHAT_SESSION: DurableObjectNamespace;
  ASSETS: Fetcher;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, { status: response.status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname.startsWith("/api/")) {
      try {
        let body: { sessionId?: string } = {};
        try {
          body = await request.json();
        } catch {
          // body may be empty for some routes
        }

        const sessionId = body.sessionId ?? "default";
        const id = env.CHAT_SESSION.idFromName(sessionId);
        const stub = env.CHAT_SESSION.get(id);

        if (url.pathname === "/api/chat") {
          const doRequest = new Request("http://do/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return withCors(await stub.fetch(doRequest));
        }

        if (url.pathname === "/api/reset") {
          const doRequest = new Request("http://do/reset", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          return withCors(await stub.fetch(doRequest));
        }

        return withCors(
          Response.json({ error: "Not found" }, { status: 404 })
        );
      } catch (err) {
        return withCors(
          Response.json({ error: "Internal error", detail: String(err) }, { status: 500 })
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
