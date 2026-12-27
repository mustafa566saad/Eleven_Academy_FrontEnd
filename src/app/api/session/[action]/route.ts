import { NextRequest, NextResponse } from "next/server";

const backend = (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://elevenacademy.runasp.net").replace(/\/+$/, "");
const actions = new Set(["login", "register", "google", "refresh", "logout"]);

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  const error = (status: number) => NextResponse.json({ status }, { status, headers });
  if (!actions.has(action)) return error(404);
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return error(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return error(415);
  }
  const secure = url.protocol === "https:";
  const name = secure ? "__Host-eleven_refresh" : "eleven_refresh_dev";
  const cookie = { secure, httpOnly: true, sameSite: "strict" as const, path: "/" };
  const clear = (res: NextResponse) => {
    res.cookies.set(name, "", { ...cookie, maxAge: 0 });
    return res;
  };
  const logout = action === "logout";
  const refresh = action === "refresh";
  const refreshToken = request.cookies.get(name)?.value;
  if (logout && request.headers.get("X-Local-Logout") === "1") {
    return clear(new NextResponse(null, { status: 204, headers }));
  }
  if ((logout || refresh) && !refreshToken) {
    return logout ? clear(new NextResponse(null, { status: 204, headers })) : error(401);
  }
  const payload = logout || refresh ? { refreshToken } : await request.json().catch(() => null);
  if (!payload) return error(400);
  const lang = url.searchParams.get("lang") === "en" ? "en" : "ar";
  try {
    const upstream = await fetch(`${backend}/api/v1/Auth/${action}?lang=${lang}`, {
      method: "POST", cache: "no-store", redirect: "manual",
      headers: { "Content-Type": "application/json", "Accept-Language": lang },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(15000),
    });
    // Older Workers runtimes reject redirect: "error". Never forward credentials to a redirect.
    if (upstream.status >= 300 && upstream.status < 400) {
      return logout ? clear(error(502)) : error(502);
    }
    if (upstream.status === 429) {
      const data = await upstream.json().catch(() => null);
      const res = NextResponse.json(data ?? { status: 429 }, { status: 429, headers });
      const retryAfter = upstream.headers.get("Retry-After");
      if (retryAfter) res.headers.set("Retry-After", retryAfter);
      return logout ? clear(res) : res;
    }
    if (logout) return clear(new NextResponse(null, { status: upstream.status, headers }));
    if (!upstream.ok) {
      const data = await upstream.json().catch(() => null);
      const res = NextResponse.json(data ?? { status: upstream.status }, { status: upstream.status, headers });
      return refresh && [400, 401, 403].includes(upstream.status) ? clear(res) : res;
    }
    const data = await upstream.json();
    if (action === "register") {
      return data?.requiresEmailConfirmation === true
        ? NextResponse.json({ requiresEmailConfirmation: true }, { headers })
        : error(502);
    }
    if (!data.accessToken || !data.user || typeof data.refreshToken !== "string" || !data.refreshToken) {
      return error(502);
    }
    const { accessToken, expiresAt, user } = data;
    const res = NextResponse.json({ accessToken, expiresAt, user }, { headers });
    res.cookies.set(name, data.refreshToken, { ...cookie, maxAge: 7 * 86400 });
    return res;
  } catch {
    return logout ? clear(error(502)) : error(502);
  }
}
