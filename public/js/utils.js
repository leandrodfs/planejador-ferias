export function formatBrl(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value || 0));
}

export function formatCurrency(value, currency = "BRL") {
  if (currency === "AUD") {
    return `AU$ ${Number(value || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (currency === "USD") {
    return `US$ ${Number(value || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return formatBrl(value);
}

export function toBrl(amount, currency, trip) {
  const num = Number(amount || 0);
  if (currency === "AUD") return num * Number(trip.audToBrlRate || 3.75);
  if (currency === "USD") return num * Number(trip.usdToBrlRate || 5.8);
  return num;
}

export function formatDateBr(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

export function getWeekdayPt(isoDate) {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T12:00:00`);
  return WEEKDAYS[d.getDay()] || "";
}

export function checkPassportSixMonthRule(expiryIso, tripEndIso) {
  if (!expiryIso || !tripEndIso) return { valid: true, monthsDiff: 12 };
  const exp = new Date(`${expiryIso}T12:00:00`);
  const end = new Date(`${tripEndIso}T12:00:00`);
  const sixMonthsAfterEnd = new Date(end);
  sixMonthsAfterEnd.setMonth(sixMonthsAfterEnd.getMonth() + 6);
  const diffDays = Math.round((exp.getTime() - end.getTime()) / (1000 * 60 * 60 * 24));
  return {
    valid: exp >= sixMonthsAfterEnd,
    diffDays,
  };
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const CATEGORY_LABELS = {
  praia_calma: "Praia / Água Calma",
  piscina_oceanica: "Piscina Oceânica",
  cartao_postal: "Cartão-Postal",
  parque_tematico: "Parque Temático",
  compras: "Compras",
  natureza: "Natureza / Trilha",
  outro: "Outro",
};

export const BUDGET_CATEGORY_LABELS = {
  passagem: "Passagens",
  hospedagem: "Hospedagens",
  passeios: "Passeios",
  transporte: "Transporte",
  alimentacao: "Alimentação & Outros",
  documentos_seguro: "Visto / Seguro / eSIM",
  lembrancas: "Lembranças",
  outros: "Outros",
};

export function getDestinationImage(name = "") {
  const lower = String(name).toLowerCase();
  if (lower.includes("whitsunday") || lower.includes("airlie") || lower.includes("whitehaven") || lower.includes("hamilton")) {
    return "/images/whitsundays.jpg";
  }
  if (lower.includes("gold coast") || lower.includes("broadbeach") || lower.includes("surfers") || lower.includes("tallebudgera") || lower.includes("currumbin") || lower.includes("movie world")) {
    return "/images/goldcoast.jpg";
  }
  if (lower.includes("sydney") || lower.includes("bondi") || lower.includes("manly") || lower.includes("shelly") || lower.includes("balmoral")) {
    return "/images/sydney.jpg";
  }
  return "/images/hero-australia.jpg";
}
