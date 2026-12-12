export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  allowedEmail?: string;
  requireAuth: boolean;
  sessionSecret: string;
}

export interface SessionData {
  email: string;
  name: string;
  picture?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  driveFileId?: string;
}

const OAUTH_FILE = "./data/oauth.json";
const SESSION_COOKIE = "viagem_session";
const sessions = new Map<string, SessionData>();

let cachedConfig: OAuthConfig | null = null;

export async function getOAuthConfig(): Promise<OAuthConfig> {
  if (cachedConfig) return cachedConfig;

  let fileCfg: Partial<OAuthConfig> = {};
  try {
    const raw = await Deno.readTextFile(OAUTH_FILE);
    fileCfg = JSON.parse(raw);
  } catch {
    // Optional local config file
  }

  const clientId = Deno.env.get("GOOGLE_CLIENT_ID") || fileCfg.clientId || "";
  const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET") || fileCfg.clientSecret || "";
  const allowedEmail = Deno.env.get("ALLOWED_EMAIL") || fileCfg.allowedEmail || "";
  const requireAuth =
    Deno.env.get("REQUIRE_AUTH") === "true" || fileCfg.requireAuth === true;
  const sessionSecret =
    Deno.env.get("SESSION_SECRET") || fileCfg.sessionSecret || crypto.randomUUID();

  cachedConfig = { clientId, clientSecret, allowedEmail, requireAuth, sessionSecret };
  return cachedConfig;
}

export async function saveLocalOAuthConfig(cfg: Partial<OAuthConfig>): Promise<void> {
  const current = await getOAuthConfig();
  const next: OAuthConfig = {
    ...current,
    ...cfg,
  };
  await Deno.mkdir("./data", { recursive: true });
  await Deno.writeTextFile(OAUTH_FILE, JSON.stringify(next, null, 2));
  cachedConfig = next;
}

async function signValue(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${value}.${hex}`;
}

async function verifyValue(signed: string, secret: string): Promise<string | null> {
  const idx = signed.lastIndexOf(".");
  if (idx === -1) return null;
  const value = signed.slice(0, idx);
  const expected = await signValue(value, secret);
  if (expected.length !== signed.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signed.charCodeAt(i);
  }
  return diff === 0 ? value : null;
}

export function buildGoogleAuthUrl(
  clientId: string,
  redirectUri: string,
  state: string,
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile https://www.googleapis.com/auth/drive.file",
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string,
): Promise<{
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OAuth token error: ${errText}`);
  }
  return await res.json();
}

export async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string,
): Promise<{ access_token: string; expires_in: number }> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    throw new Error("Failed to refresh Google access token");
  }
  return await res.json();
}

export async function fetchGoogleUserInfo(accessToken: string): Promise<{
  email: string;
  name: string;
  picture?: string;
}> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Failed to fetch Google userinfo");
  return await res.json();
}

export async function createSessionCookie(
  data: SessionData,
  secret: string,
  isHttps: boolean,
): Promise<string> {
  const sid = crypto.randomUUID();
  sessions.set(sid, data);
  const signed = await signValue(sid, secret);
  const secureFlag = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE}=${signed}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secureFlag}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function getSessionFromCookieHeader(
  cookieHeader: string | undefined,
  cfg: OAuthConfig,
): Promise<SessionData | null> {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((p) => p.trim());
  const match = parts.find((p) => p.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return null;

  const rawVal = match.slice(SESSION_COOKIE.length + 1);
  const sid = await verifyValue(rawVal, cfg.sessionSecret);
  if (!sid) return null;

  const session = sessions.get(sid);
  if (!session) return null;

  if (Date.now() > session.expiresAt - 60_000 && session.refreshToken && cfg.clientId) {
    try {
      const refreshed = await refreshAccessToken(
        session.refreshToken,
        cfg.clientId,
        cfg.clientSecret,
      );
      session.accessToken = refreshed.access_token;
      session.expiresAt = Date.now() + refreshed.expires_in * 1000;
    } catch {
      sessions.delete(sid);
      return null;
    }
  }

  return session;
}
