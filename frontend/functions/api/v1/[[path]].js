// Cloudflare Pages same-origin proxy for FastAPI. Configure API_ORIGIN in Pages.
export async function onRequest(context) {
  const configured = context.env.API_ORIGIN;
  let origin;
  try {
    origin = new URL(configured);
  } catch {
    return new Response("API origin is not configured", { status: 503 });
  }
  if (origin.protocol !== "https:" || origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash) {
    return new Response("API origin is invalid", { status: 503 });
  }

  const target = new URL(context.request.url);
  target.protocol = origin.protocol;
  target.host = origin.host;
  const proxyRequest = new Request(target.toString(), context.request);
  proxyRequest.headers.delete("host");
  proxyRequest.headers.delete("x-forwarded-host");
  let upstream;
  try {
    upstream = await fetch(proxyRequest);
  } catch {
    return new Response("API unavailable", { status: 503 });
  }
  const headers = new Headers(upstream.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(upstream.body, { status: upstream.status, headers });
}
