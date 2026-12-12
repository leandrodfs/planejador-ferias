import { createInitialSeed } from "./seed.ts";
import { PlannerDatabase, Trip } from "./types.ts";

const DATA_DIR = "./data";
const DATA_FILE = "./data/planner.json";

let cachedDb: PlannerDatabase | null = null;

async function ensureDataDir(): Promise<void> {
  await Deno.mkdir(DATA_DIR, { recursive: true });
}

export async function loadDatabase(): Promise<PlannerDatabase> {
  if (cachedDb) return cachedDb;
  await ensureDataDir();
  try {
    const raw = await Deno.readTextFile(DATA_FILE);
    cachedDb = JSON.parse(raw) as PlannerDatabase;
    return cachedDb;
  } catch (err) {
    if (err instanceof Deno.errors.NotFound) {
      const seed = createInitialSeed();
      await saveDatabase(seed);
      return seed;
    }
    throw err;
  }
}

export async function saveDatabase(db: PlannerDatabase): Promise<void> {
  cachedDb = db;
  await ensureDataDir();
  const tempFile = `${DATA_FILE}.tmp`;
  await Deno.writeTextFile(tempFile, JSON.stringify(db, null, 2));
  await Deno.rename(tempFile, DATA_FILE);
}

export function createBlankTrip(
  db: PlannerDatabase,
  payload: { title: string; destination: string; startDate: string; endDate: string },
): Trip {
  const id = `trip-${Date.now()}`;
  const start = new Date(`${payload.startDate}T12:00:00`);
  const end = new Date(`${payload.endDate}T12:00:00`);
  const diffDays = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
  );

  const itinerary = Array.from({ length: diffDays }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return {
      id: `${id}-day-${i + 1}`,
      dayNumber: i + 1,
      date: iso,
      hotel: "",
      city: payload.destination,
      base: payload.destination,
      morning: "",
      afternoon: "",
      night: "",
      poiIds: [],
    };
  });

  return {
    id,
    title: payload.title,
    destination: payload.destination,
    startDate: payload.startDate,
    endDate: payload.endDate,
    nights: Math.max(0, diffDays - 1),
    audToBrlRate: 3.75,
    usdToBrlRate: 5.8,
    profileSummary: "",
    rules: [],
    bases: [payload.destination],
    itinerary,
    flights: [],
    hotels: [],
    pois: [],
    tours: [],
    budget: [],
    souvenirs: db.defaultSouvenirPeople.map((name, idx) => ({
      id: `${id}-souv-${idx + 1}`,
      name,
      giftType: db.souvenirTypes[0] ?? "Chaveiros",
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
}
