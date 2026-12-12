import { Hono } from "@hono/hono";
import { serveStatic } from "@hono/hono/deno";
import {
  buildGoogleAuthUrl,
  clearSessionCookie,
  createSessionCookie,
  exchangeCodeForTokens,
  fetchGoogleUserInfo,
  getOAuthConfig,
  getSessionFromCookieHeader,
  saveLocalOAuthConfig,
} from "./src/auth.ts";
import { loadOrInitFromDrive, updateDriveFile } from "./src/drive.ts";
import { createBlankTrip, loadDatabase, saveDatabase } from "./src/store.ts";
import { createInitialSeed } from "./src/seed.ts";
import { PlannerDatabase, Trip } from "./src/types.ts";

const app = new Hono();
const oauthStates = new Set<string>();

function getOrigin(reqUrl: string, headers: Headers): string {
  const url = new URL(reqUrl);
  const proto = headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host = headers.get("x-forwarded-host") || headers.get("host") || url.host;
  return `${proto}://${host}`;
}

app.get("/api/health", (c) => c.json({ ok: true, runtime: "deno" }));

app.get("/auth/status", async (c) => {
  const cfg = await getOAuthConfig();
  const session = await getSessionFromCookieHeader(c.req.header("cookie"), cfg);
  return c.json({
    configured: Boolean(cfg.clientId && cfg.clientSecret),
    requireAuth: cfg.requireAuth,
    allowedEmail: cfg.allowedEmail || "",
    user: session
      ? {
          email: session.email,
          name: session.name,
          picture: session.picture,
          driveConnected: Boolean(session.driveFileId),
        }
      : null,
  });
});

app.post("/auth/config", async (c) => {
  const cfg = await getOAuthConfig();
  if (cfg.requireAuth) {
    return c.json({ error: "Configuração via UI desabilitada em produção" }, 403);
  }
  const body = (await c.req.json()) as {
    clientId?: string;
    clientSecret?: string;
    allowedEmail?: string;
  };
  await saveLocalOAuthConfig({
    clientId: (body.clientId || "").trim(),
    clientSecret: (body.clientSecret || "").trim(),
    allowedEmail: (body.allowedEmail || "").trim(),
  });
  return c.json({ ok: true });
});

app.get("/auth/google", async (c) => {
  const cfg = await getOAuthConfig();
  if (!cfg.clientId || !cfg.clientSecret) {
    return c.text("Google OAuth não configurado (clientId/clientSecret ausentes).", 400);
  }
  const origin = getOrigin(c.req.url, c.req.raw.headers);
  const redirectUri = `${origin}/auth/callback`;
  const state = crypto.randomUUID();
  oauthStates.add(state);
  return c.redirect(buildGoogleAuthUrl(cfg.clientId, redirectUri, state));
});

app.get("/auth/callback", async (c) => {
  const cfg = await getOAuthConfig();
  const code = c.req.query("code");
  const state = c.req.query("state");
  const error = c.req.query("error");

  if (error) return c.text(`Login cancelado/erro: ${error}`, 400);
  if (!code || !state || !oauthStates.has(state)) {
    return c.text("State OAuth inválido ou expirado.", 400);
  }
  oauthStates.delete(state);

  const origin = getOrigin(c.req.url, c.req.raw.headers);
  const redirectUri = `${origin}/auth/callback`;

  const tokens = await exchangeCodeForTokens(
    code,
    cfg.clientId,
    cfg.clientSecret,
    redirectUri,
  );
  const userInfo = await fetchGoogleUserInfo(tokens.access_token);

  if (
    cfg.allowedEmail &&
    userInfo.email.toLowerCase() !== cfg.allowedEmail.toLowerCase()
  ) {
    return c.text(
      `Acesso negado: conta ${userInfo.email} não autorizada neste planejador.`,
      403,
    );
  }

  const localDb = await loadDatabase();
  const { fileId, db: driveDb } = await loadOrInitFromDrive(
    tokens.access_token,
    localDb,
  );
  await saveDatabase(driveDb);

  const cookie = await createSessionCookie(
    {
      email: userInfo.email,
      name: userInfo.name,
      picture: userInfo.picture,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + tokens.expires_in * 1000,
      driveFileId: fileId,
    },
    cfg.sessionSecret,
    origin.startsWith("https://"),
  );

  c.header("Set-Cookie", cookie);
  return c.redirect("/");
});

