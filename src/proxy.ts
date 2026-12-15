import { type NextRequest, NextResponse } from "next/server"

const isDevelopment = process.env.NODE_ENV === "development"

function contentSecurityPolicy(nonce: string) {
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://*.natwelch.com",
    "font-src 'self'",
    `connect-src 'self' https://reportd.natwelch.com${isDevelopment ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "report-uri https://reportd.natwelch.com/report/lifeline",
    "report-to default",
  ].join("; ")
}

export function proxy(request: NextRequest): Response {
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, HEAD, OPTIONS" },
    })
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64")
  const csp = contentSecurityPolicy(nonce)
  // Next.js reads the nonce from the request CSP header and adds it to its own scripts.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", csp)
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static/|_next/image$|_next/image/|favicon\\.ico$|icon\\.svg$|healthz$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
