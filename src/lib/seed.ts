import type { Data, Category, Video, Workout } from "./db";
import { hashPassword } from "./password";
import { TRIAL_DAYS } from "./options";

const days = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

export function seedWorkouts(now: string): Workout[] {
  const w = (
    id: string,
    slug: string,
    title: string,
    level: Workout["level"],
    goals: Workout["goals"],
    restSec: number,
    videoIds: string[],
    description: string,
  ): Workout => ({
    id,
    slug,
    title,
    description,
    level,
    goals,
    steps: videoIds.map((videoId) => ({ videoId, restSec })),
    published: true,
    createdAt: now,
  });

  return [
    w("wo-1", "buongiorno-in-movimento", "Buongiorno in movimento", "base", ["mobilita", "benessere"], 30,
      ["vid-1", "vid-3", "vid-8", "vid-14"],
      "Articolazioni, schiena e respiro: la sequenza per iniziare la giornata con energia, senza attrezzi."),
    w("wo-2", "forza-per-la-longevita", "Forza per la longevità", "intermedio", ["forza", "prevenzione"], 60,
      ["vid-5", "vid-6", "vid-9", "vid-13", "vid-15"],
      "Gambe, spalle ed equilibrio: la forza che ti serve per restare autonomo negli anni. Tieni a portata di mano un elastico."),
    w("wo-3", "schiena-e-ginocchia-protette", "Schiena e ginocchia protette", "base", ["prevenzione", "mobilita"], 45,
      ["vid-8", "vid-10", "vid-13", "vid-14"],
      "Core, ginocchia stabili e controllo: il circuito di prevenzione da fare due volte a settimana."),
    w("wo-4", "cuore-e-fiato", "Cuore e fiato", "intermedio", ["resistenza", "benessere"], 30,
      ["vid-1", "vid-11", "vid-13", "vid-15"],
      "Riscaldamento, lavoro aerobico in zona 2 e defaticamento: un allenamento completo per il sistema cardiovascolare."),
  ];
}

