import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth-constants";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  // 1. Rotas estáticas sempre liberadas sem alterar headers
  if (pathname.startsWith("/_next") || pathname.includes(".")) {
    return NextResponse.next();
  }

  const isPublicRoute =
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/plate-lookup") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/landing") ||
    pathname.startsWith("/proposta") ||
    pathname.startsWith("/rastreio") ||
    pathname.startsWith("/avaliar") ||
    pathname === "/";

  if (isPublicRoute) {
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // 2. Checagem de token de sessão (Better Auth com suporte a HTTPS e fallback)
  const sessionToken =
    request.cookies.get("better-auth.session_token")?.value ||
    request.cookies.get("__Secure-better-auth.session_token")?.value ||
    request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("callbackUrl", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/landing",
    "/proposta/:path*",
    "/rastreio/:path*",
    "/avaliar/:path*",
    "/tv/:path*",
    "/ordens/:path*",
    "/orcamentos/:path*",
    "/clientes/:path*",
    "/estoque/:path*",
    "/financeiro/:path*",
    "/configuracoes/:path*",
    "/pos-atendimento/:path*",
  ],
};

