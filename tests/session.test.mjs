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

test("session rejects foreign origins, unknown actions and missing cookies", async () => {
  assert.equal((await post("login", "", "https://other.example")).status, 403);
  assert.equal((await post("unknown")).status, 404);
  assert.equal((await post("refresh")).status, 401);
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
