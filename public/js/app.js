import { html, render, useEffect, useRef, useState } from "/vendor/preact-htm.js";
import { FlightsTab, HotelsTab, ItineraryTab, OverviewTab } from "./tabs_core.js";
import {
  BudgetTab,
  DocsAndChecklistTab,
  SouvenirsTab,
  ToursAndPoisTab,
  WeatherTab,
} from "./tabs_extra.js";
import {
  fetchBrowserUserInfo,
  findOrCreateBrowserDriveFile,
  requestBrowserGoogleToken,
  saveBrowserDriveFile,
} from "./drive_client.js";
import { downloadJson } from "./utils.js";

const TABS = [
  { id: "overview", label: "✨ Visão Geral" },
  { id: "itinerary", label: "🗺️ Roteiro + Mapa" },
  { id: "flights", label: "✈️ Voos" },
  { id: "hotels", label: "🏨 Hotéis" },
  { id: "tours", label: "📍 Passeios & Pontos" },
  { id: "budget", label: "💰 Soma Preços" },
  { id: "souvenirs", label: "🎁 Lembranças" },
  { id: "docs", label: "🛂 Docs & Seguro" },
  { id: "weather", label: "🌤️ Tempo" },
];

function LoginScreen({ auth, staticMode, onBrowserLogin, loginError }) {
  return html`
    <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-cyan-900 via-teal-800 to-sky-900">
      <div class="bg-white rounded-3xl shadow-2xl max-w-md w-full p-7 text-center space-y-5">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center text-2xl shadow-md">
          ✈
        </div>
        <div>
          <h1 class="text-xl font-extrabold text-slate-900">Planejador de Viagem</h1>
          <p class="text-xs text-slate-500 mt-1">
            Entre com sua conta Google para carregar e sincronizar seus dados no Google Drive.
          </p>
        </div>

        ${loginError &&
        html`
          <p class="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200">
            ${loginError}
          </p>
        `}

        ${staticMode
          ? html`
              <button
                type="button"
                onClick=${onBrowserLogin}
                class="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-cyan-800 hover:bg-cyan-900 text-white font-semibold text-sm shadow transition"
              >
                🔐 Entrar com Google
              </button>
            `
          : auth.configured
          ? html`
              <a
                href="/auth/google"
                class="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-cyan-800 hover:bg-cyan-900 text-white font-semibold text-sm shadow transition"
              >
                🔐 Entrar com Google
              </a>
            `
          : html`
              <p class="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-200">
                Credenciais OAuth não configuradas no servidor.
              </p>
            `}
      </div>
    </div>
  `;
}

