import { createHmac, timingSafeEqual } from "node:crypto";

const backendUrl = process.env.BACKEND_API_URL || "http://127.0.0.1:4000";
const sessionCookie = "oms_session";
const sessionDurationSeconds = 8 * 60 * 60;

const allowedRoutes = new Map([
  ["auth", new Set(["GET", "POST"])],
  ["bootstrap", new Set(["GET"])],
  ["shops", new Set(["GET", "POST"])],
  ["products", new Set(["GET", "POST"])],
  ["users", new Set(["GET", "POST"])],
  ["orders", new Set(["GET", "POST"])],
]);

function isAllowedRoute(path, method) {
  const [resource, id, action] = path;
  const methods = allowedRoutes.get(resource);

  if (!methods) return false;
  if (path.length === 1) return methods.has(method);
  if (resource === "auth" && path.length === 2) {
    return (
      (id === "login" && method === "POST") ||
      (id === "session" && method === "GET") ||
      (id === "logout" && method === "POST")
    );
  }
  if (resource === "users" && path.length === 1) return methods.has(method);
  if (path.length === 2 && id && /^[0-9a-f-]{36}$/i.test(id)) {
    if (resource === "orders") return ["PATCH", "DELETE"].includes(method);
    if (resource === "users") return method === "PATCH";
    return ["shops", "products"].includes(resource) && method === "PATCH";
  }
  if (
    resource === "users" &&
    path.length === 3 &&
    id &&
    /^[0-9a-f-]{36}$/i.test(id) &&
    action === "password" &&
    method === "PATCH"
  ) {
    return true;
  }
  return false;
}

function getSessionSecret() {
  const secret = process.env.OMS_SESSION_SECRET;
  return secret && Buffer.byteLength(secret) >= 32 ? secret : null;
}

function getCookie(request, name) {
  const prefix = `${name}=`;
  const value = (request.headers.get("cookie") || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return value ? value.slice(prefix.length) : "";
}

function readSession(request, secret) {
  const [encodedPayload, providedSignature, ...extra] = getCookie(request, sessionCookie).split(".");
  if (!encodedPayload || !providedSignature || extra.length > 0) return null;

  const expectedSignature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest();
  const actualSignature = Buffer.from(providedSignature, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (
      !["ADMIN", "USER"].includes(session.role) ||
      typeof session.userId !== "string" ||
      typeof session.name !== "string" ||
      typeof session.email !== "string" ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now()
    ) {
      return null;
    }

    return {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
    };
  } catch {
    return null;
  }
}

function createSession(user, secret) {
  const payload = Buffer.from(JSON.stringify({
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    expiresAt: Date.now() + sessionDurationSeconds * 1000,
  })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function sessionCookieHeader(value, request, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${sessionCookie}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function proxy(request, context) {
  const { path = [] } = await context.params;
  const method = request.method.toUpperCase();
  const [resource, id] = path;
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

  if (resource === "auth" && id === "logout") {
    return new Response(null, {
      status: 204,
      headers: {
        "cache-control": "no-store",
        "clear-site-data": '"cache", "cookies"',
        "set-cookie": sessionCookieHeader("", request, 0),
      },
    });
  }

  const secret = getSessionSecret();
  if (!secret) {
    return Response.json(
      { error: "Admin sessions are not configured. Set OMS_SESSION_SECRET in frontend/.env.local." },
      { status: 503 },
    );
  }

  if (resource === "auth" && id === "session") {
    return Response.json(
      { data: readSession(request, secret) },
      { headers: { "cache-control": "no-store" } },
    );
  }

  const session = readSession(request, secret);
  const isAdmin = session?.role === "ADMIN";
  const requiresAdmin =
    (["shops", "products"].includes(resource) && method !== "GET") ||
    (resource === "users" && method !== "GET") ||
    (resource === "orders" && ["PATCH", "DELETE"].includes(method));
  if (requiresAdmin && !isAdmin) {
    return Response.json({ error: "Administrator sign-in is required for this action." }, { status: 403 });
  }
  if (resource === "users" && !isAdmin) {
    return Response.json({ error: "Administrator sign-in is required to manage users." }, { status: 403 });
  }
  if (resource === "orders" && method === "POST" && !session) {
    return Response.json({ error: "Please sign in to place an order." }, { status: 401 });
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
    if (resource === "auth" && id === "login" && upstream.ok) {
      const payload = await upstream.json();
      if (!["ADMIN", "USER"].includes(payload.data?.role)) {
        return Response.json({ error: "Sign-in failed." }, { status: 502 });
      }

      return Response.json(payload, {
        status: upstream.status,
        headers: {
          "cache-control": "no-store",
          "set-cookie": sessionCookieHeader(
            createSession(payload.data, secret),
            request,
            sessionDurationSeconds,
          ),
        },
      });
    }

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
