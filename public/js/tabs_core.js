import { html, useState } from "/vendor/preact-htm.js";
import { TripMap } from "./map.js";
import {
  checkPassportSixMonthRule,
  formatBrl,
  formatCurrency,
  formatDateBr,
  getDestinationImage,
  getWeekdayPt,
  toBrl,
} from "./utils.js";

export function OverviewTab({ trip, db, onNavigate }) {
  const totalBrl = trip.budget.reduce(
    (acc, item) => acc + toBrl(item.amount, item.currency, trip),
    0,
  );
  const totalPaid = trip.budget.reduce(
    (acc, item) => acc + Number(item.paidAmountBrl || 0),
    0,
  );
  const remaining = Math.max(0, totalBrl - totalPaid);
  const paidPct = totalBrl > 0 ? Math.min(100, Math.round((totalPaid / totalBrl) * 100)) : 0;

  const pendingChecklist = trip.checklist.filter((c) => !c.done);
  const boughtSouvenirs = trip.souvenirs.filter((s) => s.status !== "pendente").length;

  const pax = db.passengers[0];
  const passportCheck = pax
    ? checkPassportSixMonthRule(pax.passportExpiry, trip.endDate)
    : { valid: true };

  const basesCards = [
    {
      title: "Sydney (Ida & Volta)",
      subtitle: "5 noites + 1 noite • Opera House, Shelly Beach & Balmoral",
      img: "/images/sydney.jpg",
      badge: "13–18 Mai & 26–27 Mai",
      color: "from-cyan-600/85 to-sky-900/90",
    },
    {
      title: "Airlie Beach & Whitsundays",
      subtitle: "3 noites • Whitehaven Beach, Hill Inlet & Lagoa",
      img: "/images/whitsundays.jpg",
      badge: "18–21 Mai",
      color: "from-teal-600/85 to-emerald-900/90",
    },
    {
      title: "Gold Coast",
      subtitle: "5 noites • Tallebudgera Creek, Currumbin & Movie World",
      img: "/images/goldcoast.jpg",
      badge: "21–26 Mai",
      color: "from-amber-600/85 to-orange-900/90",
    },
  ];

  return html`
    <div class="space-y-6">
      <div class="relative rounded-2xl overflow-hidden shadow-lg border border-cyan-200/60 h-56 sm:h-64">
        <img
          src="/images/hero-australia.jpg"
          alt="Austrália"
          class="w-full h-full object-cover"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-transparent" />
        <div class="absolute inset-0 p-5 sm:p-7 flex flex-col justify-between text-white">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold border border-white/25">
              🌏 ${trip.destination}
            </span>
            <span class="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-bold shadow">
              ${formatDateBr(trip.startDate)} – ${formatDateBr(trip.endDate)} (${trip.nights} noites)
            </span>
          </div>
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow">
              ${trip.title}
            </h1>
            <p class="text-xs sm:text-sm text-cyan-100 mt-1 max-w-2xl">
              ${trip.profileSummary}
            </p>
          </div>
        </div>
      </div>

      ${!passportCheck.valid &&
      html`
        <div class="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div class="flex items-start gap-3">
            <span class="text-xl">⚠️</span>
            <div>
              <p class="font-bold text-amber-900 text-sm">
                Alerta de Passaporte (Regra dos 6 meses)
              </p>
              <p class="text-xs text-amber-800 mt-0.5">
                O passaporte principal vence em
                <strong> ${formatDateBr(pax.passportExpiry)}</strong> (${passportCheck.diffDays} dias após o retorno).
                Renovar em Jan/2027 antes de solicitar o visto!
              </p>
            </div>
          </div>
          <button
            onClick=${() => onNavigate("docs")}
            class="px-3.5 py-2 bg-amber-600 text-white text-xs font-semibold rounded-xl hover:bg-amber-700 shadow-sm shrink-0"
          >
            Ver Docs & Checklist
          </button>
        </div>
      `}

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick=${() => onNavigate("itinerary")}
          class="cursor-pointer bg-gradient-to-br from-cyan-500 to-sky-600 text-white rounded-2xl p-4 shadow-md hover:shadow-lg transition"
        >
          <p class="text-xs text-cyan-100 font-medium">Roteiro Completo</p>
          <p class="text-2xl font-extrabold mt-1">${trip.itinerary.length} dias</p>
          <p class="text-xs text-cyan-100 mt-1">${trip.nights} noites em solo australiano →</p>
        </div>

        <div
          onClick=${() => onNavigate("budget")}
          class="cursor-pointer bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-4 shadow-md hover:shadow-lg transition"
        >
          <p class="text-xs text-emerald-100 font-medium">Orçamento Total (${paidPct}% pago)</p>
          <p class="text-2xl font-extrabold mt-1">${formatBrl(totalBrl)}</p>
          <div class="w-full bg-white/25 rounded-full h-1.5 mt-2">
            <div class="bg-white h-1.5 rounded-full" style=${{ width: `${paidPct}%` }} />
          </div>
          <p class="text-[11px] text-emerald-100 mt-1">Falta: ${formatBrl(remaining)}</p>
        </div>

        <div
          onClick=${() => onNavigate("tours")}
          class="cursor-pointer bg-gradient-to-br from-violet-500 to-indigo-600 text-white rounded-2xl p-4 shadow-md hover:shadow-lg transition"
        >
          <p class="text-xs text-violet-100 font-medium">Wanderlog & Passeios</p>
          <p class="text-2xl font-extrabold mt-1">${trip.pois.length} locais</p>
          <p class="text-xs text-violet-100 mt-1">${trip.tours.length} passeios pagos mapeados →</p>
        </div>

        <div
          onClick=${() => onNavigate("souvenirs")}
          class="cursor-pointer bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl p-4 shadow-md hover:shadow-lg transition"
        >
          <p class="text-xs text-amber-100 font-medium">Checklist & Lembranças</p>
          <p class="text-2xl font-extrabold mt-1">${pendingChecklist.length} pendências</p>
          <p class="text-xs text-amber-100 mt-1">Lembranças: ${boughtSouvenirs}/${trip.souvenirs.length} resolvidas</p>
        </div>
      </div>

      <div>
        <h2 class="text-base font-bold text-slate-900 mb-3">Suas Bases na Austrália</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${basesCards.map(
            (b) => html`
              <div
                onClick=${() => onNavigate("itinerary")}
                class="cursor-pointer group relative rounded-2xl overflow-hidden h-44 shadow-md border border-slate-200"
              >
                <img
                  src=${b.img}
                  alt=${b.title}
                  class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div class=${`absolute inset-0 bg-gradient-to-t ${b.color} via-transparent to-transparent`} />
                <div class="absolute inset-0 p-4 flex flex-col justify-between text-white">
                  <span class="self-start px-2.5 py-0.5 rounded-full bg-white/25 backdrop-blur-sm text-[11px] font-semibold">
                    ${b.badge}
                  </span>
                  <div>
                    <h3 class="font-bold text-base">${b.title}</h3>
                    <p class="text-xs text-white/90 mt-0.5">${b.subtitle}</p>
                  </div>
                </div>
              </div>
            `,
          )}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <h2 class="font-bold text-slate-900 text-base mb-3 flex items-center gap-2">
            <span>🧭</span> Regras Pessoais da Viagem
          </h2>
          <ul class="space-y-2.5">
            ${trip.rules.map(
              (rule) => html`
                <li class="text-xs text-slate-700 flex items-start gap-2.5 bg-cyan-50/60 p-2.5 rounded-xl border border-cyan-100">
                  <span class="text-cyan-600 font-bold">✓</span>
                  <span>${rule}</span>
                </li>
              `,
            )}
          </ul>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div class="flex items-center justify-between mb-3">
            <h2 class="font-bold text-slate-900 text-base flex items-center gap-2">
              <span>📋</span> Próximos Prazos
            </h2>
            <button
              onClick=${() => onNavigate("docs")}
              class="text-xs text-cyan-700 hover:underline font-semibold"
            >
              Ver todos →
            </button>
          </div>
          <div class="space-y-2">
            ${pendingChecklist.slice(0, 5).map(
              (c) => html`
                <div class="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span class="px-2 py-0.5 text-[11px] font-bold bg-cyan-100 text-cyan-800 rounded-md shrink-0">
                    ${c.dueLabel}
                  </span>
                  <div class="text-xs text-slate-700">${c.title}</div>
                </div>
              `,
            )}
            ${pendingChecklist.length === 0 &&
            html`<p class="text-xs text-emerald-700 font-medium">Todas as tarefas concluídas!</p>`}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function ItineraryTab({ trip, googleMapsApiKey = "", onUpdateTrip }) {
  const [selectedBase, setSelectedBase] = useState("ALL");
  const [selectedDayId, setSelectedDayId] = useState(
    trip.itinerary[2]?.id || trip.itinerary[0]?.id || null,
  );
  const [editingDayId, setEditingDayId] = useState(null);

  const filteredDays =
    selectedBase === "ALL"
      ? trip.itinerary
      : trip.itinerary.filter((d) => d.base === selectedBase);

  const activeDay = trip.itinerary.find((d) => d.id === selectedDayId);
  const selectedDayPois = activeDay
    ? trip.pois.filter((p) => activeDay.poiIds?.includes(p.id))
    : null;

  function updateDay(dayId, patch) {
    const next = {
      ...trip,
      itinerary: trip.itinerary.map((d) => (d.id === dayId ? { ...d, ...patch } : d)),
    };
    onUpdateTrip(next);
  }

  return html`
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            onClick=${() => setSelectedBase("ALL")}
            class=${`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              selectedBase === "ALL"
                ? "bg-cyan-800 text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-cyan-50"
            }`}
          >
            Todos os dias (${trip.itinerary.length})
          </button>
          ${trip.bases.map(
            (b) => html`
              <button
                onClick=${() => setSelectedBase(b)}
                class=${`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedBase === b
                    ? "bg-cyan-600 text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-cyan-50"
                }`}
              >
                ${b}
              </button>
            `,
          )}
        </div>
        <span class="text-xs text-slate-500">
          Clique em um dia para focar os pins no mapa
        </span>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div class="xl:col-span-8 space-y-3.5">
          ${filteredDays.map((day) => {
            const isSelected = day.id === selectedDayId;
            const isEditing = day.id === editingDayId;
            const dayPois = trip.pois.filter((p) => day.poiIds?.includes(p.id));
            const thumb = getDestinationImage(day.city || day.base);

            return html`
              <div
                onClick=${() => setSelectedDayId(day.id)}
                class=${`bg-white rounded-2xl border shadow-sm transition cursor-pointer overflow-hidden ${
                  isSelected
                    ? "border-cyan-500 ring-2 ring-cyan-200"
                    : "border-slate-200 hover:border-cyan-300"
                }`}
              >
                <div class="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-slate-50 to-cyan-50/40">
                  <div class="flex flex-wrap items-center gap-2.5">
                    <img
                      src=${thumb}
                      alt=${day.city}
                      class="w-8 h-8 rounded-lg object-cover border border-white shadow-sm"
                    />
                    <span class="px-2.5 py-0.5 rounded-full bg-cyan-800 text-white text-xs font-bold">
                      Dia ${day.dayNumber}
                    </span>
                    <span class="text-sm font-bold text-slate-900">
                      ${formatDateBr(day.date)} • ${getWeekdayPt(day.date)}
                    </span>
                    <span class="text-xs px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 font-semibold">
                      ${day.city}
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-600 font-medium">
                      🏨 ${day.hotel || "Sem hotel"}
                    </span>
                    <button
                      onClick=${(e) => {
                        e.stopPropagation();
                        setEditingDayId(isEditing ? null : day.id);
                      }}
                      class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      ${isEditing ? "Fechar" : "✏️ Editar"}
                    </button>
                  </div>
                </div>

                ${isEditing
                  ? html`
                      <div class="p-4 space-y-3" onClick=${(e) => e.stopPropagation()}>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label class="block text-xs">
                            <span class="text-slate-600 font-medium">Cidade</span>
                            <input
                              type="text"
                              value=${day.city}
                              onChange=${(e) => updateDay(day.id, { city: e.target.value })}
                              class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label class="block text-xs">
                            <span class="text-slate-600 font-medium">Hotel da Noite</span>
                            <input
                              type="text"
                              value=${day.hotel}
                              onChange=${(e) => updateDay(day.id, { hotel: e.target.value })}
                              class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                          </label>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <label class="block text-xs">
                            <span class="font-semibold text-amber-900">☀️ Manhã</span>
                            <textarea
                              rows="3"
                              value=${day.morning}
                              onChange=${(e) => updateDay(day.id, { morning: e.target.value })}
                              class="mt-1 w-full rounded-lg border border-amber-200 period-morning p-2 text-xs"
                            />
                          </label>
                          <label class="block text-xs">
                            <span class="font-semibold text-emerald-900">🌴 Tarde</span>
                            <textarea
                              rows="3"
                              value=${day.afternoon}
                              onChange=${(e) => updateDay(day.id, { afternoon: e.target.value })}
                              class="mt-1 w-full rounded-lg border border-emerald-200 period-afternoon p-2 text-xs"
                            />
                          </label>
                          <label class="block text-xs">
                            <span class="font-semibold text-indigo-900">🌙 Noite</span>
                            <textarea
                              rows="3"
                              value=${day.night}
                              onChange=${(e) => updateDay(day.id, { night: e.target.value })}
                              class="mt-1 w-full rounded-lg border border-indigo-200 period-night p-2 text-xs"
                            />
                          </label>
                        </div>
                        <label class="block text-xs">
                          <span class="text-slate-600 font-medium">Transporte / Como chegar</span>
                          <input
                            type="text"
                            value=${day.transportNotes || ""}
                            onChange=${(e) => updateDay(day.id, { transportNotes: e.target.value })}
                            class="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </label>
                      </div>
                    `
                  : html`
                      <div class="p-3.5 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <div class="period-morning rounded-xl p-3 border border-amber-200/70">
                          <div class="font-bold text-amber-900 mb-1">☀️ Manhã</div>
                          <div class="text-slate-800 leading-relaxed">${day.morning || "—"}</div>
                        </div>
                        <div class="period-afternoon rounded-xl p-3 border border-emerald-200/70">
                          <div class="font-bold text-emerald-900 mb-1">🌴 Tarde</div>
                          <div class="text-slate-800 leading-relaxed">${day.afternoon || "—"}</div>
                        </div>
                        <div class="period-night rounded-xl p-3 border border-indigo-200/70">
                          <div class="font-bold text-indigo-900 mb-1">🌙 Noite</div>
                          <div class="text-slate-800 leading-relaxed">${day.night || "—"}</div>
                        </div>
                      </div>
                      ${(day.transportNotes || dayPois.length > 0) &&
                      html`
                        <div class="px-3.5 pb-3.5 flex flex-wrap items-center gap-1.5">
                          ${day.transportNotes &&
                          html`
                            <span class="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-medium">
                              🚆 ${day.transportNotes}
                            </span>
                          `}
                          ${dayPois.map(
                            (p) => html`
                              <a
                                href=${p.mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick=${(e) => e.stopPropagation()}
                                class="text-[11px] bg-cyan-50 text-cyan-800 hover:bg-cyan-100 px-2.5 py-0.5 rounded-full font-medium transition"
                              >
                                📍 ${p.name}
                              </a>
                            `,
                          )}
                        </div>
                      `}
                    `}
              </div>
            `;
          })}
        </div>

        <div class="xl:col-span-4 xl:sticky xl:top-24 space-y-3">
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5">
            <div class="flex items-center justify-between mb-2.5">
              <h3 class="text-xs font-bold text-slate-800">
                ${selectedDayPois && selectedDayPois.length > 0
                  ? `📍 Dia ${activeDay.dayNumber} (${selectedDayPois.length} pontos)`
                  : `🗺️ Mapa Geral (${trip.pois.length} pontos)`}
              </h3>
              ${selectedDayPois &&
              selectedDayPois.length > 0 &&
              html`
                <button
                  onClick=${() => setSelectedDayId(null)}
                  class="text-[11px] text-cyan-700 hover:underline font-semibold"
                >
                  Ver todos
                </button>
              `}
            </div>
            <${TripMap}
              pois=${trip.pois}
              selectedDayPois=${selectedDayPois}
              googleMapsApiKey=${googleMapsApiKey}
              height="500px"
            />
          </div>
        </div>
      </div>
    </div>
  `;
}

export function FlightsTab({ trip, onUpdateTrip }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    kind: "domestico",
    airline: "",
    flightNumber: "",
    date: trip.startDate,
    origin: "",
    destination: "",
    departureTime: "",
    arrivalTime: "",
    baggageRule: "",
    status: "planejado",
    costBrl: 0,
  });

  function addFlight(e) {
    e.preventDefault();
    const next = {
      ...trip,
      flights: [
        ...trip.flights,
        {
          id: `flt-${Date.now()}`,
          ...form,
          costBrl: Number(form.costBrl || 0),
        },
      ],
    };
    onUpdateTrip(next);
    setShowAdd(false);
  }

  function removeFlight(id) {
    onUpdateTrip({ ...trip, flights: trip.flights.filter((f) => f.id !== id) });
  }

  function updateFlight(id, patch) {
    onUpdateTrip({
      ...trip,
      flights: trip.flights.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  }

  function buildFlightUrls(f) {
    const origMatch = f.origin.match(/\b([A-Z]{3})\b/);
    const destMatch = f.destination.match(/\b([A-Z]{3})\b/);
    const orig = origMatch ? origMatch[1] : f.origin;
    const dest = destMatch ? destMatch[1] : f.destination;
    const yymmdd = (f.date || "").replace(/-/g, "").slice(2);

    const googleFlights = `https://www.google.com/travel/flights?q=${encodeURIComponent(
      `Flights from ${orig} to ${dest} on ${f.date} oneway`,
    )}`;
    const skyscanner = yymmdd
      ? `https://www.skyscanner.com.br/transporte/passagens-aereas/${orig.toLowerCase()}/${dest.toLowerCase()}/${yymmdd}/`
      : "https://www.skyscanner.com.br/";
    const jetstar = "https://www.jetstar.com/au/en/home";
    const virgin = "https://www.virginaustralia.com/au/en/";
    return { googleFlights, skyscanner, jetstar, virgin };
  }

  return html`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-bold text-slate-900">✈️ Voos Internacionais & Domésticos</h2>
          <p class="text-xs text-slate-500">Controle de trechos, horários, assentos e regras de bagagem.</p>
        </div>
        <button
          onClick=${() => setShowAdd(!showAdd)}
          class="px-3.5 py-2 bg-cyan-700 text-white text-xs font-semibold rounded-xl hover:bg-cyan-800 shadow-sm"
        >
          ${showAdd ? "Cancelar" : "+ Adicionar Voo"}
        </button>
      </div>

      ${showAdd &&
      html`
        <form onSubmit=${addFlight} class="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs shadow-sm">
          <select
            value=${form.kind}
            onChange=${(e) => setForm({ ...form, kind: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          >
            <option value="internacional">Internacional</option>
            <option value="domestico">Doméstico</option>
          </select>
          <input
            required
            placeholder="Companhia (ex: Jetstar)"
            value=${form.airline}
            onInput=${(e) => setForm({ ...form, airline: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            required
            placeholder="Nº Voo (ex: JQ 830)"
            value=${form.flightNumber}
            onInput=${(e) => setForm({ ...form, flightNumber: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            type="date"
            value=${form.date}
            onInput=${(e) => setForm({ ...form, date: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            required
            placeholder="Origem (ex: SYD)"
            value=${form.origin}
            onInput=${(e) => setForm({ ...form, origin: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            required
            placeholder="Destino (ex: PPP)"
            value=${form.destination}
            onInput=${(e) => setForm({ ...form, destination: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            placeholder="Saída (ex: 11:40)"
            value=${form.departureTime}
            onInput=${(e) => setForm({ ...form, departureTime: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            placeholder="Chegada (ex: 14:15)"
            value=${form.arrivalTime}
            onInput=${(e) => setForm({ ...form, arrivalTime: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            placeholder="Regra de bagagem"
            value=${form.baggageRule}
            onInput=${(e) => setForm({ ...form, baggageRule: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <button type="submit" class="sm:col-span-3 py-2 bg-cyan-800 text-white rounded-xl font-semibold">
            Salvar Voo
          </button>
        </form>
      `}

      <div class="space-y-3">
        ${trip.flights.map(
          (f) => html`
            <div class=${`bg-white rounded-2xl border-l-4 border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              f.kind === "internacional" ? "border-l-indigo-600" : "border-l-orange-500"
            }`}>
              <div class="space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class=${`px-2.5 py-0.5 text-[11px] font-bold rounded-full ${
                    f.kind === "internacional"
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-orange-100 text-orange-800"
                  }`}>
                    ${f.kind === "internacional" ? "Internacional" : "Doméstico"}
                  </span>
                  <span class="font-bold text-sm text-slate-900">${f.airline} • ${f.flightNumber}</span>
                  <span class="text-xs text-slate-500 font-medium">${formatDateBr(f.date)}</span>
                  <select
                    value=${f.status}
                    onChange=${(e) => updateFlight(f.id, { status: e.target.value })}
                    class=${`px-2 py-0.5 text-[11px] font-bold rounded-full border cursor-pointer ${
                      f.status === "emitido"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-amber-100 text-amber-800 border-amber-200"
                    }`}
                  >
                    <option value="emitido">EMITIDO</option>
                    <option value="cotado">COTADO</option>
                    <option value="planejado">PLANEJADO</option>
                  </select>
                </div>
                <div class="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>${f.origin}</span>
                  <span class="text-xs font-normal text-slate-500">(${f.departureTime})</span>
                  <span class="text-cyan-600">── ✈ ──▶</span>
                  <span>${f.destination}</span>
                  <span class="text-xs font-normal text-slate-500">(${f.arrivalTime})</span>
                </div>
                <div class="text-xs text-slate-600 space-y-0.5">
                  ${f.arrivalDateNote && html`<p>📅 ${f.arrivalDateNote}</p>`}
                  ${f.connectionInfo && html`<p>🔄 ${f.connectionInfo}</p>`}
                  ${f.seat && html`<p>💺 Assento: <strong>${f.seat}</strong></p>`}
                  <p>🧳 ${f.baggageRule}</p>
                  ${f.notes && html`<p class="text-slate-500 italic">${f.notes}</p>`}
                </div>
              </div>
              <div class="flex flex-col items-end justify-between gap-2 shrink-0">
                <label class="flex items-center gap-1 text-sm font-extrabold text-cyan-900">
                  <span class="text-xs font-semibold text-slate-500">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    value=${f.costBrl}
                    onChange=${(e) => updateFlight(f.id, { costBrl: Number(e.target.value || 0) })}
                    title="Editar valor em BRL"
                    class="w-24 text-right font-extrabold text-cyan-900 bg-slate-50 hover:bg-white border border-transparent hover:border-slate-300 focus:border-cyan-500 focus:bg-white rounded px-1.5 py-0.5 focus:outline-none"
                  />
                </label>

                ${f.status !== "emitido" &&
                (() => {
                  const urls = buildFlightUrls(f);
                  return html`
                    <div class="flex flex-wrap justify-end gap-1.5">
                      <a
                        href=${urls.googleFlights}
                        target="_blank"
                        rel="noreferrer"
                        class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold transition"
                      >
                        🔍 Google Flights ↗
                      </a>
                      <a
                        href=${urls.skyscanner}
                        target="_blank"
                        rel="noreferrer"
                        class="px-2 py-1 rounded-lg bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200 text-[11px] font-semibold transition"
                      >
                        Skyscanner ↗
                      </a>
                      <a
                        href=${urls.jetstar}
                        target="_blank"
                        rel="noreferrer"
                        class="px-2 py-1 rounded-lg bg-orange-50 text-orange-800 hover:bg-orange-100 border border-orange-200 text-[11px] font-semibold transition"
                      >
                        Jetstar ↗
                      </a>
                      <a
                        href=${urls.virgin}
                        target="_blank"
                        rel="noreferrer"
                        class="px-2 py-1 rounded-lg bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 text-[11px] font-semibold transition"
                      >
                        Virgin AU ↗
                      </a>
                    </div>
                  `;
                })()}

                <button
                  onClick=${() => removeFlight(f.id)}
                  class="text-xs text-rose-600 hover:underline font-medium"
                >
                  Remover
                </button>
              </div>
            </div>
          `,
        )}
      </div>
    </div>
  `;
}

export function HotelsTab({ trip, onUpdateTrip }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    base: trip.bases[0] || "",
    name: "",
    region: "",
    checkIn: trip.startDate,
    checkOut: trip.endDate,
    nights: 1,
    status: "avaliando",
    priceTotalBrl: 0,
    originalCurrency: "BRL",
    bookingUrl: "",
    notes: "",
  });

  function setStatus(id, status) {
    onUpdateTrip({
      ...trip,
      hotels: trip.hotels.map((h) => (h.id === id ? { ...h, status } : h)),
    });
  }

  function updatePrice(id, priceTotalBrl) {
    onUpdateTrip({
      ...trip,
      hotels: trip.hotels.map((h) =>
        h.id === id ? { ...h, priceTotalBrl: Number(priceTotalBrl || 0) } : h
      ),
    });
  }

  function buildCompareUrls(h) {
    const query = `${h.name} ${h.base.replace(/\(.*?\)/g, "").trim()}`.trim();
    const googleHotels = `https://www.google.com/travel/hotels?q=${encodeURIComponent(
      `${query} ${h.checkIn} to ${h.checkOut}`,
    )}`;
    const booking =
      h.bookingUrl ||
      `https://www.booking.com/searchresults.pt-br.html?ss=${encodeURIComponent(
        query,
      )}&checkin=${h.checkIn}&checkout=${h.checkOut}&group_adults=1&no_rooms=1`;
    const hoteisCom = `https://www.hoteis.com/Hotel-Search?destination=${encodeURIComponent(
      query,
    )}&startDate=${h.checkIn}&endDate=${h.checkOut}&adults=1&rooms=1`;
    return { googleHotels, booking, hoteisCom };
  }

  function addHotel(e) {
    e.preventDefault();
    onUpdateTrip({
      ...trip,
      hotels: [
        ...trip.hotels,
        {
          id: `hot-${Date.now()}`,
          ...form,
          nights: Number(form.nights || 1),
          priceTotalBrl: Number(form.priceTotalBrl || 0),
        },
      ],
    });
    setShowAdd(false);
  }

  return html`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-bold text-slate-900">🏨 Hospedagens por Base</h2>
          <p class="text-xs text-slate-500">Compare opções, salve links do Booking/Hoteis.com e acompanhe status.</p>
        </div>
        <button
          onClick=${() => setShowAdd(!showAdd)}
          class="px-3.5 py-2 bg-cyan-700 text-white text-xs font-semibold rounded-xl hover:bg-cyan-800 shadow-sm"
        >
          ${showAdd ? "Cancelar" : "+ Adicionar Hotel"}
        </button>
      </div>

      ${showAdd &&
      html`
        <form onSubmit=${addHotel} class="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs shadow-sm">
          <input
            required
            placeholder="Base (ex: Gold Coast)"
            value=${form.base}
            onInput=${(e) => setForm({ ...form, base: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            required
            placeholder="Nome do Hotel"
            value=${form.name}
            onInput=${(e) => setForm({ ...form, name: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            placeholder="Região"
            value=${form.region}
            onInput=${(e) => setForm({ ...form, region: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            type="date"
            value=${form.checkIn}
            onInput=${(e) => setForm({ ...form, checkIn: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            type="date"
            value=${form.checkOut}
            onInput=${(e) => setForm({ ...form, checkOut: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Valor Total BRL"
            value=${form.priceTotalBrl}
            onInput=${(e) => setForm({ ...form, priceTotalBrl: e.target.value })}
            class="border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <input
            placeholder="Link Booking / Hoteis.com"
            value=${form.bookingUrl}
            onInput=${(e) => setForm({ ...form, bookingUrl: e.target.value })}
            class="sm:col-span-2 border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <button type="submit" class="bg-cyan-800 text-white rounded-xl font-semibold py-1.5">
            Salvar Hotel
          </button>
        </form>
      `}

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${trip.hotels.map((h) => {
          const img = getDestinationImage(h.base);
          const isPicked = h.status === "selecionado" || h.status === "reservado";
          return html`
            <div class=${`bg-white rounded-2xl border overflow-hidden shadow-sm flex flex-col ${
              isPicked
                ? "border-emerald-400 ring-2 ring-emerald-100"
                : "border-slate-200"
            }`}>
              <div class="relative h-32">
                <img src=${img} alt=${h.base} class="w-full h-full object-cover" />
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-slate-900 text-[11px] font-bold">
                  ${h.base}
                </span>
                <select
                  value=${h.status}
                  onChange=${(e) => setStatus(h.id, e.target.value)}
                  class=${`absolute top-2.5 right-2.5 text-[11px] rounded-full px-2.5 py-0.5 font-bold shadow-sm border ${
                    isPicked
                      ? "bg-emerald-500 text-white border-emerald-400"
                      : "bg-white/95 text-slate-800 border-slate-200"
                  }`}
                >
                  <option value="selecionado" class="text-slate-900">✓ Selecionado</option>
                  <option value="reservado" class="text-slate-900">✓ Reservado</option>
                  <option value="avaliando" class="text-slate-900">Avaliando</option>
                  <option value="descartado" class="text-slate-900">Descartado</option>
                </select>
                <div class="absolute bottom-2.5 left-3 right-3 text-white">
                  <h3 class="font-bold text-sm leading-tight drop-shadow">${h.name}</h3>
                </div>
              </div>

              <div class="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                <div class="space-y-1.5">
                  <p class="text-xs text-slate-500 font-medium">📍 ${h.region}</p>
                  <div class="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
                    <span class="text-slate-600">
                      ${formatDateBr(h.checkIn)} → ${formatDateBr(h.checkOut)} (${h.nights}n)
                    </span>
                    <label class="flex items-center gap-1 font-extrabold text-cyan-900 text-sm">
                      <span class="text-xs font-semibold text-slate-500">R$</span>
                      <input
                        type="number"
                        step="0.01"
                        value=${h.priceTotalBrl}
                        onChange=${(e) => updatePrice(h.id, e.target.value)}
                        title="Editar valor cotado em BRL"
                        class="w-24 text-right font-extrabold text-cyan-900 bg-slate-50 hover:bg-white border border-transparent hover:border-slate-300 focus:border-cyan-500 focus:bg-white rounded px-1.5 py-0.5 focus:outline-none"
                      />
                    </label>
                  </div>
                  ${h.notes && html`<p class="text-xs text-slate-600 leading-relaxed">${h.notes}</p>`}
                </div>

                ${(() => {
                  const urls = buildCompareUrls(h);
                  return html`
                    <div class="space-y-1.5 pt-1">
                      <a
                        href=${urls.googleHotels}
                        target="_blank"
                        rel="noreferrer"
                        class="inline-flex items-center justify-center w-full py-2 rounded-xl bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 text-xs font-bold transition"
                      >
                        🔍 Ver menor preço (Google Hotels) ↗
                      </a>
                      <div class="grid grid-cols-2 gap-1.5">
                        <a
                          href=${urls.booking}
                          target="_blank"
                          rel="noreferrer"
                          class="inline-flex items-center justify-center py-1.5 rounded-xl bg-cyan-50 text-cyan-800 hover:bg-cyan-100 text-[11px] font-semibold transition"
                        >
                          Booking ↗
                        </a>
                        <a
                          href=${urls.hoteisCom}
                          target="_blank"
                          rel="noreferrer"
                          class="inline-flex items-center justify-center py-1.5 rounded-xl bg-rose-50 text-rose-800 hover:bg-rose-100 text-[11px] font-semibold transition"
                        >
                          Hoteis.com ↗
                        </a>
                      </div>
                    </div>
                  `;
                })()}
              </div>
            </div>
          `;
        })}
      </div>
    </div>
  `;
}
