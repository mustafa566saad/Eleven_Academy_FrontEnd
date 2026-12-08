import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

const PROTECTED_SEGMENTS = ["/student", "/instructor", "/admin"];
const SESSION_COOKIE_NAME = "eleven_has_session";

function stripLocalePrefix(pathname: string): {
  locale: string;
  rest: string;
} {
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];
  if (first === "ar" || first === "en") {
    return {
      locale: first,
      rest: "/" + segments.slice(1).join("/"),
    };
  }
  return { locale: routing.defaultLocale, rest: pathname };
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { locale, rest } = stripLocalePrefix(pathname);

  const isProtected = PROTECTED_SEGMENTS.some(
    (segment) => rest === segment || rest.startsWith(`${segment}/`)
  );

  if (isProtected) {
    const hasSession = request.cookies.get(SESSION_COOKIE_NAME)?.value === "1";
    if (!hasSession) {
      const loginUrl = new URL(`/${locale}/login`, request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
