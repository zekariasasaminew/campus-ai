import { DurableObject } from "cloudflare:workers";

export interface Env {
  AI: Ai;
}

export type Message = {
  role: "user" | "assistant" | "system";
  content: string;
};

const SYSTEM_PROMPT: Message = {
  role: "system",
  content:
    "You are a helpful campus assistant for college students. You help with campus life questions, marketplace tips (including advice about CampusEx — a student marketplace for buying and selling items on campus), housing advice, and general student questions. Be concise, friendly, and practical. If asked about item safety or marketplace listings, mention that CampusEx has an AI moderation gate that automatically screens listings before they go live.",
};

const MAX_HISTORY = 20;

export class ChatSession extends DurableObject<Env> {
  private history: Message[] = [];

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.blockConcurrencyWhile(async () => {
      this.history = (await this.ctx.storage.get<Message[]>("history")) ?? [];
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === "/reset") {
      this.history = [];
      await this.ctx.storage.put("history", this.history);
      return Response.json({ ok: true });
    }

    if (request.method === "POST" && url.pathname === "/chat") {
      let body: { message?: string };
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
      }

      if (!body.message || typeof body.message !== "string") {
        return Response.json({ error: "Missing message" }, { status: 400 });
      }

      this.history.push({ role: "user", content: body.message });

      let assistantMessage: string;
      try {
        const result = await this.env.AI.run(
          "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
          { messages: [SYSTEM_PROMPT, ...this.history] }
        ) as { response: string };
        assistantMessage = result.response;
      } catch (err) {
        this.history.pop();
        return Response.json(
          { error: "AI call failed", detail: String(err) },
          { status: 500 }
        );
      }

      this.history.push({ role: "assistant", content: assistantMessage });

      if (this.history.length > MAX_HISTORY) {
        this.history = this.history.slice(this.history.length - MAX_HISTORY);
      }

      await this.ctx.storage.put("history", this.history);

      return Response.json({ response: assistantMessage });
    }

    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
}
