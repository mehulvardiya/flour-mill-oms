const backendUrl = process.env.BACKEND_API_URL || "http://127.0.0.1:4000";

const allowedRoutes = new Map([
  ["bootstrap", new Set(["GET"])],
  ["shops", new Set(["GET", "POST"])],
  ["products", new Set(["GET", "POST"])],
  ["orders", new Set(["GET", "POST"])],
]);

function isAllowedRoute(path, method) {
  const [resource, id, action] = path;
  const methods = allowedRoutes.get(resource);

  if (!methods) return false;
  if (path.length === 1) return methods.has(method);
  if (path.length === 2 && id && /^[0-9a-f-]{36}$/i.test(id)) {
    if (resource === "orders") return ["PATCH", "DELETE"].includes(method);
    return ["shops", "products"].includes(resource) && method === "PATCH";
  }
  return (
    resource === "orders" &&
    path.length === 3 &&
    /^[0-9a-f-]{36}$/i.test(id) &&
    action === "whatsapp" &&
    method === "PATCH"
  );
}

async function proxy(request, context) {
  const { path = [] } = await context.params;
  const method = request.method.toUpperCase();
  const origin = request.headers.get("origin");

  if (origin) {
    try {
      const requestOrigin = new URL(origin);
      const originHost = requestOrigin.hostname.replace(/^\[|\]$/g, "");
      if (
        !["http:", "https:"].includes(requestOrigin.protocol) ||
        !["127.0.0.1", "localhost", "::1"].includes(originHost) ||
        requestOrigin.host !== request.headers.get("host")
      ) {
        return Response.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
      }
    } catch {
      return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }
  if (!isAllowedRoute(path, method)) {
    return Response.json({ error: "Route not found." }, { status: 404 });
  }

  const apiKey = process.env.BACKEND_API_KEY;
  if (!apiKey || apiKey.length < 32) {
    return Response.json(
      { error: "Frontend proxy is not configured. Set BACKEND_API_KEY in frontend/.env.local." },
      { status: 503 },
    );
  }

  const target = new URL(
    `/api/${path.map((segment) => encodeURIComponent(segment)).join("/")}${new URL(request.url).search}`,
    backendUrl,
  );
  const headers = new Headers({ authorization: `Bearer ${apiKey}` });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });
    const responseHeaders = new Headers();
    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) responseHeaders.set("content-type", upstreamContentType);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Could not reach the local OMS backend:", error);
    return Response.json(
      { error: "Could not reach the local database API. Check that the backend is running." },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
