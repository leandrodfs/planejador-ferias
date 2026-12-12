import { html, useEffect, useState } from "/vendor/preact-htm.js";
import {
  BUDGET_CATEGORY_LABELS,
  CATEGORY_LABELS,
  checkPassportSixMonthRule,
  formatBrl,
  getDestinationImage,
  toBrl,
} from "./utils.js";

const CATEGORY_BADGE_COLORS = {
  praia_calma: "bg-cyan-100 text-cyan-800",
  piscina_oceanica: "bg-sky-100 text-sky-800",
  cartao_postal: "bg-amber-100 text-amber-800",
  parque_tematico: "bg-fuchsia-100 text-fuchsia-800",
  compras: "bg-rose-100 text-rose-800",
  natureza: "bg-emerald-100 text-emerald-800",
  outro: "bg-slate-100 text-slate-800",
};

export function ToursAndPoisTab({ trip, onUpdateTrip }) {
  const [cityFilter, setCityFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [newPoiName, setNewPoiName] = useState("");
  const [newPoiCity, setNewPoiCity] = useState("Sydney");

  const cities = [...new Set(trip.pois.map((p) => p.city))];
  const filteredPois = trip.pois.filter(
    (p) =>
      (cityFilter === "ALL" || p.city === cityFilter) &&
      (categoryFilter === "ALL" || p.category === categoryFilter),
  );

  function toggleTourStatus(id, status) {
    onUpdateTrip({
      ...trip,
      tours: trip.tours.map((t) => (t.id === id ? { ...t, status } : t)),
    });
  }

  function buildTourUrls(t) {
    const lower = t.name.toLowerCase();
    let official = null;
    if (lower.includes("whitehaven")) official = "https://www.cruisewhitsundays.com/";
    else if (lower.includes("movie world")) official = "https://movieworld.com.au/";
    else if (lower.includes("currumbin")) official = "https://currumbinsanctuary.com.au/";
    else if (lower.includes("icebergs")) official = "https://icebergs.com.au/";

    const viator = `https://www.viator.com/searchResults/all?text=${encodeURIComponent(t.name)}`;
    const gyg = `https://www.getyourguide.com/s/?q=${encodeURIComponent(t.name)}`;
    return { official, viator, gyg };
  }

  function addQuickPoi(e) {
    e.preventDefault();
    if (!newPoiName.trim()) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${newPoiName} ${newPoiCity}`,
    )}`;
    onUpdateTrip({
      ...trip,
      pois: [
        ...trip.pois,
        {
          id: `poi-${Date.now()}`,
          city: newPoiCity,
          name: newPoiName.trim(),
          category: "outro",
          lat: -33.8688,
          lng: 151.2093,
          isFree: true,
          mapsUrl: url,
        },
      ],
    });
    setNewPoiName("");
  }

  return html`
    <div class="space-y-6">
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div>
          <h2 class="text-lg font-bold text-slate-900">🎟️ Passeios Pagos & Estratégia de Compra</h2>
          <p class="text-xs text-slate-500">Quando comprar e observações críticas de cada atração.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-cyan-50 text-cyan-900 border-b border-cyan-100">
              <tr>
                <th class="py-2.5 px-3">Passeio / Atração</th>
                <th class="py-2.5 px-3">Quando Comprar</th>
                <th class="py-2.5 px-3">Custo Estimado</th>
                <th class="py-2.5 px-3">Status</th>
                <th class="py-2.5 px-3">Cotar / Comprar</th>
                <th class="py-2.5 px-3">Observações Críticas</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${trip.tours.map((t) => {
                const urls = buildTourUrls(t);
                return html`
                  <tr class="hover:bg-slate-50/70">
                    <td class="py-2.5 px-3 font-bold text-slate-900">
                      ${t.name}
                      <div class="text-[11px] font-normal text-slate-500">${t.city}</div>
                    </td>
                    <td class="py-2.5 px-3 capitalize font-medium text-cyan-800">
                      ${t.whenToBuy.replace("_", " ")}
                    </td>
                    <td class="py-2.5 px-3">
                      <span class="font-semibold">AU$ ${t.estimatedAudMin} – ${t.estimatedAudMax}</span>
                      <div class="text-[11px] text-slate-500">
                        (~${formatBrl(t.estimatedAudMin * trip.audToBrlRate)} – ${formatBrl(
                          t.estimatedAudMax * trip.audToBrlRate,
                        )})
                      </div>
                    </td>
                    <td class="py-2.5 px-3">
                      <select
                        value=${t.status}
                        onChange=${(e) => toggleTourStatus(t.id, e.target.value)}
                        class=${`border rounded-lg px-2 py-1 text-xs font-semibold ${
                          t.status === "comprado"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        <option value="pendente">Pendente</option>
                        <option value="comprado">Comprado</option>
                        <option value="opcional">Opcional</option>
                      </select>
                    </td>
                    <td class="py-2.5 px-3">
                      <div class="flex flex-wrap gap-1.5 min-w-[170px]">
                        ${urls.official &&
                        html`
                          <a
                            href=${urls.official}
                            target="_blank"
                            rel="noreferrer"
                            class="px-2 py-1 rounded-lg bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold transition"
                          >
                            Site Oficial ↗
                          </a>
                        `}
                        <a
                          href=${urls.viator}
                          target="_blank"
                          rel="noreferrer"
                          class="px-2 py-1 rounded-lg bg-cyan-50 text-cyan-800 hover:bg-cyan-100 border border-cyan-200 text-[11px] font-semibold transition"
                        >
                          Viator ↗
                        </a>
                        <a
                          href=${urls.gyg}
                          target="_blank"
                          rel="noreferrer"
                          class="px-2 py-1 rounded-lg bg-orange-50 text-orange-800 hover:bg-orange-100 border border-orange-200 text-[11px] font-semibold transition"
                        >
                          GetYourGuide ↗
                        </a>
                      </div>
                    </td>
                    <td class="py-2.5 px-3 text-slate-600 max-w-md">${t.criticalNotes}</td>
                  </tr>
                `;
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-slate-900">
              📍 Pontos Cadastrados (Wanderlog — ${filteredPois.length})
            </h2>
            <p class="text-xs text-slate-500">Lugares validados com link direto para o Google Maps.</p>
          </div>
          <form onSubmit=${addQuickPoi} class="flex items-center gap-2 text-xs">
            <input
              placeholder="Novo ponto..."
              value=${newPoiName}
              onInput=${(e) => setNewPoiName(e.target.value)}
              class="border border-slate-300 rounded-lg px-2.5 py-1.5"
            />
            <select
              value=${newPoiCity}
              onChange=${(e) => setNewPoiCity(e.target.value)}
              class="border border-slate-300 rounded-lg px-2 py-1.5"
            >
              ${cities.map((c) => html`<option value=${c}>${c}</option>`)}
            </select>
            <button type="submit" class="px-3 py-1.5 bg-cyan-700 text-white rounded-lg font-semibold">
              + Ponto
            </button>
          </form>
        </div>

        <div class="flex flex-wrap gap-2 text-xs">
          <select
            value=${cityFilter}
            onChange=${(e) => setCityFilter(e.target.value)}
            class="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 font-medium"
          >
            <option value="ALL">Todas as cidades</option>
            ${cities.map((c) => html`<option value=${c}>${c}</option>`)}
          </select>
          <select
            value=${categoryFilter}
            onChange=${(e) => setCategoryFilter(e.target.value)}
            class="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 font-medium"
          >
            <option value="ALL">Todas as categorias</option>
            ${Object.entries(CATEGORY_LABELS).map(
              ([k, label]) => html`<option value=${k}>${label}</option>`,
            )}
          </select>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${filteredPois.map((p) => {
            const img = getDestinationImage(p.city);
            const badgeColor = CATEGORY_BADGE_COLORS[p.category] || CATEGORY_BADGE_COLORS.outro;
            return html`
              <div class="border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between bg-white shadow-sm hover:shadow-md transition">
                <div>
                  <div class="relative h-24">
                    <img src=${img} alt=${p.city} class="w-full h-full object-cover" />
                    <div class="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <span class="absolute top-2 left-2.5 text-[11px] font-bold bg-white/90 text-slate-900 px-2 py-0.5 rounded-full">
                      ${p.city}
                    </span>
                    <span class=${`absolute top-2 right-2.5 text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      p.isFree ? "bg-emerald-500 text-white" : "bg-amber-400 text-slate-950"
                    }`}>
                      ${p.isFree ? "Gratuito" : `~AU$ ${p.estimatedCostAud || "?"}`}
                    </span>
                    <div class="absolute bottom-2 left-3 right-3 text-white font-bold text-sm drop-shadow">
                      ${p.name}
                    </div>
                  </div>
                  <div class="p-3 space-y-1.5">
                    <span class=${`inline-block text-[10px] px-2 py-0.5 rounded-full font-semibold ${badgeColor}`}>
                      ${CATEGORY_LABELS[p.category] || p.category}
                    </span>
                    ${p.notes && html`<p class="text-xs text-slate-600">${p.notes}</p>`}
                  </div>
                </div>
                <div class="px-3 pb-3 flex gap-1.5">
                  <a
                    href=${p.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    class="flex-1 inline-flex items-center justify-center py-1.5 rounded-xl bg-cyan-50 text-cyan-800 hover:bg-cyan-100 text-xs font-semibold transition"
                  >
                    Google Maps ↗
                  </a>
                  ${!p.isFree &&
                  html`
                    <a
                      href=${`https://www.viator.com/searchResults/all?text=${encodeURIComponent(p.name)}`}
                      target="_blank"
                      rel="noreferrer"
                      class="inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 text-xs font-semibold transition"
                    >
                      Cotar ↗
                    </a>
                  `}
                </div>
              </div>
            `;
          })}
        </div>
      </div>
    </div>
  `;
}

export function BudgetTab({ trip, onUpdateTrip }) {
  const [newItem, setNewItem] = useState({
    item: "",
    category: "outros",
    currency: "BRL",
    amount: 0,
    paidAmountBrl: 0,
    status: "pendente",
  });

  const totalBrl = trip.budget.reduce(
    (acc, b) => acc + toBrl(b.amount, b.currency, trip),
    0,
  );
  const totalPaid = trip.budget.reduce(
    (acc, b) => acc + Number(b.paidAmountBrl || 0),
    0,
  );
  const totalRemaining = totalBrl - totalPaid;

  function updateBudgetItem(id, patch) {
    onUpdateTrip({
      ...trip,
      budget: trip.budget.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  }

  function removeBudgetItem(id) {
    onUpdateTrip({
      ...trip,
      budget: trip.budget.filter((b) => b.id !== id),
    });
  }

  function addBudgetItem(e) {
    e.preventDefault();
    if (!newItem.item.trim()) return;
    onUpdateTrip({
      ...trip,
      budget: [
        ...trip.budget,
        {
          id: `bud-${Date.now()}`,
          ...newItem,
          amount: Number(newItem.amount || 0),
          paidAmountBrl: Number(newItem.paidAmountBrl || 0),
        },
      ],
    });
    setNewItem({
      item: "",
      category: "outros",
      currency: "BRL",
      amount: 0,
      paidAmountBrl: 0,
      status: "pendente",
    });
  }

  return html`
    <div class="space-y-5">
      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 class="text-lg font-bold text-slate-900">💰 Soma Preços & Controle Financeiro</h2>
          <p class="text-xs text-slate-500">Baseado na sua aba Soma Preços, com suporte a câmbio AUD/BRL.</p>
        </div>
        <div class="flex items-center gap-3 text-xs">
          <label class="flex items-center gap-1.5 bg-cyan-50 px-3 py-1.5 rounded-xl border border-cyan-200">
            <span class="text-cyan-900 font-semibold">1 AUD = R$</span>
            <input
              type="number"
              step="0.01"
              value=${trip.audToBrlRate}
              onChange=${(e) =>
                onUpdateTrip({ ...trip, audToBrlRate: Number(e.target.value || 3.75) })}
              class="w-16 bg-white border border-cyan-300 rounded px-2 py-0.5 font-bold text-cyan-950"
            />
          </label>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-2xl p-4 shadow-md">
          <div class="text-xs text-slate-300">Valor Total</div>
          <div class="text-2xl font-extrabold mt-1">${formatBrl(totalBrl)}</div>
        </div>
        <div class="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-4 shadow-md">
          <div class="text-xs text-emerald-100">Valor Pago Antecipado</div>
          <div class="text-2xl font-extrabold mt-1">${formatBrl(totalPaid)}</div>
        </div>
        <div class="bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl p-4 shadow-md">
          <div class="text-xs text-amber-100">Saldo Para Pagar</div>
          <div class="text-2xl font-extrabold mt-1">${formatBrl(totalRemaining)}</div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-cyan-50 text-cyan-900 border-b border-cyan-100">
              <tr>
                <th class="py-2.5 px-3">Item</th>
                <th class="py-2.5 px-3">Categoria</th>
                <th class="py-2.5 px-3">Moeda</th>
                <th class="py-2.5 px-3">Valor</th>
                <th class="py-2.5 px-3">Em BRL</th>
                <th class="py-2.5 px-3">Pago Antecipado (BRL)</th>
                <th class="py-2.5 px-3">Saldo Para Pagar</th>
                <th class="py-2.5 px-3"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${trip.budget.map((b) => {
                const valueBrl = toBrl(b.amount, b.currency, trip);
                const saldo = valueBrl - Number(b.paidAmountBrl || 0);
                return html`
                  <tr class="hover:bg-slate-50/70">
                    <td class="py-2 px-3 font-semibold text-slate-900">
                      <input
                        type="text"
                        value=${b.item}
                        onChange=${(e) => updateBudgetItem(b.id, { item: e.target.value })}
                        class="w-full bg-transparent border-b border-transparent focus:border-cyan-400 focus:outline-none"
                      />
                    </td>
                    <td class="py-2 px-3 text-slate-600">
                      ${BUDGET_CATEGORY_LABELS[b.category] || b.category}
                    </td>
                    <td class="py-2 px-3">
                      <select
                        value=${b.currency}
                        onChange=${(e) => updateBudgetItem(b.id, { currency: e.target.value })}
                        class="border border-slate-200 rounded px-1.5 py-1 bg-white"
                      >
                        <option value="BRL">BRL</option>
                        <option value="AUD">AUD</option>
                        <option value="USD">USD</option>
                      </select>
                    </td>
                    <td class="py-2 px-3">
                      <input
                        type="number"
                        step="0.01"
                        value=${b.amount}
                        onChange=${(e) =>
                          updateBudgetItem(b.id, { amount: Number(e.target.value || 0) })}
                        class="w-24 border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td class="py-2 px-3 font-semibold text-slate-800">${formatBrl(valueBrl)}</td>
                    <td class="py-2 px-3">
                      <input
                        type="number"
                        step="0.01"
                        value=${b.paidAmountBrl}
                        onChange=${(e) =>
                          updateBudgetItem(b.id, { paidAmountBrl: Number(e.target.value || 0) })}
                        class="w-24 border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td class=${`py-2 px-3 font-bold ${
                      saldo <= 0 ? "text-emerald-700" : "text-amber-700"
                    }`}>
                      ${formatBrl(saldo)}
                    </td>
                    <td class="py-2 px-3 text-right">
                      <button
                        onClick=${() => removeBudgetItem(b.id)}
                        class="text-rose-600 hover:underline"
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                `;
              })}
            </tbody>
            <tfoot class="bg-cyan-900 text-white font-bold text-xs">
              <tr>
                <td class="py-3 px-3" colspan="4">TOTAL GERAL</td>
                <td class="py-3 px-3">${formatBrl(totalBrl)}</td>
                <td class="py-3 px-3">${formatBrl(totalPaid)}</td>
                <td class="py-3 px-3">${formatBrl(totalRemaining)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <form onSubmit=${addBudgetItem} class="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs shadow-sm">
        <input
          required
          placeholder="Novo item (ex: eSIM Austrália)"
          value=${newItem.item}
          onInput=${(e) => setNewItem({ ...newItem, item: e.target.value })}
          class="sm:col-span-2 border border-slate-300 rounded-lg px-2.5 py-1.5"
        />
        <select
          value=${newItem.category}
          onChange=${(e) => setNewItem({ ...newItem, category: e.target.value })}
          class="border border-slate-300 rounded-lg px-2 py-1.5"
        >
          ${Object.entries(BUDGET_CATEGORY_LABELS).map(
            ([k, label]) => html`<option value=${k}>${label}</option>`,
          )}
        </select>
        <select
          value=${newItem.currency}
          onChange=${(e) => setNewItem({ ...newItem, currency: e.target.value })}
          class="border border-slate-300 rounded-lg px-2 py-1.5"
        >
          <option value="BRL">BRL</option>
          <option value="AUD">AUD</option>
          <option value="USD">USD</option>
        </select>
        <input
          type="number"
          step="0.01"
          placeholder="Valor"
          value=${newItem.amount}
          onInput=${(e) => setNewItem({ ...newItem, amount: e.target.value })}
          class="border border-slate-300 rounded-lg px-2.5 py-1.5"
        />
        <button type="submit" class="bg-cyan-700 text-white rounded-xl font-semibold py-1.5">
          + Adicionar
        </button>
      </form>
    </div>
  `;
}

export function SouvenirsTab({ trip, db, onUpdateTrip }) {
  const [newName, setNewName] = useState("");
  const [filter, setFilter] = useState("ALL");

  const filtered =
    filter === "ALL" ? trip.souvenirs : trip.souvenirs.filter((s) => s.status === filter);

  const totalSpent = trip.souvenirs.reduce(
    (acc, s) => acc + Number(s.estimatedCostBrl || 0),
    0,
  );

  function updateSouvenir(id, patch) {
    onUpdateTrip({
      ...trip,
      souvenirs: trip.souvenirs.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  }

  function addPerson(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    onUpdateTrip({
      ...trip,
      souvenirs: [
        ...trip.souvenirs,
        {
          id: `souv-${Date.now()}`,
          name: newName.trim(),
          giftType: db.souvenirTypes[0] || "Chaveiros",
          specificItem: "",
          status: "pendente",
          estimatedCostBrl: 0,
        },
      ],
    });
    setNewName("");
  }

  return html`
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-slate-900">
            🎁 Lembranças (${trip.souvenirs.length} pessoas)
          </h2>
          <p class="text-xs text-slate-500">
            Sua lista padrão pré-carregada. Total alocado: <strong>${formatBrl(totalSpent)}</strong>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 text-xs">
          <select
            value=${filter}
            onChange=${(e) => setFilter(e.target.value)}
            class="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-medium"
          >
            <option value="ALL">Todos</option>
            <option value="pendente">Pendentes</option>
            <option value="comprado">Comprados</option>
            <option value="entregue">Entregues</option>
          </select>
          <form onSubmit=${addPerson} class="flex items-center gap-1.5">
            <input
              placeholder="Adicionar pessoa..."
              value=${newName}
              onInput=${(e) => setNewName(e.target.value)}
              class="border border-slate-300 rounded-lg px-2.5 py-1.5"
            />
            <button type="submit" class="px-3 py-1.5 bg-cyan-700 text-white rounded-lg font-semibold">
              + Pessoa
            </button>
          </form>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-amber-50 text-amber-950 border-b border-amber-100">
              <tr>
                <th class="py-2.5 px-3">Nome</th>
                <th class="py-2.5 px-3">Tipo de Lembrança</th>
                <th class="py-2.5 px-3">Item Específico</th>
                <th class="py-2.5 px-3">Status</th>
                <th class="py-2.5 px-3">Valor (BRL)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${filtered.map(
                (s) => html`
                  <tr class="hover:bg-slate-50/70">
                    <td class="py-2 px-3 font-bold text-slate-900">${s.name}</td>
                    <td class="py-2 px-3">
                      <select
                        value=${s.giftType}
                        onChange=${(e) => updateSouvenir(s.id, { giftType: e.target.value })}
                        class="border border-slate-200 rounded-lg px-2 py-1 bg-white"
                      >
                        ${db.souvenirTypes.map((t) => html`<option value=${t}>${t}</option>`)}
                      </select>
                    </td>
                    <td class="py-2 px-3">
                      <input
                        placeholder="Ex: Chaveiro Opera House"
                        value=${s.specificItem}
                        onChange=${(e) => updateSouvenir(s.id, { specificItem: e.target.value })}
                        class="w-full border border-slate-200 rounded-lg px-2 py-1"
                      />
                    </td>
                    <td class="py-2 px-3">
                      <select
                        value=${s.status}
                        onChange=${(e) => updateSouvenir(s.id, { status: e.target.value })}
                        class=${`border rounded-lg px-2 py-1 font-semibold ${
                          s.status === "entregue"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : s.status === "comprado"
                            ? "bg-cyan-50 border-cyan-200 text-cyan-800"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        <option value="pendente">Pendente</option>
                        <option value="comprado">Comprado</option>
                        <option value="entregue">Entregue</option>
                      </select>
                    </td>
                    <td class="py-2 px-3">
                      <input
                        type="number"
                        step="1"
                        value=${s.estimatedCostBrl}
                        onChange=${(e) =>
                          updateSouvenir(s.id, {
                            estimatedCostBrl: Number(e.target.value || 0),
                          })}
                        class="w-20 border border-slate-200 rounded-lg px-2 py-1"
                      />
                    </td>
                  </tr>
                `,
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

export function DocsAndChecklistTab({ trip, db, onUpdateTrip, onUpdateDb }) {
  const [newTask, setNewTask] = useState({ dueLabel: "", title: "" });
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");
  const [showSensitive, setShowSensitive] = useState(false);
  const pax = db.passengers[0];

  function copyText(key, value) {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1500);
  }

  function updatePassenger(patch) {
    if (!pax) return;
    onUpdateDb({
      ...db,
      passengers: [{ ...pax, ...patch }, ...db.passengers.slice(1)],
    });
  }

  function toggleTask(id) {
    onUpdateTrip({
      ...trip,
      checklist: trip.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    });
  }

  function updateTask(id, patch) {
    onUpdateTrip({
      ...trip,
      checklist: trip.checklist.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  }

  function removeTask(id) {
    onUpdateTrip({
      ...trip,
      checklist: trip.checklist.filter((c) => c.id !== id),
    });
  }

  function addTask(e) {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    onUpdateTrip({
      ...trip,
      checklist: [
        ...trip.checklist,
        {
          id: `chk-${Date.now()}`,
          dueLabel: newTask.dueLabel || "A definir",
          title: newTask.title.trim(),
          category: "documento",
          done: false,
        },
      ],
    });
    setNewTask({ dueLabel: "", title: "" });
  }

  const passportCheck = pax
    ? checkPassportSixMonthRule(pax.passportExpiry, trip.endDate)
    : { valid: true };

  return html`
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="space-y-4">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-base font-bold text-slate-900">🛂 Passageiro Principal</h2>
            <button
              type="button"
              onClick=${() => setShowSensitive(!showSensitive)}
              class="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
            >
              ${showSensitive ? "🙈 Ocultar dados" : "👁️ Mostrar dados"}
            </button>
          </div>
          ${pax &&
          html`
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label class="block">
                <span class="text-slate-500 font-medium">Nome Completo</span>
                <div class="flex gap-1 mt-1">
                  <input
                    value=${pax.fullName}
                    onChange=${(e) => updatePassenger({ fullName: e.target.value })}
                    class="w-full border border-slate-300 rounded-lg px-2 py-1"
                  />
                  <button
                    type="button"
                    onClick=${() => copyText("name", pax.fullName)}
                    class="px-2 bg-cyan-50 text-cyan-800 rounded-lg border border-cyan-200 font-semibold"
                  >
                    ${copiedKey === "name" ? "✓" : "Copiar"}
                  </button>
                </div>
              </label>

              <label class="block">
                <span class="text-slate-500 font-medium">CPF</span>
                <div class="flex gap-1 mt-1">
                  <input
                    type=${showSensitive ? "text" : "password"}
                    value=${pax.cpf}
                    onChange=${(e) => updatePassenger({ cpf: e.target.value })}
                    class="w-full border border-slate-300 rounded-lg px-2 py-1"
                  />
                  <button
                    type="button"
                    onClick=${() => copyText("cpf", pax.cpf)}
                    class="px-2 bg-cyan-50 text-cyan-800 rounded-lg border border-cyan-200 font-semibold"
                  >
                    ${copiedKey === "cpf" ? "✓" : "Copiar"}
                  </button>
                </div>
              </label>

              <label class="block">
                <span class="text-slate-500 font-medium">Passaporte</span>
                <div class="flex gap-1 mt-1">
                  <input
                    type=${showSensitive ? "text" : "password"}
                    value=${pax.passportNumber}
                    onChange=${(e) => updatePassenger({ passportNumber: e.target.value })}
                    class="w-full border border-slate-300 rounded-lg px-2 py-1 font-mono"
                  />
                  <button
                    type="button"
                    onClick=${() => copyText("pp", pax.passportNumber)}
                    class="px-2 bg-cyan-50 text-cyan-800 rounded-lg border border-cyan-200 font-semibold"
                  >
                    ${copiedKey === "pp" ? "✓" : "Copiar"}
                  </button>
                </div>
              </label>

              <label class="block">
                <span class="text-slate-500 font-medium">Vencimento Passaporte</span>
                <input
                  type="date"
                  value=${pax.passportExpiry}
                  onChange=${(e) => updatePassenger({ passportExpiry: e.target.value })}
                  class=${`w-full mt-1 border rounded-lg px-2 py-1 ${
                    !passportCheck.valid
                      ? "border-amber-400 bg-amber-50 text-amber-900 font-bold"
                      : "border-slate-300"
                  }`}
                />
              </label>

              <label class="block">
                <span class="text-slate-500 font-medium">Data de Nascimento</span>
                <input
                  type=${showSensitive ? "date" : "password"}
                  value=${pax.birthDate}
                  onChange=${(e) => updatePassenger({ birthDate: e.target.value })}
                  class="w-full mt-1 border border-slate-300 rounded-lg px-2 py-1"
                />
              </label>

              <label class="block">
                <span class="text-slate-500 font-medium">Celular</span>
                <input
                  type=${showSensitive ? "text" : "password"}
                  value=${pax.phone}
                  onChange=${(e) => updatePassenger({ phone: e.target.value })}
                  class="w-full mt-1 border border-slate-300 rounded-lg px-2 py-1"
                />
              </label>

              <label class="block sm:col-span-2">
                <span class="text-slate-500 font-medium">E-mail</span>
                <input
                  type=${showSensitive ? "text" : "password"}
                  value=${pax.email}
                  onChange=${(e) => updatePassenger({ email: e.target.value })}
                  class="w-full mt-1 border border-slate-300 rounded-lg px-2 py-1"
                />
              </label>
            </div>
          `}
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 text-xs">
          <h2 class="text-base font-bold text-slate-900">🛡️ Seguro, Visto, Vacina & eSIM</h2>
          <label class="block">
            <span class="text-slate-500 font-medium">Visto</span>
            <input
              value=${trip.docs.visaType}
              onChange=${(e) =>
                onUpdateTrip({ ...trip, docs: { ...trip.docs, visaType: e.target.value } })}
              class="w-full mt-1 border border-slate-300 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label class="block">
            <span class="text-slate-500 font-medium">Status do Visto</span>
            <input
              value=${trip.docs.visaStatus}
              onChange=${(e) =>
                onUpdateTrip({ ...trip, docs: { ...trip.docs, visaStatus: e.target.value } })}
              class="w-full mt-1 border border-slate-300 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <label class="block">
            <span class="text-slate-500 font-medium">Vacina (CIVP)</span>
            <input
              value=${trip.docs.vaccineInfo}
              onChange=${(e) =>
                onUpdateTrip({ ...trip, docs: { ...trip.docs, vaccineInfo: e.target.value } })}
              class="w-full mt-1 border border-slate-300 rounded-lg px-2.5 py-1.5"
            />
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="block">
              <span class="text-slate-500 font-medium">Seguro Viagem</span>
              <input
                value=${trip.docs.insuranceProvider}
                onChange=${(e) =>
                  onUpdateTrip({
                    ...trip,
                    docs: { ...trip.docs, insuranceProvider: e.target.value },
                  })}
                class="w-full mt-1 border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
            </label>
            <label class="block">
              <span class="text-slate-500 font-medium">eSIM / Chip</span>
              <input
                value=${trip.docs.esimPlan}
                onChange=${(e) =>
                  onUpdateTrip({ ...trip, docs: { ...trip.docs, esimPlan: e.target.value } })}
                class="w-full mt-1 border border-slate-300 rounded-lg px-2.5 py-1.5"
              />
            </label>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">✅ Checklist Cronológico Pré-Viagem</h2>
          <p class="text-xs text-slate-500">
            ${trip.checklist.filter((c) => c.done).length} de ${trip.checklist.length} concluídos
          </p>
        </div>

        <div class="space-y-2">
          ${trip.checklist.map((c) => {
            const isEditing = editingTaskId === c.id;
            return html`
              <div class="p-3 rounded-xl border border-slate-100 hover:bg-cyan-50/40 transition">
                ${isEditing
                  ? html`
                      <div class="space-y-2 text-xs">
                        <div class="flex gap-2">
                          <input
                            placeholder="Prazo"
                            value=${c.dueLabel}
                            onChange=${(e) => updateTask(c.id, { dueLabel: e.target.value })}
                            class="w-28 border border-slate-300 rounded-lg px-2 py-1 font-semibold"
                          />
                          <input
                            placeholder="Título da tarefa"
                            value=${c.title}
                            onChange=${(e) => updateTask(c.id, { title: e.target.value })}
                            class="flex-1 border border-slate-300 rounded-lg px-2 py-1 font-semibold"
                          />
                        </div>
                        <div class="flex gap-2 items-center">
                          <input
                            placeholder="Observações (opcional)"
                            value=${c.notes || ""}
                            onChange=${(e) => updateTask(c.id, { notes: e.target.value })}
                            class="flex-1 border border-slate-300 rounded-lg px-2 py-1"
                          />
                          <button
                            type="button"
                            onClick=${() => setEditingTaskId(null)}
                            class="px-3 py-1 bg-cyan-700 text-white rounded-lg font-semibold"
                          >
                            OK
                          </button>
                        </div>
                      </div>
                    `
                  : html`
                      <div class="flex items-start justify-between gap-2">
                        <label class="flex items-start gap-3 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked=${c.done}
                            onChange=${() => toggleTask(c.id)}
                            class="mt-0.5 rounded border-slate-300"
                          />
                          <div class="text-xs flex-1">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="px-2 py-0.5 bg-cyan-100 text-cyan-800 font-bold rounded-md text-[11px]">
                                ${c.dueLabel}
                              </span>
                              <span class=${c.done ? "line-through text-slate-400" : "font-semibold text-slate-800"}>
                                ${c.title}
                              </span>
                            </div>
                            ${c.notes && html`<p class="text-slate-500 mt-1">${c.notes}</p>`}
                          </div>
                        </label>
                        <div class="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick=${() => setEditingTaskId(c.id)}
                            title="Editar tarefa"
                            class="px-2 py-1 text-xs text-slate-500 hover:text-cyan-700 hover:bg-white rounded-lg"
                          >
                            ✏️
                          </button>
                          <button
                            type="button"
                            onClick=${() => removeTask(c.id)}
                            title="Remover tarefa"
                            class="px-2 py-1 text-xs text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    `}
              </div>
            `;
          })}
        </div>

        <form onSubmit=${addTask} class="flex gap-2 text-xs pt-2 border-t border-slate-100">
          <input
            placeholder="Prazo (ex: Abr/2027)"
            value=${newTask.dueLabel}
            onInput=${(e) => setNewTask({ ...newTask, dueLabel: e.target.value })}
            class="w-28 border border-slate-300 rounded-lg px-2 py-1.5"
          />
          <input
            required
            placeholder="Nova tarefa..."
            value=${newTask.title}
            onInput=${(e) => setNewTask({ ...newTask, title: e.target.value })}
            class="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5"
          />
          <button type="submit" class="px-3.5 py-1.5 bg-cyan-700 text-white rounded-lg font-semibold">
            +
          </button>
        </form>
      </div>
    </div>
  `;
}

const CITY_COORDS = {
  sydney: { lat: -33.8688, lng: 151.2093 },
  airlie: { lat: -20.2679, lng: 148.7169 },
  whitsundays: { lat: -20.2679, lng: 148.7169 },
  "gold coast": { lat: -28.0167, lng: 153.4 },
};

function decodeWmoWeather(code) {
  if (code === 0) return { icon: "☀️", label: "Céu limpo" };
  if (code <= 3) return { icon: "⛅", label: "Parcialmente nublado" };
  if (code <= 48) return { icon: "🌫️", label: "Neblina" };
  if (code <= 67) return { icon: "🌧️", label: "Chuva" };
  if (code <= 77) return { icon: "🌨️", label: "Neve" };
  if (code <= 82) return { icon: "🌦️", label: "Pancadas de chuva" };
  return { icon: "⛈️", label: "Tempestade" };
}

async function resolveCityCoords(cityName) {
  const lower = cityName.toLowerCase();
  for (const [key, coords] of Object.entries(CITY_COORDS)) {
    if (lower.includes(key)) return coords;
  }
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=pt`,
  );
  const data = await res.json();
  if (data.results?.[0]) {
    return { lat: data.results[0].latitude, lng: data.results[0].longitude };
  }
  return null;
}

function getStayDatesForWeather(trip, weatherCity) {
  const lower = weatherCity.toLowerCase();
  const matchingDays = trip.itinerary.filter((d) => {
    const cityLower = (d.city || "").toLowerCase();
    const baseLower = (d.base || "").toLowerCase();
    if (lower.includes("sydney")) {
      return baseLower.includes("sydney");
    }
    if (lower.includes("airlie") || lower.includes("whitsunday")) {
      return baseLower.includes("airlie") || baseLower.includes("whitsunday") || cityLower.includes("whitsunday");
    }
    if (lower.includes("gold coast")) {
      return baseLower.includes("gold coast") || cityLower.includes("gold coast");
    }
    return cityLower.includes(lower) || baseLower.includes(lower);
  });

  if (matchingDays.length === 0) return [];
  return [...new Set(matchingDays.map((d) => d.date))].sort();
}

export function WeatherTab({ trip }) {
  const [stayWeatherMap, setStayWeatherMap] = useState({});
  const [loading, setLoading] = useState(false);

  async function fetchStayWeather() {
    setLoading(true);
    const today = new Date();
    const maxForecastDate = new Date(today);
    maxForecastDate.setDate(today.getDate() + 15);
    const maxForecastIso = maxForecastDate.toISOString().slice(0, 10);

    const next = {};
    await Promise.all(
      trip.weather.map(async (w) => {
        try {
          const coords = await resolveCityCoords(w.city);
          const stayDates = getStayDatesForWeather(trip, w.city);
          if (!coords || stayDates.length === 0) return;

          const startDate = stayDates[0];
          const endDate = stayDates[stayDates.length - 1];
          const isForecastAvailable = endDate <= maxForecastIso;

          let days = [];
          let mode = "forecast";
          let refYear = null;

          if (isForecastAvailable) {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${startDate}&end_date=${endDate}`;
            const res = await fetch(url);
            const data = await res.json();
            const mapByDate = {};
            (data.daily?.time || []).forEach((dt, idx) => {
              mapByDate[dt] = {
                date: dt,
                min: Math.round(data.daily.temperature_2m_min[idx]),
                max: Math.round(data.daily.temperature_2m_max[idx]),
                rainLabel: `💧 ${data.daily.precipitation_probability_max?.[idx] ?? 0}%`,
                info: decodeWmoWeather(data.daily.weather_code[idx]),
              };
            });
            days = stayDates.map((dt) => mapByDate[dt]).filter(Boolean);
          } else {
            mode = "historical";
            const lastCompleteYear = today.getFullYear() - (Number(endDate.slice(5, 7)) > today.getMonth() + 1 ? 1 : 0);
            refYear = Math.min(lastCompleteYear, Number(startDate.slice(0, 4)) - 1);
            const histStart = `${refYear}-${startDate.slice(5)}`;
            const histEnd = `${refYear}-${endDate.slice(5)}`;

            const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${coords.lat}&longitude=${coords.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&start_date=${histStart}&end_date=${histEnd}`;
            const res = await fetch(url);
            const data = await res.json();
            const mapByMonthDay = {};
            (data.daily?.time || []).forEach((dt, idx) => {
              const md = dt.slice(5);
              const precip = Number(data.daily.precipitation_sum?.[idx] ?? 0);
              mapByMonthDay[md] = {
                min: Math.round(data.daily.temperature_2m_min[idx]),
                max: Math.round(data.daily.temperature_2m_max[idx]),
                rainLabel: precip > 0.5 ? `🌧️ ${precip.toFixed(1)}mm` : "☀️ 0mm",
                info: decodeWmoWeather(data.daily.weather_code[idx]),
              };
            });
            days = stayDates
              .map((dt) => {
                const entry = mapByMonthDay[dt.slice(5)];
                return entry ? { date: dt, ...entry } : null;
              })
              .filter(Boolean);
          }

          next[w.id] = { mode, refYear, days };
        } catch {
          next[w.id] = { error: true };
        }
      }),
    );
    setStayWeatherMap(next);
    setLoading(false);
  }

  useEffect(() => {
    fetchStayWeather();
  }, [trip.id]);

  return html`
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-slate-900">🌤️ Previsão para os Dias da Viagem</h2>
          <p class="text-xs text-slate-500">
            Exibe a previsão exata dos dias em que você estará em cada cidade (via <strong>Open-Meteo</strong>; quando falta mais de 16 dias, usa o histórico real dos mesmos dias do ano anterior).
          </p>
        </div>
        <button
          type="button"
          onClick=${fetchStayWeather}
          disabled=${loading}
          class="px-3.5 py-2 bg-cyan-700 hover:bg-cyan-800 disabled:opacity-60 text-white text-xs font-semibold rounded-xl shadow-sm transition"
        >
          ${loading ? "Carregando..." : "🔄 Atualizar datas"}
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        ${trip.weather.map((w) => {
          const img = getDestinationImage(w.city);
          const stay = stayWeatherMap[w.id];
          return html`
            <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm text-xs flex flex-col">
              <div class="relative h-36">
                <img src=${img} alt=${w.city} class="w-full h-full object-cover" />
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                <span class="absolute top-3 right-3 px-2.5 py-1 bg-white/95 text-cyan-900 rounded-full font-extrabold shadow-sm">
                  Média ${w.period.split(" ")[0]}: ${w.tempMinC}°–${w.tempMaxC}°C
                </span>
                <div class="absolute bottom-3 left-3.5 text-white">
                  <h3 class="font-bold text-base drop-shadow">${w.city}</h3>
                  <div class="text-[11px] text-cyan-100">${w.period}</div>
                </div>
              </div>

              <div class="p-4 space-y-3 flex-1">
                <p class="text-slate-700 leading-relaxed">${w.conditions}</p>

                <div class="bg-amber-50 rounded-xl p-3 border border-amber-100">
                  <span class="font-bold text-amber-900">🎒 Mala & Cuidados:</span>
                  <p class="text-amber-800 mt-0.5">${w.packingTips}</p>
                </div>

                <div class="bg-sky-50/80 rounded-xl p-3 border border-sky-200/80 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-sky-950">
                      ${stay?.mode === "forecast"
                        ? "📅 Previsão Oficial dos Seus Dias"
                        : `📅 Seus Dias (Ref. real ${stay?.refYear || "anterior"})`}
                    </span>
                  </div>

                  ${!stay &&
                  html`<p class="text-[11px] text-slate-500">Carregando datas da estadia...</p>`}

                  ${stay?.mode === "historical" &&
                  html`
                    <p class="text-[10px] text-sky-800">
                      Previsão oficial libera 16 dias antes. Abaixo o clima real registrado nesses mesmos dias em ${stay.refYear}:
                    </p>
                  `}

                  ${stay &&
                  !stay.error &&
                  html`
                    <div class="space-y-1.5 pt-1">
                      ${stay.days.map((d) => {
                        const [, m, day] = d.date.split("-");
                        const dt = new Date(`${d.date}T12:00:00`);
                        const wd = dt.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
                        return html`
                          <div class="flex items-center justify-between bg-white/90 rounded-lg px-2.5 py-1.5 border border-sky-100">
                            <div class="flex items-center gap-2">
                              <span class="font-bold text-slate-800 w-16 capitalize">${day}/${m} (${wd})</span>
                              <span class="text-sm">${d.info.icon}</span>
                              <span class="text-[11px] text-slate-600">${d.info.label}</span>
                            </div>
                            <div class="flex items-center gap-2 font-semibold">
                              <span class="text-slate-900">${d.min}°–${d.max}°C</span>
                              <span class="text-[10px] text-sky-700">${d.rainLabel}</span>
                            </div>
                          </div>
                        `;
                      })}
                    </div>
                  `}

                  ${stay?.error &&
                  html`<p class="text-[11px] text-rose-600">Não foi possível consultar os dados para estas datas.</p>`}
                </div>

                <a
                  href=${`https://www.accuweather.com/pt/search-locations?query=${encodeURIComponent(w.city)}`}
                  target="_blank"
                  rel="noreferrer"
                  class="inline-flex items-center justify-center w-full py-2 rounded-xl bg-orange-50 text-orange-800 hover:bg-orange-100 border border-orange-200 text-xs font-semibold transition"
                >
                  ☀️ Ver no AccuWeather ↗
                </a>
              </div>
            </div>
          `;
        })}
      </div>
    </div>
  `;
}
