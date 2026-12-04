// Shared option sets for the questionnaire, video tagging and recommendation engine.

export const FITNESS_LEVELS = [
  { value: "sedentario", label: "Sedentario", hint: "Poca o nessuna attività fisica regolare" },
  { value: "attivo", label: "Attivo", hint: "Mi muovo 1–2 volte a settimana" },
  { value: "allenato", label: "Allenato", hint: "Mi alleno 3 o più volte a settimana" },
  { value: "agonista", label: "Agonista", hint: "Gareggio o mi alleno con obiettivi di performance" },
] as const;

export const GOALS = [
  { value: "mobilita", label: "Mobilità e postura", hint: "Muovermi meglio, meno rigidità" },
  { value: "forza", label: "Forza e tono", hint: "Diventare più forte e solido" },
  { value: "prevenzione", label: "Prevenzione infortuni", hint: "Proteggere schiena, spalle, ginocchia" },
  { value: "resistenza", label: "Resistenza ed energia", hint: "Fiato, cuore, energia nella giornata" },
  { value: "benessere", label: "Benessere e longevità", hint: "Energia, respiro, recupero" },
] as const;

export const LIMITATIONS = [
  { value: "schiena", label: "Schiena / zona lombare" },
  { value: "spalle", label: "Spalle" },
  { value: "ginocchia", label: "Ginocchia" },
  { value: "caviglie", label: "Caviglie" },
] as const;

export const FREQUENCIES = [
  { value: "2", label: "2 giorni a settimana" },
  { value: "3", label: "3 giorni a settimana" },
  { value: "4", label: "4 o più giorni a settimana" },
] as const;

export const LEVELS = [
  { value: "base", label: "Base" },
  { value: "intermedio", label: "Intermedio" },
  { value: "avanzato", label: "Avanzato" },
] as const;

export const AGE_GROUPS = [
  { value: "u30", label: "Fino a 30 anni" },
  { value: "30-45", label: "30–45 anni" },
  { value: "46-60", label: "46–60 anni" },
  { value: "o60", label: "Oltre 60 anni" },
] as const;

export type FitnessLevel = (typeof FITNESS_LEVELS)[number]["value"];
export type Goal = (typeof GOALS)[number]["value"];
export type Limitation = (typeof LIMITATIONS)[number]["value"];
export type Level = (typeof LEVELS)[number]["value"];
export type AgeGroup = (typeof AGE_GROUPS)[number]["value"];

export function ageGroupFor(age: number): AgeGroup {
  if (age < 30) return "u30";
  if (age <= 45) return "30-45";
  if (age <= 60) return "46-60";
  return "o60";
}

export function labelOf<T extends readonly { value: string; label: string }[]>(list: T, value: string) {
  return list.find((o) => o.value === value)?.label ?? value;
}

export const TRIAL_DAYS = 20;
export const MONTHLY_PRICE_EUR = 19;
