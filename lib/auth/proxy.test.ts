import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "../../proxy";

describe("public and authenticated routes", () => {
  it.each(["/", "/?source=share", "/login", "/register"])("allows anonymous visits to %s", (path) => {
    const response = proxy(new NextRequest(`http://localhost:3000${path}`));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["/dashboard", "/dashboard?period=last-month", "/transactions", "/accounts", "/pkl", "/onboarding", "/login/private"])("protects %s without a session cookie", (path) => {
    const response = proxy(new NextRequest(`http://localhost:3000${path}`));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/login");
  });

  it.each(["better-auth.session_token", "__Secure-better-auth.session_token"])("defers %s validation to the authenticated layout", (cookie) => {
    const request = new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: `${cookie}=example-session` },
    });
    expect(proxy(request).headers.get("x-middleware-next")).toBe("1");
  });
});