export function buildSeed(): Data {
  const now = new Date().toISOString();

  const categories: Category[] = [
    {
      id: "cat-mobilita",
      slug: "mobilita",
      name: "Mobilità",
      description: "Articolazioni libere e una postura che regge la giornata. Sequenze brevi da fare ogni giorno.",
      goals: ["mobilita", "benessere", "prevenzione"],
      order: 1,
    },
    {
      id: "cat-forza",
      slug: "forza-funzionale",
      name: "Forza funzionale",
      description: "Forza utile alla vita reale: spingere, tirare, accosciarsi, portare. La massa muscolare è il tuo capitale per gli anni a venire.",
      goals: ["forza", "prevenzione"],
      order: 2,
    },
    {
      id: "cat-core",
      slug: "prevenzione-core",
      name: "Prevenzione e core",
      description: "Stabilità del tronco, spalle e ginocchia protette. La base per allenarsi a lungo.",
      goals: ["prevenzione", "forza"],
      order: 3,
    },
    {
      id: "cat-resistenza",
      slug: "resistenza-equilibrio",
      name: "Resistenza ed equilibrio",
      description: "Fiato, cuore e passo sicuro. Lavoro aerobico dosato e coordinazione per restare autonomi a ogni età.",
      goals: ["resistenza", "prevenzione"],
      order: 4,
    },
    {
      id: "cat-recupero",
      slug: "respiro-recupero",
      name: "Respiro e recupero",
      description: "Respirazione, defaticamento e rilascio. Il tassello che rende sostenibile tutto il resto.",
      goals: ["benessere", "mobilita"],
      order: 5,
    },
  ];

  const v = (
    id: string,
    title: string,
    categoryId: string,
    level: Video["level"],
    durationMin: number,
    goals: Video["goals"],
    description: string,
    extra: Partial<Video> = {},
  ): Video => ({
    id,
    title,
    description,
    categoryId,
    level,
    ageGroups: [],
    goals,
    avoidFor: [],
    durationMin,
    fileName: null,
    bunnyId: null,
    bunnyStatus: null,
    externalUrl: null,
    published: true,
    createdAt: now,
    ...extra,
  });

  const videos: Video[] = [
    v("vid-1", "Risveglio articolare in 8 minuti", "cat-mobilita", "base", 8, ["mobilita", "benessere"],
      "Una sequenza dalla testa ai piedi per sciogliere collo, spalle, anche e caviglie. Ideale al mattino."),
    v("vid-2", "Anche libere: 90/90 e varianti", "cat-mobilita", "intermedio", 12, ["mobilita", "prevenzione"],
      "Rotazione interna ed esterna dell'anca, fondamentale per camminare, accosciarsi e proteggere la schiena."),
    v("vid-3", "Colonna toracica: rotazioni da terra", "cat-mobilita", "base", 10, ["mobilita", "benessere"],
      "Recuperare rotazione nella parte alta della schiena per muoversi e respirare senza compensi lombari."),
    v("vid-4", "Flow di mobilità completo", "cat-mobilita", "avanzato", 20, ["mobilita", "benessere"],
      "Un flusso continuo che integra respirazione, controllo e ampiezza di movimento.", { avoidFor: ["spalle"] }),
    v("vid-5", "Squat: tecnica e progressioni", "cat-forza", "base", 14, ["forza", "prevenzione"],
      "Dalla sedia al goblet squat: impariamo il gesto più utile che esista.", { avoidFor: ["ginocchia"] }),
    v("vid-6", "Spinta e tirata con elastico", "cat-forza", "intermedio", 16, ["forza", "prevenzione"],
      "Un circuito per la parte alta del corpo che rinforza le spalle e migliora la postura."),
    v("vid-7", "Forza esplosiva e potenza", "cat-forza", "avanzato", 18, ["forza", "resistenza"],
      "Salti, lanci e spinte rapide: la potenza è la prima qualità che si perde con l'età.", { avoidFor: ["ginocchia", "caviglie"] }),
    v("vid-8", "Core antirotazione", "cat-core", "base", 10, ["prevenzione", "forza"],
      "Pallof press, dead bug e bird dog: stabilità senza stressare la schiena."),
    v("vid-9", "Cuffia dei rotatori: routine di protezione", "cat-core", "intermedio", 12, ["prevenzione", "forza"],
      "La routine per spalle sane e forti, da fare due volte a settimana."),
    v("vid-10", "Ginocchia forti e stabili", "cat-core", "base", 11, ["prevenzione"],
      "Controllo del ginocchio in appoggio monopodalico e rinforzo eccentrico graduale."),
    v("vid-11", "Zona 2: il cardio della longevità", "cat-resistenza", "intermedio", 15, ["resistenza", "benessere"],
      "Lavoro aerobico a bassa intensità per allenare cuore e metabolismo, senza attrezzi.", { avoidFor: ["caviglie"] }),
    v("vid-12", "Circuito di agilità e coordinazione", "cat-resistenza", "avanzato", 15, ["resistenza"],
      "Passi rapidi, cambi di direzione e coordinazione: fiato e riflessi in un unico circuito.", { avoidFor: ["ginocchia", "caviglie"] }),
    v("vid-13", "Equilibrio su una gamba", "cat-resistenza", "base", 9, ["prevenzione", "resistenza"],
      "Esercizi propriocettivi per un passo sicuro e meno rischio di cadute."),
    v("vid-14", "Respirazione diaframmatica", "cat-recupero", "base", 7, ["benessere"],
      "Imparare a respirare con il diaframma per abbassare la tensione e recuperare meglio."),
    v("vid-15", "Defaticamento dopo l'allenamento", "cat-recupero", "base", 10, ["benessere", "mobilita"],
      "Allungamenti dolci e respirazione per chiudere la sessione e favorire il recupero."),
  ];

  return {
    users: [
      {
        id: "user-admin",
        name: "Luca Bernardi",
        email: "istruttore@longevitylab.it",
        passwordHash: hashPassword("longevity2026"),
        role: "ADMIN",
        createdAt: now,
        trialEndsAt: days(3650),
        subscription: { status: "NONE", currentPeriodEnd: null, cancelAtPeriodEnd: false },
        questionnaire: null,
        completedVideoIds: [],
      },
      {
        id: "user-demo",
        name: "Giulia Demo",
        email: "demo@longevitylab.it",
        passwordHash: hashPassword("demo2026"),
        role: "MEMBER",
        createdAt: now,
        trialEndsAt: days(TRIAL_DAYS),
        subscription: { status: "NONE", currentPeriodEnd: null, cancelAtPeriodEnd: false },
        questionnaire: null,
        completedVideoIds: [],
      },
    ],
    categories,
    videos,
    workouts: seedWorkouts(now),
    payments: [],
  };
}
