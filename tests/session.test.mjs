import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { NextRequest } from "next/server.js";

// Node's ESM resolver needs the extension normally supplied by the bundler.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(specifier === "next/server" ? "next/server.js" : specifier, context);
  },
});
const route = await import("../src/app/api/session/[action]/route.ts");
hooks.deregister();

const origin = "https://academy.example";
function post(action, cookie = "", from = origin) {
  const request = new NextRequest(origin + "/api/session/" + action, {
    method: "POST",
    headers: { origin: from, cookie, "content-type": "application/json" },
    body: "{}",
  });
  return route.POST(request, { params: Promise.resolve({ action }) });
}

test("registration only forwards pending status and never establishes a session", async (t) => {
  const upstream = t.mock.method(global, "fetch", async () =>
    Response.json({ requiresEmailConfirmation: true, refreshToken: "private", accessToken: "private" }));
  const response = await post("register");
  assert.deepEqual(await response.json(), { requiresEmailConfirmation: true });
  assert.equal(response.headers.has("set-cookie"), false);
  upstream.mock.mockImplementation(async () => Response.json({ user: {}, refreshToken: "old", accessToken: "old" }));
  assert.equal((await post("register")).status, 502);
});

test("session rejects foreign origins, unknown actions and missing cookies", async () => {
  assert.equal((await post("login", "", "https://other.example")).status, 403);
  assert.equal((await post("unknown")).status, 404);
  assert.equal((await post("refresh")).status, 401);
});

test("session rejects upstream redirects without forwarding credentials or Location", async (t) => {
  const upstream = t.mock.method(global, "fetch", async () =>
    Response.redirect("https://other.example/", 307));
  for (const action of ["login", "refresh", "logout"]) {
    const res = await post(action, "__Host-eleven_refresh=private");
    assert.equal(res.status, 502);
    assert.equal(res.headers.has("location"), false);
    assert.equal(res.headers.has("set-cookie"), action === "logout");
  }
  assert.equal(upstream.mock.callCount(), 3);
  for (const call of upstream.mock.calls) assert.equal(call.arguments[1].redirect, "manual");
});

test("session keeps rotating refresh tokens server-side and clears on logout", async (t) => {
  let counter = 0;
  t.mock.method(global, "fetch", async (_, init) => {
    if (counter) assert.equal(JSON.parse(init.body).refreshToken, "private+" + counter);
    counter++;
    return Response.json({ user: {}, accessToken: "access", refreshToken: "private+" + counter });
  });
  let cookie = "";
  for (const action of ["login", "refresh", "logout"]) {
    const response = await post(action, cookie);
    const value = response.headers.get("set-cookie");
    assert.match(value, /HttpOnly/);
    assert.match(value, /Secure/);
    assert.match(value, /SameSite=strict/i);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.doesNotMatch(await response.text(), /private|refreshToken/);
    cookie = value.split(";")[0];
    if (action === "logout") assert.match(value, /Max-Age=0/);
  }
  assert.equal(counter, 3);
});

test("session forwards 429 details and Retry-After, clearing the cookie only for logout", async (t) => {
  const problem = { status: 429, title: "Too many requests", detail: "Wait." };
  t.mock.method(global, "fetch", async () => Response.json(problem, {
    status: 429, headers: { "retry-after": "15", "Content-Type": "application/problem+json" },
  }));
  for (const action of ["login", "register", "google", "refresh", "logout"]) {
    const res = await post(action, "__Host-eleven_refresh=private");
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("Retry-After"), "15");
    assert.deepEqual(await res.json(), problem);
    assert.equal(res.headers.has("set-cookie"), action === "logout");
  }
});

test("local logout clears the refresh cookie without attempting revocation", async (t) => {
  const upstream = t.mock.method(global, "fetch", async () => new Response(null));
  const request = new NextRequest(origin + "/api/session/logout", {
    method: "POST",
    headers: {
      origin, cookie: "__Host-eleven_refresh=private",
      "content-type": "application/json", "X-Local-Logout": "1",
    },
    body: "{}",
  });
  const res = await route.POST(request, { params: Promise.resolve({ action: "logout" }) });
  assert.equal(res.status, 204);
  assert.match(res.headers.get("set-cookie"), /Max-Age=0/);
  assert.equal(upstream.mock.callCount(), 0);
});
