type Env = {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
};

const expectedAction = "publish";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function verifyTurnstile(request: Request, env: Env) {
  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((hostname) => hostname.trim())
      .filter(Boolean),
  );
  const secret = env.TURNSTILE_SECRET ?? "";
  if (!secret || expectedHostnames.size === 0) {
    return json({ success: false }, 403);
  }

  let token = "";
  try {
    const body = (await request.json()) as { token?: unknown };
    token = typeof body.token === "string" ? body.token : "";
  } catch {
    return json({ success: false }, 403);
  }

  if (token.length === 0 || token.length > 2048) {
    return json({ success: false }, 403);
  }

  let result: { success?: boolean; action?: string; hostname?: string };
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") ?? "",
      }),
    });
    if (!response.ok) throw new Error(`siteverify ${response.status}`);
    result = (await response.json()) as { success?: boolean; action?: string; hostname?: string };
  } catch {
    return json({ success: false }, 403);
  }

  if (!result.success || result.action !== expectedAction || !result.hostname || !expectedHostnames.has(result.hostname)) {
    return json({ success: false }, 403);
  }

  return json({ success: true });
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/turnstile/verify") {
      if (request.method !== "POST") return json({ success: false }, 405);
      return verifyTurnstile(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