app.post("/auth/logout", (c) => {
  c.header("Set-Cookie", clearSessionCookie());
  return c.json({ ok: true });
});

app.get("/api/db", async (c) => {
  const cfg = await getOAuthConfig();
  const session = await getSessionFromCookieHeader(c.req.header("cookie"), cfg);
  if (cfg.requireAuth && !session) {
    return c.json({ error: "Não autenticado" }, 401);
  }
  if (session?.accessToken && session?.driveFileId) {
    try {
      const localFallback = await loadDatabase();
      const { db } = await loadOrInitFromDrive(session.accessToken, localFallback);
      await saveDatabase(db);
      return c.json(db);
    } catch (err) {
      console.error("Erro ao ler do Drive, usando cache local:", err);
    }
  }
  const db = await loadDatabase();
  return c.json(db);
});

app.put("/api/db", async (c) => {
  const cfg = await getOAuthConfig();
  const session = await getSessionFromCookieHeader(c.req.header("cookie"), cfg);
  if (cfg.requireAuth && !session) {
    return c.json({ error: "Não autenticado" }, 401);
  }
  const incoming = (await c.req.json()) as PlannerDatabase;
  await saveDatabase(incoming);
  if (session?.accessToken && session?.driveFileId) {
    await updateDriveFile(session.accessToken, session.driveFileId, incoming);
  }
  return c.json({ ok: true });
});

app.put("/api/trips/:id", async (c) => {
  const cfg = await getOAuthConfig();
  const session = await getSessionFromCookieHeader(c.req.header("cookie"), cfg);
  if (cfg.requireAuth && !session) {
    return c.json({ error: "Não autenticado" }, 401);
  }
  const id = c.req.param("id");
  const updatedTrip = (await c.req.json()) as Trip;
  const db = await loadDatabase();
  const idx = db.trips.findIndex((t) => t.id === id);
  if (idx === -1) {
    return c.json({ error: "Trip not found" }, 404);
  }
  updatedTrip.updatedAt = new Date().toISOString();
  db.trips[idx] = updatedTrip;
  db.activeTripId = id;
  await saveDatabase(db);
  if (session?.accessToken && session?.driveFileId) {
    await updateDriveFile(session.accessToken, session.driveFileId, db);
  }
  return c.json({ ok: true, trip: updatedTrip });
});

app.post("/api/trips", async (c) => {
  const cfg = await getOAuthConfig();
  const session = await getSessionFromCookieHeader(c.req.header("cookie"), cfg);
  if (cfg.requireAuth && !session) {
    return c.json({ error: "Não autenticado" }, 401);
  }
  const payload = (await c.req.json()) as {
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
  };
  const db = await loadDatabase();
  const trip = createBlankTrip(db, payload);
  db.trips.push(trip);
  db.activeTripId = trip.id;
  await saveDatabase(db);
  if (session?.accessToken && session?.driveFileId) {
    await updateDriveFile(session.accessToken, session.driveFileId, db);
  }
  return c.json(trip, 201);
});

app.post("/api/reset-seed", async (c) => {
  const cfg = await getOAuthConfig();
  const session = await getSessionFromCookieHeader(c.req.header("cookie"), cfg);
  if (cfg.requireAuth && !session) {
    return c.json({ error: "Não autenticado" }, 401);
  }
  const seed = createInitialSeed();
  await saveDatabase(seed);
  if (session?.accessToken && session?.driveFileId) {
    await updateDriveFile(session.accessToken, session.driveFileId, seed);
  }
  return c.json(seed);
});

app.use("/*", serveStatic({ root: "./public" }));

const port = Number(Deno.env.get("PORT") ?? 8000);
console.log(`Planejador de Viagem rodando em http://localhost:${port}`);
Deno.serve({ port }, app.fetch);
