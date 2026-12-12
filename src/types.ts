export type Currency = "BRL" | "AUD" | "USD";

export interface Passenger {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  birthDate: string; // YYYY-MM-DD
  cpf: string;
  passportNumber: string;
  passportExpiry: string; // YYYY-MM-DD
  email: string;
  phone: string;
}

export interface SouvenirPerson {
  id: string;
  name: string;
  giftType: string;
  specificItem: string;
  status: "pendente" | "comprado" | "entregue";
  estimatedCostBrl: number;
  notes?: string;
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  date: string; // YYYY-MM-DD
  hotel: string;
  city: string;
  base: string;
  morning: string;
  afternoon: string;
  night: string;
  poiIds: string[];
  transportNotes?: string;
}

export interface Flight {
  id: string;
  kind: "internacional" | "domestico";
  airline: string;
  flightNumber: string;
  date: string; // YYYY-MM-DD
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  arrivalDateNote?: string;
  connectionInfo?: string;
  seat?: string;
  baggageRule: string;
  status: "emitido" | "planejado" | "cotado";
  costBrl: number;
  notes?: string;
}

export interface HotelOption {
  id: string;
  base: string;
  name: string;
  region: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  status: "selecionado" | "reservado" | "avaliando" | "descartado";
  priceTotalBrl: number;
  originalCurrency: Currency;
  originalAmount?: number;
  bookingUrl?: string;
  notes?: string;
}

export interface PointOfInterest {
  id: string;
  city: string;
  name: string;
  category:
    | "praia_calma"
    | "piscina_oceanica"
    | "cartao_postal"
    | "parque_tematico"
    | "compras"
    | "natureza"
    | "outro";
  lat: number;
  lng: number;
  isFree: boolean;
  estimatedCostAud?: number;
  mapsUrl: string;
  notes?: string;
  visited?: boolean;
}

export interface PaidTour {
  id: string;
  name: string;
  city: string;
  whenToBuy: "antecipado" | "vespera" | "no_local";
  estimatedAudMin: number;
  estimatedAudMax: number;
  status: "pendente" | "comprado" | "opcional";
  criticalNotes: string;
}

export interface BudgetItem {
  id: string;
  item: string;
  category:
    | "passagem"
    | "hospedagem"
    | "passeios"
    | "transporte"
    | "alimentacao"
    | "documentos_seguro"
    | "lembrancas"
    | "outros";
  currency: Currency;
  amount: number;
  paidAmountBrl: number;
  status: "pago" | "parcial" | "pendente" | "estimado";
  notes?: string;
}

export interface WeatherInfo {
  id: string;
  city: string;
  period: string;
  tempMinC: number;
  tempMaxC: number;
  conditions: string;
  packingTips: string;
  liveForecastNote?: string;
}

export interface ChecklistItem {
  id: string;
  dueLabel: string;
  title: string;
  category: "documento" | "reserva" | "saude" | "mala" | "financeiro";
  done: boolean;
  notes?: string;
}

export interface InsuranceAndDocs {
  visaType: string;
  visaStatus: string;
  visaNumber?: string;
  vaccineInfo: string;
  insuranceProvider: string;
  insurancePolicy?: string;
  insuranceEmergencyPhone?: string;
  esimPlan: string;
  notes?: string;
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  nights: number;
  audToBrlRate: number;
  usdToBrlRate: number;
  profileSummary: string;
  rules: string[];
  bases: string[];
  itinerary: ItineraryDay[];
  flights: Flight[];
  hotels: HotelOption[];
  pois: PointOfInterest[];
  tours: PaidTour[];
  budget: BudgetItem[];
  souvenirs: SouvenirPerson[];
  weather: WeatherInfo[];
  checklist: ChecklistItem[];
  docs: InsuranceAndDocs;
  updatedAt: string;
}

export interface PlannerDatabase {
  googleMapsApiKey?: string;
  passengers: Passenger[];
  souvenirTypes: string[];
  defaultSouvenirPeople: string[];
  activeTripId: string;
  trips: Trip[];
}