function App() {
  const [auth, setAuth] = useState(null);
  const [staticMode, setStaticMode] = useState(false);
  const [browserSession, setBrowserSession] = useState(null); // { accessToken, fileId, user }
  const [loginError, setLoginError] = useState("");
  const [db, setDb] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [saveState, setSaveState] = useState("idle");
  const [showNewTrip, setShowNewTrip] = useState(false);
  const [showOAuthSetup, setShowOAuthSetup] = useState(false);
  const [oauthForm, setOauthForm] = useState({
    clientId: "",
    clientSecret: "",
    allowedEmail: "",
  });
  const [newTripForm, setNewTripForm] = useState({
    title: "",
    destination: "",
    startDate: "",
    endDate: "",
  });
  const saveTimerRef = useRef(null);

  async function init() {
    try {
      const authRes = await fetch("/auth/status");
      const contentType = authRes.headers.get("content-type") || "";
      if (authRes.ok && contentType.includes("application/json")) {
        const authData = await authRes.json();
        setAuth(authData);
        setStaticMode(false);
        if (authData.requireAuth && !authData.user) return;
        const dbRes = await fetch("/api/db");
        if (dbRes.ok) {
          setDb(await dbRes.json());
        }
        return;
      }
    } catch {
      // Fallback to static hosting mode
    }

    // Static Firebase Hosting mode: require Google Login + Drive in browser
    setStaticMode(true);
    setAuth({ configured: true, requireAuth: true, user: null });
  }

  useEffect(() => {
    init().catch((err) => console.error("Erro ao carregar:", err));
  }, []);

  async function handleBrowserGoogleLogin() {
    setLoginError("");
    try {
      const accessToken = await requestBrowserGoogleToken();
      const user = await fetchBrowserUserInfo(accessToken);
      const { fileId, db: driveDb } = await findOrCreateBrowserDriveFile(accessToken);
      setBrowserSession({ accessToken, fileId, user });
      setAuth({
        configured: true,
        requireAuth: true,
        user: {
          email: user.email,
          name: user.name,
          picture: user.picture,
          driveConnected: true,
        },
      });
      setDb(driveDb);
    } catch (err) {
      setLoginError(err.message || "Falha ao conectar com Google.");
    }
  }

  if (!auth) {
    return html`
      <div class="min-h-screen flex items-center justify-center text-cyan-800 text-sm font-medium">
        Carregando seu planejador de viagem...
      </div>
    `;
  }

  if (auth.requireAuth && !auth.user) {
    return html`
      <${LoginScreen}
        auth=${auth}
        staticMode=${staticMode}
        onBrowserLogin=${handleBrowserGoogleLogin}
        loginError=${loginError}
      />
    `;
  }

  if (!db) {
    return html`
      <div class="min-h-screen flex items-center justify-center text-cyan-800 text-sm font-medium">
        Carregando dados da viagem...
      </div>
    `;
  }

  const activeTrip =
    db.trips.find((t) => t.id === db.activeTripId) || db.trips[0];

  function persistTrip(updatedTrip) {
    const nextDb = {
      ...db,
      activeTripId: updatedTrip.id,
      trips: db.trips.map((t) => (t.id === updatedTrip.id ? updatedTrip : t)),
    };
    setDb(nextDb);
    setSaveState("saving");
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        if (staticMode && browserSession) {
          await saveBrowserDriveFile(
            browserSession.accessToken,
            browserSession.fileId,
            nextDb,
          );
          setSaveState("saved");
          return;
        }
        const res = await fetch(`/api/trips/${updatedTrip.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedTrip),
        });
        setSaveState(res.ok ? "saved" : "error");
      } catch {
        setSaveState("error");
      }
    }, 150);
  }

  function persistDb(nextDb) {
    setDb(nextDb);
    setSaveState("saving");
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        if (staticMode && browserSession) {
          await saveBrowserDriveFile(
            browserSession.accessToken,
            browserSession.fileId,
            nextDb,
          );
          setSaveState("saved");
          return;
        }
        const res = await fetch("/api/db", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextDb),
        });
        setSaveState(res.ok ? "saved" : "error");
      } catch {
        setSaveState("error");
      }
    }, 150);
  }

  async function createNewTrip(e) {
    e.preventDefault();
    if (staticMode) {
      const id = `trip-${Date.now()}`;
      const newTrip = {
        id,
        title: newTripForm.title,
        destination: newTripForm.destination,
        startDate: newTripForm.startDate,
        endDate: newTripForm.endDate,
        nights: 1,
        audToBrlRate: 3.75,
        usdToBrlRate: 5.8,
        profileSummary: "",
        rules: [],
        bases: [newTripForm.destination],
        itinerary: [],
        flights: [],
        hotels: [],
        pois: [],
        tours: [],
        budget: [],
        souvenirs: (db.defaultSouvenirPeople || []).map((name, idx) => ({
          id: `${id}-souv-${idx + 1}`,
          name,
          giftType: db.souvenirTypes?.[0] || "Chaveiros",
          specificItem: "",
          status: "pendente",
          estimatedCostBrl: 0,
        })),
        weather: [],
        checklist: [],
        docs: {
          visaType: "",
          visaStatus: "",
          vaccineInfo: "",
          insuranceProvider: "",
          esimPlan: "",
        },
        updatedAt: new Date().toISOString(),
      };
      const nextDb = {
        ...db,
        activeTripId: id,
        trips: [...db.trips, newTrip],
      };
      persistDb(nextDb);
      setShowNewTrip(false);
      setNewTripForm({ title: "", destination: "", startDate: "", endDate: "" });
      setActiveTab("overview");
      return;
    }

    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTripForm),
    });
    if (res.ok) {
      const created = await res.json();
      setDb({
        ...db,
        activeTripId: created.id,
        trips: [...db.trips, created],
      });
      setShowNewTrip(false);
      setNewTripForm({ title: "", destination: "", startDate: "", endDate: "" });
      setActiveTab("overview");
    }
  }

  async function saveOAuthSetup(e) {
    e.preventDefault();
    const res = await fetch("/auth/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(oauthForm),
    });
    if (res.ok) {
      window.location.href = "/auth/google";
    }
  }

  async function logout() {
    if (staticMode) {
      setBrowserSession(null);
      setDb(null);
      setAuth({ configured: true, requireAuth: true, user: null });
      return;
    }
    await fetch("/auth/logout", { method: "POST" });
    window.location.reload();
  }

  return html`
    <div class="min-h-screen flex flex-col">
      <header class="bg-gradient-to-r from-cyan-900 via-teal-800 to-sky-900 text-white shadow-md sticky top-0 z-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="py-3 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center font-bold text-base shadow">
                ✈
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <select
                    value=${activeTrip.id}
                    onChange=${(e) => persistDb({ ...db, activeTripId: e.target.value })}
                    class="font-bold text-white text-sm sm:text-base bg-white/10 rounded-lg px-2 py-0.5 border border-white/20 focus:outline-none cursor-pointer"
                  >
                    ${db.trips.map(
                      (t) => html`<option value=${t.id} class="text-slate-900">${t.title}</option>`,
                    )}
                  </select>
                </div>
                <p class="text-[11px] text-cyan-100 mt-0.5">${activeTrip.destination}</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class=${`px-2.5 py-1 rounded-full font-medium ${
                saveState === "saving"
                  ? "bg-amber-400/20 text-amber-100 border border-amber-300/30"
                  : saveState === "error"
                  ? "bg-rose-500/30 text-rose-100 border border-rose-300/30"
                  : "bg-emerald-400/20 text-emerald-100 border border-emerald-300/30"
              }`}>
                ${saveState === "saving"
                  ? "Salvando..."
                  : saveState === "error"
                  ? "Erro ao salvar"
                  : auth.user?.driveConnected
                  ? "☁️ Salvo no Drive"
                  : "✓ Salvo local"}
              </span>

              ${auth.user
                ? html`
                    <div class="flex items-center gap-2 bg-white/10 px-2.5 py-1 rounded-full border border-white/20">
                      ${auth.user.picture &&
                      html`<img
                        src=${auth.user.picture}
                        alt=${auth.user.name}
                        referrerpolicy="no-referrer"
                        class="w-5 h-5 rounded-full object-cover"
                      />`}
                      <span class="font-medium max-w-[130px] truncate">${auth.user.name}</span>
                      <button
                        onClick=${logout}
                        class="text-[11px] text-cyan-200 hover:text-white underline"
                      >
                        Sair
                      </button>
                    </div>
                  `
                : auth.configured
                ? html`
                    <a
                      href="/auth/google"
                      class="px-3 py-1.5 bg-white text-cyan-950 hover:bg-cyan-50 rounded-lg font-semibold shadow-sm transition"
                    >
                      🔐 Entrar com Google
                    </a>
                  `
                : html`
                    <button
                      onClick=${() => setShowOAuthSetup(!showOAuthSetup)}
                      class="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg font-medium border border-white/20 transition"
                    >
                      ☁️ Conectar Google Drive
                    </button>
                  `}

              <button
                onClick=${() => setShowNewTrip(!showNewTrip)}
                class="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg font-medium border border-white/20 transition"
              >
                + Nova Viagem
              </button>

              <button
                onClick=${() => downloadJson(`backup-viagem-${activeTrip.id}.json`, db)}
                class="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-semibold shadow-sm transition"
              >
                Backup JSON
              </button>
            </div>
          </div>

          <nav class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
            ${TABS.map(
              (tab) => html`
                <button
                  onClick=${() => setActiveTab(tab.id)}
                  class=${`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    activeTab === tab.id
                      ? "bg-white text-cyan-950 shadow-sm"
                      : "text-cyan-100 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  ${tab.label}
                </button>
              `,
            )}
          </nav>
        </div>
      </header>

      ${showOAuthSetup &&
      html`
        <div class="bg-amber-50 border-b border-amber-200">
          <form
            onSubmit=${saveOAuthSetup}
            class="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-2 text-xs"
          >
            <div class="font-bold text-amber-950">
              Conectar Google Login + Google Drive (salvo apenas no seu Mac em data/oauth.json)
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                required
                placeholder="Google Client ID (xxx.apps.googleusercontent.com)"
                value=${oauthForm.clientId}
                onInput=${(e) => setOauthForm({ ...oauthForm, clientId: e.target.value })}
                class="border border-amber-300 rounded-lg px-2.5 py-1.5 bg-white"
              />
              <input
                required
                type="password"
                placeholder="Google Client Secret"
                value=${oauthForm.clientSecret}
                onInput=${(e) => setOauthForm({ ...oauthForm, clientSecret: e.target.value })}
                class="border border-amber-300 rounded-lg px-2.5 py-1.5 bg-white"
              />
              <input
                placeholder="E-mail permitido (opcional)"
                value=${oauthForm.allowedEmail}
                onInput=${(e) => setOauthForm({ ...oauthForm, allowedEmail: e.target.value })}
                class="border border-amber-300 rounded-lg px-2.5 py-1.5 bg-white"
              />
              <div class="flex gap-2">
                <button type="submit" class="flex-1 bg-cyan-800 text-white rounded-lg font-semibold">
                  Salvar e Entrar
                </button>
                <button
                  type="button"
                  onClick=${() => setShowOAuthSetup(false)}
                  class="px-3 bg-white border border-amber-300 rounded-lg"
                >
                  ✕
                </button>
              </div>
            </div>
          </form>
        </div>
      `}

      ${showNewTrip &&
      html`
        <div class="bg-cyan-50 border-b border-cyan-200">
          <form
            onSubmit=${createNewTrip}
            class="max-w-7xl mx-auto px-4 sm:px-6 py-3 grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs"
          >
            <input
              required
              placeholder="Título (ex: Japão 2028)"
              value=${newTripForm.title}
              onInput=${(e) => setNewTripForm({ ...newTripForm, title: e.target.value })}
              class="border border-cyan-200 rounded-lg px-2.5 py-1.5 bg-white"
            />
            <input
              required
              placeholder="Destino (ex: Tóquio & Kyoto)"
              value=${newTripForm.destination}
              onInput=${(e) => setNewTripForm({ ...newTripForm, destination: e.target.value })}
              class="border border-cyan-200 rounded-lg px-2.5 py-1.5 bg-white"
            />
            <input
              required
              type="date"
              value=${newTripForm.startDate}
              onInput=${(e) => setNewTripForm({ ...newTripForm, startDate: e.target.value })}
              class="border border-cyan-200 rounded-lg px-2.5 py-1.5 bg-white"
            />
            <input
              required
              type="date"
              value=${newTripForm.endDate}
              onInput=${(e) => setNewTripForm({ ...newTripForm, endDate: e.target.value })}
              class="border border-cyan-200 rounded-lg px-2.5 py-1.5 bg-white"
            />
            <div class="flex gap-2">
              <button type="submit" class="flex-1 bg-cyan-700 text-white rounded-lg font-medium">
                Criar
              </button>
              <button
                type="button"
                onClick=${() => setShowNewTrip(false)}
                class="px-3 bg-white border border-cyan-200 rounded-lg"
              >
                ✕
              </button>
            </div>
          </form>
        </div>
      `}

      <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        ${activeTab === "overview" &&
        html`<${OverviewTab} trip=${activeTrip} db=${db} onNavigate=${setActiveTab} />`}
        ${activeTab === "itinerary" &&
        html`<${ItineraryTab}
          trip=${activeTrip}
          googleMapsApiKey=${db.googleMapsApiKey || ""}
          onUpdateTrip=${persistTrip}
        />`}
        ${activeTab === "flights" &&
        html`<${FlightsTab} trip=${activeTrip} onUpdateTrip=${persistTrip} />`}
        ${activeTab === "hotels" &&
        html`<${HotelsTab} trip=${activeTrip} onUpdateTrip=${persistTrip} />`}
        ${activeTab === "tours" &&
        html`<${ToursAndPoisTab} trip=${activeTrip} onUpdateTrip=${persistTrip} />`}
        ${activeTab === "budget" &&
        html`<${BudgetTab} trip=${activeTrip} onUpdateTrip=${persistTrip} />`}
        ${activeTab === "souvenirs" &&
        html`<${SouvenirsTab} trip=${activeTrip} db=${db} onUpdateTrip=${persistTrip} />`}
        ${activeTab === "docs" &&
        html`<${DocsAndChecklistTab}
          trip=${activeTrip}
          db=${db}
          onUpdateTrip=${persistTrip}
          onUpdateDb=${persistDb}
        />`}
        ${activeTab === "weather" &&
        html`<${WeatherTab} trip=${activeTrip} onUpdateTrip=${persistTrip} />`}
      </main>
    </div>
  `;
}

render(html`<${App} />`, document.getElementById("app"));
