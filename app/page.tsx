"use client";

import { useEffect, useMemo, useState } from "react";

type Resource = "metal" | "crystal" | "deuterium";
type Levels = Record<string, number>;
type EnergySettings = {
  metalMine: number;
  crystalMine: number;
  deutSynth: number;
  solar: number;
  fusion: number;
  solarSatellite: number;
};
type PlanetState = {
  id: string;
  name: string;
  galaxy: number;
  system: number;
  position: number;
  fields: number;
  resources: Record<Resource, number>;
  levels: Levels;
  ships: Levels;
  defenses: Levels;
  buildingQueue?: Queue;
  shipyardQueue?: Queue;
  productionSettings?: EnergySettings;
  last: number;
};
type AiEmpire = {
  id: string;
  name: string;
  status: "active" | "inactive";
  galaxy: number;
  system: number;
  position: number;
  score: number;
  fleet: number;
  fleetComposition?: Levels;
  defenses?: Levels;
  research?: Levels;
  resources?: Record<Resource, number>;
  debris?: { metal: number; crystal: number };
  personality?: "aggressive" | "miner" | "researcher" | "balanced";
  economyScore?: number;
  researchScore?: number;
  militaryScore?: number;
  levels?: Levels;
  nextActionAt?: number;
  lastResourceTick?: number;
  activeStart?: number;
  activeDuration?: number;
  inactiveUntil?: number;
  lastAction: string;
};
type DebrisField = {
  galaxy: number;
  system: number;
  position: number;
  metal: number;
  crystal: number;
};
type MoonState = {
  id: string;
  name: string;
  galaxy: number;
  system: number;
  position: number;
  ownerId: string;
  diameter: number;
  fields: number;
};
type Mission = {
  id: string;
  type: "espionage" | "attack" | "expedition" | "recycle";
  targetId: string;
  targetName: string;
  galaxy: number;
  system: number;
  position: number;
  ships: Levels;
  start?: number;
  end: number;
};
type Req = { scope: "building" | "research"; id: string; level: number };
type Queue = {
  kind: "building" | "research" | "ship" | "defense";
  id: string;
  end: number;
  amount?: number;
  direction?: 1 | -1;
  points?: number;
  spent?: number;
  destroyedValue?: number;
} | null;
type Save = {
  resources: Record<Resource, number>;
  darkMatter: number;
  merchants: number;
  levels: Levels;
  research: Levels;
  ships: Levels;
  defenses: Levels;
  productionSettings: EnergySettings;
  queue?: Queue;
  buildingQueue: Queue;
  researchQueue: Queue;
  shipyardQueue: Queue;
  last: number;
  messages: string[];
  commanderName: string;
  planetName: string;
  planets: PlanetState[];
  activePlanetId: string;
  aiEmpires: AiEmpire[];
  lastAiTick: number;
  missions: Mission[];
  debrisFields: DebrisField[];
  moons: MoonState[];
  playerScores: { economy: number; research: number; military: number };
  scoreRemainders: { economy: number; research: number; military: number };
  pointsResetVersion: number;
  universeResetVersion: number;
  aiResetVersion: number;
};

const HOME_LEVELS = {
  metalMine: 0,
  crystalMine: 0,
  deutSynth: 0,
  solar: 0,
  robotics: 0,
  shipyard: 0,
  lab: 0,
};
const HOME_RESOURCES = { metal: 1000, crystal: 500, deuterium: 100 };
const EMPTY_RESOURCES = { metal: 0, crystal: 0, deuterium: 0 };
const DEFAULT_PRODUCTION: EnergySettings = {
  metalMine: 100,
  crystalMine: 100,
  deutSynth: 100,
  solar: 100,
  fusion: 100,
  solarSatellite: 100,
};
const LEGACY_AI: AiEmpire[] = [
  {
    id: "ai-lyra",
    name: "Consortium Lyra",
    status: "active",
    galaxy: 1,
    system: 41,
    position: 6,
    score: 18420,
    fleet: 37,
    lastAction: "Développement de mines",
  },
  {
    id: "ai-helix",
    name: "Hégémonie Helix",
    status: "active",
    galaxy: 1,
    system: 43,
    position: 9,
    score: 31750,
    fleet: 64,
    lastAction: "Retour d'expédition",
  },
  {
    id: "ai-nomad",
    name: "Nomades d'Orphée",
    status: "active",
    galaxy: 1,
    system: 47,
    position: 12,
    score: 9700,
    fleet: 21,
    lastAction: "Déploiement de flotte",
  },
  {
    id: "ai-echo",
    name: "Archive Echo",
    status: "inactive",
    galaxy: 1,
    system: 42,
    position: 3,
    score: 4200,
    fleet: 8,
    lastAction: "Inactif depuis 18 jours",
  },
  {
    id: "ai-nyx",
    name: "Maison Nyx",
    status: "inactive",
    galaxy: 2,
    system: 108,
    position: 14,
    score: 12800,
    fleet: 19,
    lastAction: "Inactif depuis 9 jours",
  },
];
const ECONOMY_SPEED = 5;
const RESEARCH_SPEED = 5;
const FLEET_SPEED = 2;
const SHIPYARD_SPEED = 5;
const SAVE_KEY = "astra-command-save-universe-2";
function generateAiPopulation(): AiEmpire[] {
  let seed = 734921;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const prefixes = [
    "Consortium",
    "Hégémonie",
    "Maison",
    "Union",
    "Dynastie",
    "Collectif",
    "Flotte",
    "Dominion",
    "République",
    "Clans",
  ];
  const names = [
    "Lyra",
    "Helix",
    "Orphée",
    "Nyx",
    "Vega",
    "Atlas",
    "Draconis",
    "Cygni",
    "Sirius",
    "Kepler",
    "Titan",
    "Andromède",
    "Éridan",
    "Phénix",
    "Aquila",
  ];
  const personalities: NonNullable<AiEmpire["personality"]>[] = [
    "aggressive",
    "miner",
    "researcher",
    "balanced",
  ];
  return Array.from({ length: 100 }, (_, index) => {
    const personality =
      personalities[Math.floor(random() * personalities.length)];
    const base = Math.floor(5000 + random() * 950000);
    const militaryFactor =
      personality === "aggressive"
        ? 0.48
        : personality === "miner"
          ? 0.18
          : 0.3;
    const economyFactor =
      personality === "miner"
        ? 0.55
        : personality === "aggressive"
          ? 0.25
          : 0.4;
    const researchFactor = personality === "researcher" ? 0.45 : 0.2;
    const militaryScore = Math.floor(base * militaryFactor),
      economyScore = Math.floor(base * economyFactor),
      researchScore = Math.floor(base * researchFactor),
      score = militaryScore + economyScore + researchScore;
    const longInactive = index % 17 === 0 || index % 29 === 0;
    const fleet = Math.max(4, Math.floor(militaryScore / 900));
    const galaxy = index < 18 ? 1 : 1 + Math.floor(random() * 9),
      system =
        index < 6
          ? [40, 41, 42, 43, 44, 47][index]
          : 1 + Math.floor(random() * 499),
      position =
        index < 6 ? [5, 6, 3, 9, 11, 12][index] : 1 + Math.floor(random() * 15);
    return {
      id: `ai-${index + 1}`,
      name: `${prefixes[index % prefixes.length]} ${names[(index * 7) % names.length]}-${index + 1}`,
      status: longInactive ? "inactive" : "active",
      galaxy,
      system,
      position,
      score: 0,
      fleet: 0,
      personality,
      economyScore: 0,
      researchScore: 0,
      militaryScore: 0,
      activeStart: Math.floor(random() * 24),
      activeDuration: 4 + Math.floor(random() * 10),
      inactiveUntil: longInactive
        ? Date.now() + (3 + Math.floor(random() * 25)) * 86400000
        : 0,
      fleetComposition: {},
      defenses: {},
      research: {},
      resources: { ...HOME_RESOURCES },
      lastAction: longInactive
        ? `Inactif longue durée`
        : `Profil ${personality}`,
    };
  });
}
const INITIAL_AI = generateAiPopulation();
const INITIAL: Save = {
  resources: { ...HOME_RESOURCES },
  darkMatter: 0,
  merchants: 0,
  levels: { ...HOME_LEVELS },
  research: { energy: 0, combustion: 0, computer: 0, espionage: 0 },
  ships: { smallCargo: 0, lightFighter: 0, probe: 0 },
  defenses: {},
  productionSettings: { ...DEFAULT_PRODUCTION },
  queue: null,
  buildingQueue: null,
  researchQueue: null,
  shipyardQueue: null,
  last: Date.now(),
  messages: ["Bienvenue, Commandant. La colonie Astra-7 attend vos ordres."],
  commanderName: "Nova Cerys",
  planetName: "Astra-7",
  planets: [
    {
      id: "home",
      name: "Astra-7",
      galaxy: 1,
      system: 42,
      position: 7,
      fields: 188,
      resources: { ...HOME_RESOURCES },
      levels: { ...HOME_LEVELS },
      ships: { smallCargo: 0, lightFighter: 0, probe: 0 },
      defenses: {},
      buildingQueue: null,
      shipyardQueue: null,
      productionSettings: { ...DEFAULT_PRODUCTION },
      last: Date.now(),
    },
  ],
  activePlanetId: "home",
  aiEmpires: INITIAL_AI,
  lastAiTick: Date.now(),
  missions: [],
  debrisFields: [],
  moons: [],
  playerScores: { economy: 0, research: 0, military: 0 },
  scoreRemainders: { economy: 0, research: 0, military: 0 },
  pointsResetVersion: 1,
  universeResetVersion: 5,
  aiResetVersion: 1,
};

const BUILDINGS = [
  {
    id: "metalMine",
    name: "Mine de métal",
    desc: "Extrait le minerai brut de la croûte planétaire.",
    base: [60, 15, 0],
    factor: 1.5,
    icon: "◆",
    image: "/assets/buildings/metal-mine.png",
  },
  {
    id: "crystalMine",
    name: "Mine de cristal",
    desc: "Produit des cristaux indispensables à l'électronique.",
    base: [48, 24, 0],
    factor: 1.6,
    icon: "◇",
    image: "/assets/buildings/crystal-mine.png",
  },
  {
    id: "deutSynth",
    name: "Synthétiseur de deutérium",
    desc: "Isole le carburant des flottes interstellaires.",
    base: [225, 75, 0],
    factor: 1.5,
    icon: "◉",
  },
  {
    id: "solar",
    name: "Centrale solaire",
    desc: "Alimente les infrastructures de votre monde.",
    base: [75, 30, 0],
    factor: 1.5,
    icon: "☼",
  },
  {
    id: "robotics",
    name: "Usine robotique",
    desc: "Réduit la durée de toutes les constructions.",
    base: [400, 120, 200],
    factor: 2,
    icon: "⬡",
  },
  {
    id: "shipyard",
    name: "Chantier spatial",
    desc: "Permet l'assemblage de vaisseaux et de défenses.",
    base: [400, 200, 100],
    factor: 2,
    icon: "△",
  },
  {
    id: "lab",
    name: "Laboratoire de recherche",
    desc: "Débloque les technologies avancées.",
    base: [200, 400, 200],
    factor: 2,
    icon: "⌬",
  },
  {
    id: "fusion",
    name: "Centrale de fusion",
    desc: "Produit de l'énergie en consommant du deutérium.",
    base: [900, 360, 180],
    factor: 1.8,
    icon: "✺",
  },
  {
    id: "metalStorage",
    name: "Hangar de métal",
    desc: "Augmente la capacité de stockage du métal.",
    base: [1000, 0, 0],
    factor: 2,
    icon: "▣",
  },
  {
    id: "crystalStorage",
    name: "Hangar de cristal",
    desc: "Augmente la capacité de stockage du cristal.",
    base: [1000, 500, 0],
    factor: 2,
    icon: "▤",
  },
  {
    id: "deutTank",
    name: "Réservoir de deutérium",
    desc: "Augmente la capacité de stockage du deutérium.",
    base: [1000, 1000, 0],
    factor: 2,
    icon: "◍",
  },
  {
    id: "allianceDepot",
    name: "Dépôt de ravitaillement",
    desc: "Infrastructure logistique pour les flottes alliées.",
    base: [20000, 40000, 0],
    factor: 2,
    icon: "⊞",
  },
  {
    id: "missileSilo",
    name: "Silo de missiles",
    desc: "Stocke les missiles interplanétaires et d'interception.",
    base: [20000, 20000, 1000],
    factor: 2,
    icon: "↑",
  },
  {
    id: "nanite",
    name: "Usine de nanites",
    desc: "Accélère massivement bâtiments et vaisseaux.",
    base: [1000000, 500000, 100000],
    factor: 2,
    icon: "✣",
  },
  {
    id: "terraformer",
    name: "Terraformeur",
    desc: "Crée des cases constructibles supplémentaires.",
    base: [0, 50000, 100000],
    factor: 2,
    icon: "◎",
  },
  {
    id: "spaceDock",
    name: "Dock spatial",
    desc: "Récupère une partie des vaisseaux détruits.",
    base: [200, 0, 50],
    factor: 5,
    icon: "⊙",
  },
];
const RESEARCH = [
  {
    id: "energy",
    name: "Technologie énergétique",
    desc: "Optimise les réseaux et réacteurs.",
    base: [0, 800, 400],
    icon: "ϟ",
  },
  {
    id: "combustion",
    name: "Réacteur à combustion",
    desc: "Propulsion pour les premiers vaisseaux.",
    base: [400, 0, 600],
    icon: "➤",
  },
  {
    id: "computer",
    name: "Technologie informatique",
    desc: "Augmente le nombre de flottes simultanées.",
    base: [0, 400, 600],
    icon: "▦",
  },
  {
    id: "espionage",
    name: "Technologie espionnage",
    desc: "Améliore la précision des sondes.",
    base: [200, 1000, 200],
    icon: "◎",
  },
  {
    id: "weapons",
    name: "Technologie Armes",
    desc: "Augmente la puissance de feu de 10 %.",
    base: [800, 200, 0],
    icon: "✧",
  },
  {
    id: "shielding",
    name: "Technologie Bouclier",
    desc: "Renforce les boucliers de 10 %.",
    base: [200, 600, 0],
    icon: "◯",
  },
  {
    id: "armour",
    name: "Technologie Protection",
    desc: "Renforce la structure de 10 %.",
    base: [1000, 0, 0],
    icon: "⬟",
  },
  {
    id: "hyperspaceTech",
    name: "Technologie Hyperespace",
    desc: "Maîtrise les distorsions spatiales.",
    base: [0, 4000, 2000],
    icon: "∞",
  },
  {
    id: "impulse",
    name: "Réacteur à impulsion",
    desc: "Propulsion avancée pour vaisseaux moyens.",
    base: [2000, 4000, 600],
    icon: "»",
  },
  {
    id: "hyperdrive",
    name: "Propulsion hyperespace",
    desc: "Propulsion des vaisseaux lourds.",
    base: [10000, 20000, 6000],
    icon: "≫",
  },
  {
    id: "laser",
    name: "Technologie Laser",
    desc: "Faisceaux énergétiques cohérents.",
    base: [200, 100, 0],
    icon: "╱",
  },
  {
    id: "ion",
    name: "Technologie Ions",
    desc: "Canalise des faisceaux d'ions accélérés.",
    base: [1000, 300, 100],
    icon: "ϟ",
  },
  {
    id: "plasma",
    name: "Technologie Plasma",
    desc: "+1 % métal, +0,66 % cristal et +0,33 % deutérium par niveau.",
    base: [2000, 4000, 1000],
    icon: "✹",
  },
  {
    id: "intergalactic",
    name: "Réseau de recherche intergalactique",
    desc: "Relie un laboratoire compatible supplémentaire par niveau.",
    base: [240000, 400000, 160000],
    icon: "⌘",
  },
  {
    id: "astrophysics",
    name: "Astrophysique",
    desc: "Permet expéditions et nouvelles colonies.",
    base: [4000, 8000, 4000],
    icon: "✦",
  },
  {
    id: "graviton",
    name: "Technologie Graviton",
    desc: "Manipule les particules gravitationnelles.",
    base: [0, 0, 0],
    icon: "◌",
  },
];
const SHIPS = [
  {
    id: "smallCargo",
    name: "Petit transporteur",
    desc: "Capacité 5 000 unités",
    base: [2000, 2000, 0],
    icon: "▰",
  },
  {
    id: "largeCargo",
    name: "Grand transporteur",
    desc: "Capacité 25 000 unités",
    base: [6000, 6000, 0],
    icon: "▰",
  },
  {
    id: "lightFighter",
    name: "Chasseur léger",
    desc: "Unité de combat rapide",
    base: [3000, 1000, 0],
    icon: "➥",
  },
  {
    id: "heavyFighter",
    name: "Chasseur lourd",
    desc: "Chasseur renforcé polyvalent",
    base: [6000, 4000, 0],
    icon: "➦",
  },
  {
    id: "cruiser",
    name: "Croiseur",
    desc: "Vaisseau rapide anti-chasseur",
    base: [20000, 7000, 2000],
    icon: "➤",
  },
  {
    id: "battleship",
    name: "Vaisseau de bataille",
    desc: "Navire de ligne puissant",
    base: [45000, 15000, 0],
    icon: "▶",
  },
  {
    id: "colonyShip",
    name: "Vaisseau de colonisation",
    desc: "Fonde une nouvelle colonie",
    base: [10000, 20000, 10000],
    icon: "◈",
  },
  {
    id: "recycler",
    name: "Recycleur",
    desc: "Collecte les champs de débris",
    base: [10000, 6000, 2000],
    icon: "↻",
  },
  {
    id: "probe",
    name: "Sonde d'espionnage",
    desc: "Collecte des renseignements",
    base: [0, 1000, 0],
    icon: "·",
  },
  {
    id: "bomber",
    name: "Bombardier",
    desc: "Spécialisé contre les défenses",
    base: [50000, 25000, 15000],
    icon: "▼",
  },
  {
    id: "solarSatellite",
    name: "Satellite solaire",
    desc: "Produit de l'énergie en orbite",
    base: [0, 2000, 500],
    icon: "☼",
  },
  {
    id: "destroyer",
    name: "Destructeur",
    desc: "Vaisseau lourd de suprématie",
    base: [60000, 50000, 15000],
    icon: "◆",
  },
  {
    id: "deathstar",
    name: "Étoile de la mort",
    desc: "Forteresse mobile ultime",
    base: [5000000, 4000000, 1000000],
    icon: "●",
  },
  {
    id: "battlecruiser",
    name: "Traqueur",
    desc: "Chasseur de vaisseaux lourds",
    base: [30000, 40000, 15000],
    icon: "▷",
  },
  {
    id: "crawler",
    name: "Foreuse",
    desc: "Unité civile améliorant les mines",
    base: [2000, 2000, 1000],
    icon: "⌁",
  },
  {
    id: "reaper",
    name: "Faucheur",
    desc: "Vaisseau de combat et récupération",
    base: [85000, 55000, 20000],
    icon: "⌇",
  },
  {
    id: "pathfinder",
    name: "Éclaireur",
    desc: "Spécialiste des expéditions",
    base: [8000, 15000, 8000],
    icon: "✦",
  },
];
const DEFENSES = [
  {
    id: "rocketLauncher",
    name: "Lanceur de missiles",
    desc: "Défense simple et économique",
    base: [2000, 0, 0],
    icon: "↑",
  },
  {
    id: "lightLaser",
    name: "Artillerie laser légère",
    desc: "Tourelle laser légère",
    base: [1500, 500, 0],
    icon: "╱",
  },
  {
    id: "heavyLaser",
    name: "Artillerie laser lourde",
    desc: "Tourelle laser renforcée",
    base: [6000, 2000, 0],
    icon: "╱",
  },
  {
    id: "gaussCannon",
    name: "Canon de Gauss",
    desc: "Accélérateur électromagnétique",
    base: [20000, 15000, 2000],
    icon: "═",
  },
  {
    id: "ionCannon",
    name: "Artillerie à ions",
    desc: "Neutralise les boucliers ennemis",
    base: [5000, 3000, 0],
    icon: "ϟ",
  },
  {
    id: "plasmaTurret",
    name: "Lanceur de plasma",
    desc: "Défense planétaire ultime",
    base: [50000, 50000, 30000],
    icon: "✹",
  },
  {
    id: "smallShield",
    name: "Petit bouclier",
    desc: "Dôme protecteur planétaire",
    base: [10000, 10000, 0],
    icon: "◯",
  },
  {
    id: "largeShield",
    name: "Grand bouclier",
    desc: "Dôme énergétique renforcé",
    base: [50000, 50000, 0],
    icon: "◉",
  },
  {
    id: "antiBallistic",
    name: "Missile d'interception",
    desc: "Détruit un missile interplanétaire",
    base: [8000, 0, 2000],
    icon: "↥",
  },
  {
    id: "interplanetary",
    name: "Missile interplanétaire",
    desc: "Détruit les défenses d'une cible",
    base: [12500, 2500, 10000],
    icon: "⇈",
  },
];
const R = (scope: Req["scope"], id: string, level: number): Req => ({
  scope,
  id,
  level,
});
const PREREQS: Record<string, Req[]> = {
  fusion: [R("research", "energy", 3), R("building", "deutSynth", 5)],
  shipyard: [R("building", "robotics", 2)],
  nanite: [R("building", "robotics", 10), R("research", "computer", 10)],
  terraformer: [R("building", "nanite", 1), R("research", "energy", 12)],
  missileSilo: [R("building", "shipyard", 1)],
  spaceDock: [R("building", "shipyard", 2)],
  energy: [R("building", "lab", 1)],
  laser: [R("building", "lab", 1), R("research", "energy", 2)],
  combustion: [R("building", "lab", 1), R("research", "energy", 1)],
  computer: [R("building", "lab", 1)],
  armour: [R("building", "lab", 2)],
  espionage: [R("building", "lab", 3)],
  ion: [
    R("building", "lab", 4),
    R("research", "energy", 4),
    R("research", "laser", 5),
  ],
  weapons: [R("building", "lab", 4)],
  shielding: [R("building", "lab", 6), R("research", "energy", 3)],
  hyperspaceTech: [
    R("building", "lab", 7),
    R("research", "energy", 5),
    R("research", "shielding", 5),
  ],
  impulse: [R("building", "lab", 2), R("research", "energy", 1)],
  hyperdrive: [R("building", "lab", 7), R("research", "hyperspaceTech", 3)],
  plasma: [
    R("building", "lab", 4),
    R("research", "energy", 8),
    R("research", "laser", 10),
    R("research", "ion", 5),
  ],
  intergalactic: [
    R("building", "lab", 10),
    R("research", "computer", 8),
    R("research", "hyperspaceTech", 8),
  ],
  astrophysics: [
    R("building", "lab", 3),
    R("research", "espionage", 4),
    R("research", "impulse", 3),
  ],
  graviton: [R("building", "lab", 12)],
  lightFighter: [R("building", "shipyard", 1), R("research", "combustion", 1)],
  smallCargo: [R("building", "shipyard", 2), R("research", "combustion", 2)],
  solarSatellite: [R("building", "shipyard", 1)],
  probe: [
    R("building", "shipyard", 3),
    R("research", "combustion", 3),
    R("research", "espionage", 2),
  ],
  heavyFighter: [
    R("building", "shipyard", 3),
    R("research", "armour", 2),
    R("research", "impulse", 2),
  ],
  largeCargo: [R("building", "shipyard", 4), R("research", "combustion", 6)],
  recycler: [
    R("building", "shipyard", 4),
    R("research", "combustion", 6),
    R("research", "shielding", 2),
  ],
  colonyShip: [R("building", "shipyard", 4), R("research", "impulse", 3)],
  cruiser: [
    R("building", "shipyard", 5),
    R("research", "impulse", 4),
    R("research", "ion", 2),
  ],
  crawler: [
    R("building", "shipyard", 5),
    R("research", "combustion", 6),
    R("research", "armour", 4),
    R("research", "laser", 4),
  ],
  pathfinder: [
    R("building", "shipyard", 5),
    R("research", "hyperspaceTech", 2),
    R("research", "combustion", 5),
    R("research", "shielding", 4),
  ],
  battleship: [R("building", "shipyard", 7), R("research", "hyperdrive", 4)],
  battlecruiser: [
    R("building", "shipyard", 8),
    R("research", "hyperdrive", 5),
    R("research", "hyperspaceTech", 5),
    R("research", "laser", 12),
  ],
  bomber: [
    R("building", "shipyard", 8),
    R("research", "impulse", 6),
    R("research", "plasma", 5),
  ],
  destroyer: [
    R("building", "shipyard", 9),
    R("research", "hyperdrive", 6),
    R("research", "hyperspaceTech", 5),
  ],
  reaper: [
    R("building", "shipyard", 10),
    R("research", "hyperdrive", 7),
    R("research", "hyperspaceTech", 6),
    R("research", "shielding", 6),
  ],
  deathstar: [
    R("building", "shipyard", 12),
    R("research", "hyperdrive", 7),
    R("research", "hyperspaceTech", 6),
    R("research", "graviton", 1),
  ],
  rocketLauncher: [R("building", "shipyard", 1)],
  lightLaser: [R("building", "shipyard", 2), R("research", "laser", 3)],
  smallShield: [R("building", "shipyard", 1), R("research", "shielding", 2)],
  heavyLaser: [
    R("building", "shipyard", 4),
    R("research", "laser", 6),
    R("research", "energy", 3),
  ],
  ionCannon: [R("building", "shipyard", 4), R("research", "ion", 4)],
  gaussCannon: [
    R("building", "shipyard", 6),
    R("research", "weapons", 3),
    R("research", "shielding", 1),
    R("research", "energy", 6),
  ],
  largeShield: [R("building", "shipyard", 6), R("research", "shielding", 6)],
  plasmaTurret: [R("building", "shipyard", 8), R("research", "plasma", 7)],
  antiBallistic: [R("building", "missileSilo", 2)],
  interplanetary: [
    R("building", "missileSilo", 4),
    R("research", "impulse", 1),
  ],
};
const NAV = [
  ["overview", "Vue générale", "◈"],
  ["energy", "Ressources", "ϟ"],
  ["buildings", "Bâtiments", "▥"],
  ["research", "Recherche", "⌬"],
  ["shipyard", "Chantier spatial", "△"],
  ["defense", "Défenses", "⬟"],
  ["tech", "Arbre tech", "⌘"],
  ["fleet", "Flotte", "➤"],
  ["galaxy", "Galaxie", "✦"],
  ["ranking", "Classement", "♜"],
  ["messages", "Messages", "□"],
  ["settings", "Réglages", "⚙"],
];

const fmt = (n: number) => Math.floor(n).toLocaleString("fr-FR");
const duration = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds)),
    d = Math.floor(s / 86400),
    h = Math.floor((s % 86400) / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = s % 60;
  return d
    ? `${d}j ${h}h ${m}m`
    : h
      ? `${h}h ${m}m ${sec}s`
      : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};
const storageCapacity = (level: number) =>
  5000 * Math.floor(2.5 * Math.exp((20 * Math.max(0, level)) / 33));
const maxPlanetsForAstrophysics = (level: number) =>
  1 + Math.ceil(Math.max(0, level) / 2);
const expeditionSlotsForAstrophysics = (level: number) =>
  Math.floor(Math.sqrt(Math.max(0, level)));
const expeditionPointCap = (topScore: number) => {
  if (topScore < 100000) return 2500;
  if (topScore < 1000000) return 6000;
  if (topScore < 5000000) return 9000;
  if (topScore < 25000000) return 12000;
  if (topScore < 50000000) return 15000;
  if (topScore < 75000000) return 18000;
  if (topScore < 100000000) return 21000;
  return 25000;
};
const PLANET_FIELD_RANGES: Record<number, [number, number]> = {
  1: [96, 172], 2: [104, 176], 3: [112, 182], 4: [118, 208],
  5: [133, 232], 6: [146, 242], 7: [152, 248], 8: [156, 252],
  9: [150, 246], 10: [142, 232], 11: [136, 210], 12: [125, 186],
  13: [114, 172], 14: [100, 168], 15: [90, 164],
};
const planetFieldsForPosition = (position: number) => {
  const [minimum, maximum] = PLANET_FIELD_RANGES[position] || [125, 186];
  return minimum + Math.floor(Math.random() * (maximum - minimum + 1));
};
const usedPlanetFields = (levels: Levels) =>
  Object.values(levels).reduce((sum, level) => sum + Math.max(0, level), 0);
function addInvestment(
  scores: Save["playerScores"],
  remainders: Save["scoreRemainders"],
  category: keyof Save["playerScores"],
  spent: number,
) {
  const total = remainders[category] + Math.max(0, spent);
  return {
    scores: {
      ...scores,
      [category]: scores[category] + Math.floor(total / 1000),
    },
    remainders: { ...remainders, [category]: total % 1000 },
  };
}
function removeMilitaryInvestment(
  scores: Save["playerScores"],
  remainders: Save["scoreRemainders"],
  destroyed: Levels,
) {
  const lost = militaryResourceValue(destroyed),
    invested = Math.max(0, scores.military * 1000 + remainders.military - lost);
  return {
    scores: { ...scores, military: Math.floor(invested / 1000) },
    remainders: { ...remainders, military: invested % 1000 },
  };
}
function militaryResourceValue(composition: Levels) {
  return Object.entries(composition).reduce((total, [id, count]) => {
    const item = [...SHIPS, ...DEFENSES].find((entry) => entry.id === id);
    return total + (item ? item.base.reduce((a, b) => a + b, 0) * count : 0);
  }, 0);
}
function buildingResourceValue(levels: Levels) {
  return BUILDINGS.reduce((total, building) => {
    const level = levels[building.id] || 0;
    for (let current = 0; current < level; current += 1)
      total += building.base.reduce(
        (sum, baseCost) =>
          sum + Math.round((baseCost * Math.pow(building.factor, current)) / 100) * 100,
        0,
      );
    return total;
  }, 0);
}
const SHIP_SPEED: Record<
  string,
  { base: number; engine: "combustion" | "impulse" | "hyperdrive" }
> = {
  smallCargo: { base: 5000, engine: "combustion" },
  largeCargo: { base: 7500, engine: "combustion" },
  lightFighter: { base: 12500, engine: "combustion" },
  heavyFighter: { base: 10000, engine: "impulse" },
  cruiser: { base: 15000, engine: "impulse" },
  battleship: { base: 10000, engine: "hyperdrive" },
  colonyShip: { base: 2500, engine: "impulse" },
  recycler: { base: 2000, engine: "combustion" },
  probe: { base: 100000000, engine: "combustion" },
  bomber: { base: 4000, engine: "impulse" },
  destroyer: { base: 5000, engine: "hyperdrive" },
  deathstar: { base: 100, engine: "hyperdrive" },
  battlecruiser: { base: 10000, engine: "hyperdrive" },
  reaper: { base: 7000, engine: "hyperdrive" },
  pathfinder: { base: 12000, engine: "hyperdrive" },
};
function shipSpeed(id: string, research: Levels) {
  let data = SHIP_SPEED[id];
  if (!data) return Infinity;
  if (id === "smallCargo" && (research.impulse || 0) >= 5)
    data = { base: 10000, engine: "impulse" };
  if (id === "bomber" && (research.hyperdrive || 0) >= 8)
    data = { base: 5000, engine: "hyperdrive" };
  if (id === "recycler" && (research.impulse || 0) >= 17)
    data = { base: 4000, engine: "impulse" };
  if (id === "recycler" && (research.hyperdrive || 0) >= 15)
    data = { base: 6000, engine: "hyperdrive" };
  const bonus =
    data.engine === "combustion" ? 0.1 : data.engine === "impulse" ? 0.2 : 0.3;
  return data.base * (1 + (research[data.engine] || 0) * bonus);
}
function flightDistance(
  a: PlanetState | undefined,
  g: number,
  s: number,
  p: number,
) {
  const ag = a?.galaxy || 1,
    as = a?.system || 42,
    ap = a?.position || 7;
  if (ag !== g) return 20000 * Math.abs(ag - g);
  if (as !== s) return 2700 + 95 * Math.abs(as - s);
  return 1000 + 5 * Math.abs(ap - p);
}
function flightSeconds(
  a: PlanetState | undefined,
  g: number,
  s: number,
  p: number,
  ships: Levels,
  research: Levels,
) {
  const ids = Object.keys(ships).filter(
      (id) => ships[id] > 0 && SHIP_SPEED[id],
    ),
    speed = Math.min(...ids.map((id) => shipSpeed(id, research)));
  if (!isFinite(speed)) return 10;
  return Math.max(
    10,
    Math.ceil(
      (10 + 3500 * Math.sqrt((10 * flightDistance(a, g, s, p)) / speed)) /
        FLEET_SPEED,
    ),
  );
}
function economy(
  levels: Levels,
  research: Levels,
  ships: Levels,
  settings: EnergySettings,
  position = 7,
) {
  const pct = (id: keyof EnergySettings) => settings[id] / 100,
    metal = levels.metalMine || 0,
    crystal = levels.crystalMine || 0,
    deut = levels.deutSynth || 0,
    solar = levels.solar || 0,
    fusion = levels.fusion || 0,
    plasma = research.plasma || 0;
  const maxTemp = 58 - (position - 7) * 15,
    solarEnergy = 20 * solar * Math.pow(1.1, solar) * pct("solar"),
    fusionEnergy =
      30 *
      fusion *
      Math.pow(1.05 + (research.energy || 0) * 0.01, fusion) *
      pct("fusion"),
    satEnergy =
      (ships.solarSatellite || 0) *
      Math.max(1, Math.floor(maxTemp / 4 + 20)) *
      pct("solarSatellite"),
    usedMetal = 10 * metal * Math.pow(1.1, metal) * pct("metalMine"),
    usedCrystal = 10 * crystal * Math.pow(1.1, crystal) * pct("crystalMine"),
    usedDeut = 20 * deut * Math.pow(1.1, deut) * pct("deutSynth"),
    produced = solarEnergy + fusionEnergy + satEnergy,
    needed = usedMetal + usedCrystal + usedDeut,
    factor = needed ? Math.min(1, produced / needed) : 1,
    fusionDeut = 10 * fusion * Math.pow(1.1, fusion) * pct("fusion");
  return {
    produced: Math.floor(produced),
    consumed: Math.ceil(needed),
    balance: Math.floor(produced - needed),
    factor,
    rates: {
      metal:
        ECONOMY_SPEED *
        (30 +
          30 *
            metal *
            Math.pow(1.1, metal) *
            pct("metalMine") *
            factor *
            (1 + plasma * 0.01)),
      crystal:
        ECONOMY_SPEED *
        (15 +
          20 *
            crystal *
            Math.pow(1.1, crystal) *
            pct("crystalMine") *
            factor *
            (1 + plasma * 0.0066)),
      deuterium:
        ECONOMY_SPEED *
        (10 *
          deut *
          Math.pow(1.1, deut) *
          (1.36 - 0.004 * (maxTemp - 20)) *
          pct("deutSynth") *
          factor *
          (1 + plasma * 0.0033) -
          fusionDeut),
    },
    details: {
      solarEnergy,
      fusionEnergy,
      satEnergy,
      usedMetal,
      usedCrystal,
      usedDeut,
      fusionDeut,
      maxTemp,
    },
  };
}

type CombatStat = {
  weapon: number;
  shield: number;
  hull: number;
  metal: number;
  crystal: number;
  defense?: boolean;
  cargo?: number;
};
type CombatUnit = {
  id: string;
  weapon: number;
  shield: number;
  maxShield: number;
  hull: number;
  maxHull: number;
  destroyed: boolean;
  defense: boolean;
};
const COMBAT_STATS: Record<string, CombatStat> = {
  smallCargo: {
    weapon: 5,
    shield: 10,
    hull: 4000,
    metal: 2000,
    crystal: 2000,
    cargo: 5000,
  },
  largeCargo: {
    weapon: 5,
    shield: 25,
    hull: 12000,
    metal: 6000,
    crystal: 6000,
    cargo: 25000,
  },
  lightFighter: {
    weapon: 50,
    shield: 10,
    hull: 4000,
    metal: 3000,
    crystal: 1000,
  },
  heavyFighter: {
    weapon: 150,
    shield: 25,
    hull: 10000,
    metal: 6000,
    crystal: 4000,
  },
  cruiser: {
    weapon: 400,
    shield: 50,
    hull: 27000,
    metal: 20000,
    crystal: 7000,
  },
  battleship: {
    weapon: 1000,
    shield: 200,
    hull: 60000,
    metal: 45000,
    crystal: 15000,
  },
  colonyShip: {
    weapon: 50,
    shield: 100,
    hull: 30000,
    metal: 10000,
    crystal: 20000,
    cargo: 7500,
  },
  recycler: {
    weapon: 1,
    shield: 10,
    hull: 16000,
    metal: 10000,
    crystal: 6000,
    cargo: 20000,
  },
  probe: {
    weapon: 0,
    shield: 0,
    hull: 1000,
    metal: 0,
    crystal: 1000,
    cargo: 5,
  },
  bomber: {
    weapon: 1000,
    shield: 500,
    hull: 75000,
    metal: 50000,
    crystal: 25000,
  },
  solarSatellite: { weapon: 1, shield: 1, hull: 2000, metal: 0, crystal: 2000 },
  destroyer: {
    weapon: 2000,
    shield: 500,
    hull: 110000,
    metal: 60000,
    crystal: 50000,
  },
  deathstar: {
    weapon: 200000,
    shield: 50000,
    hull: 9000000,
    metal: 5000000,
    crystal: 4000000,
    cargo: 1000000,
  },
  battlecruiser: {
    weapon: 700,
    shield: 400,
    hull: 70000,
    metal: 30000,
    crystal: 40000,
  },
  crawler: { weapon: 1, shield: 1, hull: 4000, metal: 2000, crystal: 2000 },
  reaper: {
    weapon: 2800,
    shield: 700,
    hull: 140000,
    metal: 85000,
    crystal: 55000,
    cargo: 10000,
  },
  pathfinder: {
    weapon: 200,
    shield: 100,
    hull: 23000,
    metal: 8000,
    crystal: 15000,
    cargo: 10000,
  },
  rocketLauncher: {
    weapon: 80,
    shield: 20,
    hull: 2000,
    metal: 2000,
    crystal: 0,
    defense: true,
  },
  lightLaser: {
    weapon: 100,
    shield: 25,
    hull: 2000,
    metal: 1500,
    crystal: 500,
    defense: true,
  },
  heavyLaser: {
    weapon: 250,
    shield: 100,
    hull: 8000,
    metal: 6000,
    crystal: 2000,
    defense: true,
  },
  gaussCannon: {
    weapon: 1100,
    shield: 200,
    hull: 35000,
    metal: 20000,
    crystal: 15000,
    defense: true,
  },
  ionCannon: {
    weapon: 150,
    shield: 500,
    hull: 8000,
    metal: 5000,
    crystal: 3000,
    defense: true,
  },
  plasmaTurret: {
    weapon: 3000,
    shield: 300,
    hull: 100000,
    metal: 50000,
    crystal: 50000,
    defense: true,
  },
  smallShield: {
    weapon: 1,
    shield: 2000,
    hull: 20000,
    metal: 10000,
    crystal: 10000,
    defense: true,
  },
  largeShield: {
    weapon: 1,
    shield: 10000,
    hull: 100000,
    metal: 50000,
    crystal: 50000,
    defense: true,
  },
};
const RAPID_FIRE: Record<string, Record<string, number>> = {
  smallCargo: { probe: 5, solarSatellite: 5 },
  largeCargo: { probe: 5, solarSatellite: 5 },
  lightFighter: { probe: 5, solarSatellite: 5 },
  heavyFighter: { probe: 5, solarSatellite: 5, smallCargo: 3 },
  cruiser: { probe: 5, solarSatellite: 5, lightFighter: 6, rocketLauncher: 10 },
  battleship: { probe: 5, solarSatellite: 5 },
  colonyShip: { probe: 5, solarSatellite: 5 },
  recycler: { probe: 5, solarSatellite: 5 },
  probe: { probe: 5, solarSatellite: 5 },
  bomber: {
    probe: 5,
    solarSatellite: 5,
    rocketLauncher: 20,
    lightLaser: 20,
    heavyLaser: 10,
    ionCannon: 10,
  },
  destroyer: { probe: 5, solarSatellite: 5, lightLaser: 10, battlecruiser: 2 },
  deathstar: {
    probe: 1250,
    solarSatellite: 1250,
    smallCargo: 250,
    largeCargo: 250,
    lightFighter: 200,
    heavyFighter: 100,
    cruiser: 33,
    battleship: 30,
    colonyShip: 250,
    recycler: 250,
    espionageProbe: 1250,
    bomber: 25,
    destroyer: 5,
    battlecruiser: 15,
    crawler: 1250,
    pathfinder: 30,
    rocketLauncher: 200,
    lightLaser: 200,
    heavyLaser: 100,
    gaussCannon: 50,
    ionCannon: 100,
  },
  battlecruiser: {
    probe: 5,
    solarSatellite: 5,
    smallCargo: 3,
    largeCargo: 3,
    heavyFighter: 4,
    cruiser: 4,
    battleship: 7,
  },
  reaper: {
    probe: 5,
    solarSatellite: 5,
    battleship: 7,
    battlecruiser: 7,
    destroyer: 3,
  },
  pathfinder: {
    probe: 5,
    solarSatellite: 5,
    smallCargo: 3,
    largeCargo: 3,
    lightFighter: 5,
    heavyFighter: 3,
    cruiser: 2,
  },
};
function defaultAiFleet(ai: AiEmpire): Levels {
  if (ai.fleetComposition) return { ...ai.fleetComposition };
  const n = ai.fleet;
  return {
    smallCargo: Math.floor(n * 0.25),
    lightFighter: Math.floor(n * 0.5),
    heavyFighter: Math.floor(n * 0.15),
    cruiser: Math.max(
      0,
      n - Math.floor(n * 0.25) - Math.floor(n * 0.5) - Math.floor(n * 0.15),
    ),
  };
}
function defaultAiDefense(ai: AiEmpire): Levels {
  return ai.defenses
    ? { ...ai.defenses }
    : {
        rocketLauncher: Math.floor(ai.score / 800),
        lightLaser: Math.floor(ai.score / 1800),
        heavyLaser: Math.floor(ai.score / 7000),
      };
}
function makeUnits(composition: Levels, research: Levels) {
  const units: CombatUnit[] = [];
  for (const [id, count] of Object.entries(composition)) {
    const stat = COMBAT_STATS[id];
    if (!stat) continue;
    for (let i = 0; i < Math.max(0, Math.floor(count)); i++) {
      const maxHull = stat.hull * (1 + (research.armour || 0) * 0.1),
        maxShield = stat.shield * (1 + (research.shielding || 0) * 0.1);
      units.push({
        id,
        weapon: stat.weapon * (1 + (research.weapons || 0) * 0.1),
        shield: maxShield,
        maxShield,
        hull: maxHull,
        maxHull,
        destroyed: false,
        defense: !!stat.defense,
      });
    }
  }
  return units;
}
function summarize(units: CombatUnit[], defense: boolean | null = null) {
  const result: Levels = {};
  for (const u of units)
    if (!u.destroyed && (defense === null || u.defense === defense))
      result[u.id] = (result[u.id] || 0) + 1;
  return result;
}
function fire(
  shooters: CombatUnit[],
  targets: CombatUnit[],
  rng: () => number,
) {
  const available = targets.filter((t) => !t.destroyed);
  if (!available.length) return;
  for (const shooter of shooters) {
    let again = true,
      guard = 0;
    while (again && guard++ < 10000) {
      const target = available[Math.floor(rng() * available.length)];
      if (!target) break;
      const damage = shooter.weapon;
      if (damage >= target.maxShield * 0.01) {
        const absorbed = Math.min(target.shield, damage);
        target.shield -= absorbed;
        target.hull -= damage - absorbed;
        if (target.hull <= 0) target.destroyed = true;
        else if (
          target.hull < target.maxHull * 0.7 &&
          rng() < 1 - target.hull / target.maxHull
        )
          target.destroyed = true;
      }
      const rf = RAPID_FIRE[shooter.id]?.[target.id] || 1;
      again = rf > 1 && rng() < (rf - 1) / rf;
    }
  }
}
function simulateCombat(
  attacker: Levels,
  defenderFleet: Levels,
  defenderDefense: Levels,
  attackerTech: Levels,
  defenderTech: Levels,
  rng = Math.random,
) {
  const a = makeUnits(attacker, attackerTech),
    d = makeUnits({ ...defenderFleet, ...defenderDefense }, defenderTech),
    initialA = { ...attacker },
    initialDF = { ...defenderFleet },
    initialDD = { ...defenderDefense };
  let rounds = 0;
  while (
    rounds < 6 &&
    a.some((x) => !x.destroyed) &&
    d.some((x) => !x.destroyed)
  ) {
    rounds++;
    const aShoot = a.filter((x) => !x.destroyed),
      dShoot = d.filter((x) => !x.destroyed);
    fire(aShoot, d, rng);
    fire(dShoot, a, rng);
    for (const u of [...a, ...d]) if (!u.destroyed) u.shield = u.maxShield;
  }
  const attackerAlive = a.some((x) => !x.destroyed),
    defenderAlive = d.some((x) => !x.destroyed);
  const outcome = !defenderAlive ? "win" : !attackerAlive ? "loss" : "draw",
    survivingAttackers = summarize(a, false),
    survivingDefenderFleet = summarize(d, false),
    survivingDefense = summarize(d, true);
  for (const [id, count] of Object.entries(initialDD)) {
    const alive = survivingDefense[id] || 0,
      destroyed = count - alive;
    survivingDefense[id] =
      alive +
      Array.from({ length: destroyed }, () => (rng() < 0.7 ? 1 : 0)).reduce(
        (x, y) => x + y,
        0,
      );
  }
  let debrisMetal = 0,
    debrisCrystal = 0;
  for (const side of [
    [initialA, survivingAttackers],
    [initialDF, survivingDefenderFleet],
  ] as [Levels, Levels][]) {
    for (const [id, count] of Object.entries(side[0])) {
      const stat = COMBAT_STATS[id];
      if (stat) {
        const lost = Math.max(0, count - (side[1][id] || 0));
        debrisMetal += lost * stat.metal * 0.3;
        debrisCrystal += lost * stat.crystal * 0.3;
      }
    }
  }
  return {
    outcome,
    rounds,
    survivingAttackers,
    survivingDefenderFleet,
    survivingDefense,
    debris: {
      metal: Math.floor(debrisMetal),
      crystal: Math.floor(debrisCrystal),
    },
  };
}
function shipCargo(id: string, research: Levels) {
  return Math.floor(
    (COMBAT_STATS[id]?.cargo || 0) *
      (1 + (research.hyperspaceTech || 0) * 0.05),
  );
}
function cargoCapacity(fleet: Levels, research: Levels) {
  return Object.entries(fleet).reduce(
    (sum, [id, count]) => sum + shipCargo(id, research) * count,
    0,
  );
}
function plunder(available: Record<Resource, number>, capacity: number) {
  const cap: Record<Resource, number> = {
      metal: available.metal * 0.5,
      crystal: available.crystal * 0.5,
      deuterium: available.deuterium * 0.5,
    },
    loot = { metal: 0, crystal: 0, deuterium: 0 };
  let left = capacity;
  let take = Math.min(cap.metal, left / 3);
  loot.metal += take;
  left -= take;
  take = Math.min(cap.crystal, left / 2);
  loot.crystal += take;
  left -= take;
  take = Math.min(cap.deuterium, left);
  loot.deuterium += take;
  left -= take;
  take = Math.min(cap.metal - loot.metal, left / 2);
  loot.metal += take;
  left -= take;
  take = Math.min(cap.crystal - loot.crystal, left);
  loot.crystal += take;
  return loot;
}
const sameCoords = (
  x: { galaxy: number; system: number; position: number },
  g: number,
  s: number,
  p: number,
) => x.galaxy === g && x.system === s && x.position === p;
function harvest(field: DebrisField, capacity: number) {
  let left = capacity;
  const metal = Math.min(field.metal, left / 2),
    crystal = Math.min(field.crystal, left / 2);
  left -= metal + crystal;
  const extraMetal = Math.min(field.metal - metal, left);
  left -= extraMetal;
  const extraCrystal = Math.min(field.crystal - crystal, left);
  return {
    metal: Math.floor(metal + extraMetal),
    crystal: Math.floor(crystal + extraCrystal),
  };
}
function moonChance(debris: { metal: number; crystal: number }) {
  return Math.min(20, Math.floor((debris.metal + debris.crystal) / 100000));
}
function espionagePower(
  probes: number,
  attackerLevel: number,
  defenderLevel: number,
) {
  const difference = attackerLevel - defenderLevel;
  return probes + difference * Math.abs(difference);
}
function counterEspionageChance(
  probes: number,
  attackerLevel: number,
  defenderLevel: number,
  defenderFleet: number,
) {
  return Math.max(
    0,
    Math.min(
      100,
      Math.round(
        Math.pow(2, defenderLevel - attackerLevel) *
          probes *
          defenderFleet *
          0.25,
      ),
    ),
  );
}

export default function Home() {
  const [game, setGame] = useState<Save>(INITIAL);
  const [tab, setTab] = useState("overview");
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [amount, setAmount] = useState(1);
  useEffect(() => {
    if (
      !ready ||
      !game.buildingQueue ||
      game.buildingQueue.direction !== -1 ||
      game.buildingQueue.end > now
    )
      return;
    setGame((g) => {
      const q = g.buildingQueue;
      if (!q || q.direction !== -1 || q.end > now) return g;
      const invested = Math.max(
        0,
        g.playerScores.economy * 1000 +
          g.scoreRemainders.economy -
          (q.destroyedValue || 0),
      );
      return {
        ...g,
        levels: { ...g.levels, [q.id]: Math.max(0, (g.levels[q.id] || 0) - 1) },
        playerScores: {
          ...g.playerScores,
          economy: Math.floor(invested / 1000),
        },
        scoreRemainders: {
          ...g.scoreRemainders,
          economy: invested % 1000,
        },
        buildingQueue: null,
        messages: [
          `Démolition terminée : ${label(q.id)} niveau ${Math.max(0, (g.levels[q.id] || 0) - 1)}.`,
          ...g.messages,
        ],
      };
    });
  }, [now, ready, game.buildingQueue]);
  useEffect(() => {
    if (
      !ready ||
      !game.missions.some((m) => m.type === "espionage" && m.end <= now)
    )
      return;
    setGame((g) => {
      let ships = { ...g.ships };
      const reports: string[] = [];
      for (const m of g.missions.filter(
        (x) => x.type === "espionage" && x.end <= now,
      )) {
        const ai = g.aiEmpires.find((a) => a.id === m.targetId);
        if (!ai) continue;
        const probes = m.ships.probe || 1,
          attackerLevel = g.research.espionage || 0,
          defenderLevel =
            ai.research?.espionage ||
            Math.max(0, Math.floor(Math.log10(ai.score))),
          power = espionagePower(probes, attackerLevel, defenderLevel),
          aiResources = ai.resources || {
            metal: ai.score * 3,
            crystal: ai.score * 1.7,
            deuterium: ai.score * 0.6,
          },
          aiFleet = defaultAiFleet(ai),
          aiDefense = defaultAiDefense(ai),
          fleetCount = Object.values(aiFleet).reduce((a, b) => a + b, 0),
          counterChance = counterEspionageChance(
            probes,
            attackerLevel,
            defenderLevel,
            fleetCount,
          ),
          intercepted = Math.random() * 100 < counterChance;
        if (!intercepted) ships.probe = (ships.probe || 0) + probes;
        const buildings = {
          metalMine: Math.max(1, Math.floor(Math.log2(ai.score / 100))),
          crystalMine: Math.max(1, Math.floor(Math.log2(ai.score / 180))),
          deutSynth: Math.max(0, Math.floor(Math.log2(ai.score / 350))),
          solar: Math.max(1, Math.floor(Math.log2(ai.score / 140))),
          robotics: Math.max(0, Math.floor(Math.log10(ai.score) - 2)),
          shipyard: Math.max(0, Math.floor(Math.log10(ai.score) - 1)),
          lab: Math.max(0, Math.floor(Math.log10(ai.score) - 1)),
        };
        const sections = [
          `Ressources : ${fmt(aiResources.metal)} métal, ${fmt(aiResources.crystal)} cristal, ${fmt(aiResources.deuterium)} deutérium.`,
          power >= 2
            ? `Flotte : ${
                Object.entries(aiFleet)
                  .filter(([, n]) => n > 0)
                  .map(([id, n]) => `${label(id)} ×${n}`)
                  .join(", ") || "aucune"
              }.`
            : "Flotte : données insuffisantes.",
          power >= 3
            ? `Défenses : ${
                Object.entries(aiDefense)
                  .filter(([, n]) => n > 0)
                  .map(([id, n]) => `${label(id)} ×${n}`)
                  .join(", ") || "aucune"
              }.`
            : "Défenses : données insuffisantes.",
          power >= 5
            ? `Bâtiments : ${Object.entries(buildings)
                .map(([id, n]) => `${label(id)} ${n}`)
                .join(", ")}.`
            : "Bâtiments : données insuffisantes.",
          power >= 7
            ? `Recherches : Espionnage ${defenderLevel}, Armes ${ai.research?.weapons || 0}, Bouclier ${ai.research?.shielding || 0}, Protection ${ai.research?.armour || 0}.`
            : "Recherches : données insuffisantes.",
        ];
        reports.push(
          `Rapport d'espionnage — ${ai.name} [${ai.galaxy}:${ai.system}:${ai.position}] · ${probes} sonde(s) · technologie ${attackerLevel} contre ${defenderLevel} · puissance d'information ${power}. ${sections.join(" ")} Contre-espionnage : ${counterChance} %. ${intercepted ? `Les ${probes} sonde(s) ont été détruites, mais le rapport a été transmis.` : `Les ${probes} sonde(s) reviennent.`}`,
        );
      }
      return {
        ...g,
        ships,
        missions: g.missions.filter(
          (m) => !(m.type === "espionage" && m.end <= now),
        ),
        messages: [...reports, ...g.messages],
      };
    });
  }, [now, ready, game.missions]);
  useEffect(() => {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      try {
        const old = JSON.parse(raw);
        const resetUniverse = old.universeResetVersion !== 5;
        const productionSettings = {
          ...DEFAULT_PRODUCTION,
          ...old.productionSettings,
        };
        const migratedPlanet: PlanetState = {
          id: "home",
          name: old.planetName || INITIAL.planetName,
          galaxy: 1,
          system: 42,
          position: 7,
          fields: 188,
          resources: resetUniverse
            ? { ...HOME_RESOURCES }
            : { ...INITIAL.resources, ...old.resources },
          levels: resetUniverse
            ? { ...INITIAL.levels }
            : { ...INITIAL.levels, ...old.levels },
          ships: resetUniverse
            ? { ...INITIAL.ships }
            : { ...INITIAL.ships, ...old.ships },
          defenses: resetUniverse
            ? { ...INITIAL.defenses }
            : { ...INITIAL.defenses, ...old.defenses },
          buildingQueue: resetUniverse ? null : old.buildingQueue || null,
          shipyardQueue: resetUniverse ? null : old.shipyardQueue || null,
          productionSettings,
          last: resetUniverse ? Date.now() : old.last || Date.now(),
        };
        setGame({
          ...INITIAL,
          ...old,
          resources: resetUniverse
            ? { ...HOME_RESOURCES }
            : { ...INITIAL.resources, ...old.resources },
          last: resetUniverse ? Date.now() : old.last || Date.now(),
          levels: resetUniverse
            ? { ...INITIAL.levels }
            : { ...INITIAL.levels, ...old.levels },
          research: resetUniverse
            ? { ...INITIAL.research }
            : { ...INITIAL.research, ...old.research },
          ships: resetUniverse
            ? { ...INITIAL.ships }
            : { ...INITIAL.ships, ...old.ships },
          defenses: resetUniverse
            ? { ...INITIAL.defenses }
            : { ...INITIAL.defenses, ...old.defenses },
          productionSettings,
          commanderName: old.commanderName || INITIAL.commanderName,
          planetName: old.planetName || INITIAL.planetName,
          planets: old.planets?.length
            ? old.planets.map((p: PlanetState) => ({
                ...p,
                fields:
                  p.fields ||
                  (p.id === "home" ? 188 : planetFieldsForPosition(p.position)),
                resources: resetUniverse
                  ? p.id === (old.activePlanetId || "home")
                    ? { ...HOME_RESOURCES }
                    : { ...EMPTY_RESOURCES }
                  : p.resources,
                levels: resetUniverse ? { ...INITIAL.levels } : p.levels,
                ships: resetUniverse ? { ...INITIAL.ships } : p.ships,
                defenses: resetUniverse ? {} : p.defenses,
                buildingQueue: resetUniverse
                  ? null
                  : p.buildingQueue ||
                    (p.id === (old.activePlanetId || "home")
                      ? old.buildingQueue || null
                      : null),
                shipyardQueue: resetUniverse
                  ? null
                  : p.shipyardQueue ||
                    (p.id === (old.activePlanetId || "home")
                      ? old.shipyardQueue || null
                      : null),
                last: resetUniverse ? Date.now() : p.last,
                productionSettings: {
                  ...DEFAULT_PRODUCTION,
                  ...p.productionSettings,
                },
              }))
            : [migratedPlanet],
          activePlanetId: old.activePlanetId || "home",
          aiEmpires:
            !resetUniverse &&
            old.aiResetVersion === 1 &&
            old.pointsResetVersion === 1 &&
            old.aiEmpires?.length
              ? old.aiEmpires
              : (old.aiEmpires?.length ? old.aiEmpires : INITIAL_AI).map(
                  (ai: AiEmpire) => ({
                    ...ai,
                    score: 0,
                    fleet: 0,
                    fleetComposition: {},
                    defenses: {},
                    research: {},
                    levels: {},
                    resources: { ...EMPTY_RESOURCES },
                    nextActionAt: 0,
                    lastResourceTick: Date.now(),
                    economyScore: 0,
                    researchScore: 0,
                    militaryScore: 0,
                  }),
                ),
          playerScores:
            !resetUniverse && old.pointsResetVersion === 1
              ? old.playerScores || INITIAL.playerScores
              : { economy: 0, research: 0, military: 0 },
          scoreRemainders: old.scoreRemainders || {
            economy: 0,
            research: 0,
            military: 0,
          },
          pointsResetVersion: 1,
          universeResetVersion: 5,
          aiResetVersion: 1,
          lastAiTick: resetUniverse ? Date.now() : old.lastAiTick || Date.now(),
          missions: resetUniverse ? [] : old.missions || [],
          buildingQueue:
            !resetUniverse &&
            (old.buildingQueue ||
              (old.queue?.kind === "building" ? old.queue : null)),
          researchQueue:
            !resetUniverse &&
            (old.researchQueue ||
              (old.queue?.kind === "research" ? old.queue : null)),
          shipyardQueue:
            !resetUniverse &&
            (old.shipyardQueue ||
              (["ship", "defense"].includes(old.queue?.kind)
                ? old.queue
                : null)),
          queue: null,
        });
      } catch {}
    }
    setReady(true);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!ready) return;
    setGame((g) => {
      let next = { ...g, resources: { ...g.resources } },
        done: string[] = [];
      const elapsed = Math.max(0, (Date.now() - g.last) / 3600000);
      next.last = Date.now();
      const b = g.buildingQueue;
      if (b && b.direction !== -1 && b.end <= Date.now()) {
        next.levels = { ...next.levels, [b.id]: (next.levels[b.id] || 0) + 1 };
        const award = addInvestment(
          next.playerScores,
          next.scoreRemainders,
          "economy",
          b.spent ?? (b.points || 0) * 1000,
        );
        next.playerScores = award.scores;
        next.scoreRemainders = award.remainders;
        next.buildingQueue = null;
        done.push(label(b.id));
      }
      const r = g.researchQueue;
      if (r && r.end <= Date.now()) {
        next.research = {
          ...next.research,
          [r.id]: (next.research[r.id] || 0) + 1,
        };
        next.researchQueue = null;
        const award = addInvestment(
          next.playerScores,
          next.scoreRemainders,
          "research",
          r.spent ?? (r.points || 0) * 1000,
        );
        next.playerScores = award.scores;
        next.scoreRemainders = award.remainders;
        done.push(label(r.id));
      }
      const s = g.shipyardQueue;
      if (s && s.end <= Date.now()) {
        if (s.kind === "ship")
          next.ships = {
            ...next.ships,
            [s.id]: (next.ships[s.id] || 0) + (s.amount || 1),
          };
        else
          next.defenses = {
            ...next.defenses,
            [s.id]: (next.defenses[s.id] || 0) + (s.amount || 1),
          };
        next.shipyardQueue = null;
        const award = addInvestment(
          next.playerScores,
          next.scoreRemainders,
          "military",
          s.spent ?? (s.points || 0) * 1000,
        );
        next.playerScores = award.scores;
        next.scoreRemainders = award.remainders;
        done.push(label(s.id));
      }
      const position =
          g.planets.find((p) => p.id === g.activePlanetId)?.position || 7,
        rates = economy(
          next.levels,
          next.research,
          next.ships,
          g.productionSettings,
          position,
        ).rates,
        capacities: Record<Resource, number> = {
          metal: storageCapacity(next.levels.metalStorage || 0),
          crystal: storageCapacity(next.levels.crystalStorage || 0),
          deuterium: storageCapacity(next.levels.deutTank || 0),
        };
      (Object.keys(rates) as Resource[]).forEach(
        (resource) =>
          (next.resources[resource] = Math.min(
            capacities[resource],
            Math.max(0, next.resources[resource] + rates[resource] * elapsed),
          )),
      );
      if (done.length)
        next.messages = [
          ...done.map((x) => `Production terminée : ${x}.`),
          ...next.messages,
        ];
      return next;
    });
  }, [now, ready]);
  useEffect(() => {
    if (ready)
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({ ...game, planets: snapshot(game) }),
      );
  }, [game, ready]);
  useEffect(() => {
    if (!ready || now - game.lastAiTick < 30000) return;
    setGame((g) => ({
      ...g,
      lastAiTick: now,
      aiEmpires: g.aiEmpires.map((ai) => {
        const hour = new Date(now).getHours(),
          start = ai.activeStart || 0,
          duration = ai.activeDuration || 8,
          withinSchedule = (hour - start + 24) % 24 < duration,
          longInactive = (ai.inactiveUntil || 0) > now,
          active = withinSchedule && !longInactive,
          personality = ai.personality || "balanced";
        const fleetComposition = defaultAiFleet(ai),
          defenses = { ...(ai.defenses || {}) },
          levels = { ...(ai.levels || {}) },
          research = { ...(ai.research || {}) },
          elapsedHours = Math.min(
            24,
            Math.max(
              0,
              (now - (ai.lastResourceTick || g.lastAiTick)) / 3600000,
            ),
          ),
          aiEconomy = economy(
            levels,
            research,
            fleetComposition,
            DEFAULT_PRODUCTION,
            ai.position,
          ),
          rates = aiEconomy.rates,
          efficiency = personality === "miner" ? 0.9 : 0.72,
          resources = {
            metal: Math.min(
              storageCapacity(levels.metalStorage || 0),
              (ai.resources?.metal || 0) +
                rates.metal * elapsedHours * efficiency,
            ),
            crystal: Math.min(
              storageCapacity(levels.crystalStorage || 0),
              (ai.resources?.crystal || 0) +
                rates.crystal * elapsedHours * efficiency,
            ),
            deuterium: Math.min(
              storageCapacity(levels.deutTank || 0),
              (ai.resources?.deuterium || 0) +
                Math.max(0, rates.deuterium) * elapsedHours * efficiency,
            ),
          };
        let militaryScore = ai.militaryScore || 0,
          economyScore = ai.economyScore || 0,
          researchScore = ai.researchScore || 0,
          nextActionAt = ai.nextActionAt || 0,
          lastAction = "Accumulation de ressources";
        if (active && now >= nextActionAt) {
          const affordable = (cost: number[]) =>
              resources.metal >= cost[0] &&
              resources.crystal >= cost[1] &&
              resources.deuterium >= cost[2],
            meets = (id: string) =>
              (PREREQS[id] || []).every((requirement) =>
                requirement.scope === "building"
                  ? (levels[requirement.id] || 0) >= requirement.level
                  : (research[requirement.id] || 0) >= requirement.level,
              ),
            slowdown = personality === "miner" ? 1.1 : 1.25;
          let acted = false;

          if (
            (levels.lab || 0) > 0 &&
            (personality === "researcher" || Math.random() < 0.22)
          ) {
            const technology = RESEARCH.filter(
              (item) =>
                meets(item.id) &&
                (item.id !== "graviton" ||
                  aiEconomy.balance >=
                    300000 * Math.pow(3, research.graviton || 0)),
            )
              .map((item) => ({
                item,
                cost: item.base.map(
                  (value) =>
                    Math.round(
                      (value *
                        Math.pow(
                          item.id === "astrophysics" ? 1.75 : 2,
                          research[item.id] || 0,
                        )) /
                        100,
                    ) * 100,
                ),
              }))
              .filter(({ cost }) => affordable(cost))
              .sort(
                (a, b) =>
                  (research[a.item.id] || 0) - (research[b.item.id] || 0),
              )[0];
            if (technology) {
              const { item, cost } = technology,
                seconds = Math.max(
                  1,
                  Math.ceil(
                    (((cost[0] + cost[1]) / (1000 * (1 + (levels.lab || 0)))) *
                      3600 *
                      slowdown) /
                      RESEARCH_SPEED,
                  ),
                );
              resources.metal -= cost[0];
              resources.crystal -= cost[1];
              resources.deuterium -= cost[2];
              research[item.id] = (research[item.id] || 0) + 1;
              researchScore += (cost[0] + cost[1] + cost[2]) / 1000;
              nextActionAt = now + seconds * 1000;
              lastAction = `Recherche : ${item.name} niveau ${research[item.id]}`;
              acted = true;
            }
          }

          if (
            !acted &&
            (levels.shipyard || 0) > 0 &&
            (personality === "aggressive" || Math.random() < 0.18)
          ) {
            const pool =
                personality === "aggressive" ? [...SHIPS, ...DEFENSES] : SHIPS,
              production = pool
                .filter((item) => meets(item.id))
                .map((item) => ({ item, cost: [...item.base] }))
                .filter(({ cost }) => affordable(cost))
                .sort(
                  (a, b) =>
                    a.cost.reduce((x, y) => x + y, 0) -
                    b.cost.reduce((x, y) => x + y, 0),
                )[0];
            if (production) {
              const { item, cost } = production,
                isDefense = DEFENSES.some((entry) => entry.id === item.id),
                seconds = Math.max(
                  1,
                  Math.ceil(
                    ((cost[0] + cost[1]) /
                      (2500 *
                        (1 + (levels.shipyard || 0)) *
                        Math.pow(2, levels.nanite || 0))) *
                      (3600 / SHIPYARD_SPEED) *
                      slowdown,
                  ),
                );
              resources.metal -= cost[0];
              resources.crystal -= cost[1];
              resources.deuterium -= cost[2];
              if (isDefense) defenses[item.id] = (defenses[item.id] || 0) + 1;
              else
                fleetComposition[item.id] =
                  (fleetComposition[item.id] || 0) + 1;
              militaryScore += (cost[0] + cost[1] + cost[2]) / 1000;
              nextActionAt = now + seconds * 1000;
              lastAction = `Chantier spatial : ${item.name}`;
              acted = true;
            }
          }

          if (!acted) {
            const order =
                personality === "researcher"
                  ? ["lab", "solar", "crystalMine", "metalMine", "deutSynth"]
                  : personality === "aggressive"
                    ? [
                        "solar",
                        "metalMine",
                        "crystalMine",
                        "shipyard",
                        "robotics",
                      ]
                    : [
                        "solar",
                        "metalMine",
                        "crystalMine",
                        "deutSynth",
                        "robotics",
                      ],
              building = order
                .map((id) => BUILDINGS.find((item) => item.id === id))
                .filter((item) => !!item)
                .sort((a, b) => (levels[a!.id] || 0) - (levels[b!.id] || 0))
                .find((item) => {
                  const c = item!.base.map((value) =>
                    Math.floor(
                      value * Math.pow(item!.factor, levels[item!.id] || 0),
                    ),
                  );
                  return (
                    resources.metal >= c[0] &&
                    resources.crystal >= c[1] &&
                    resources.deuterium >= c[2]
                  );
                });
            if (building) {
              const c = building.base.map((value) =>
                  Math.floor(
                    value * Math.pow(building.factor, levels[building.id] || 0),
                  ),
                ),
                seconds = Math.max(
                  1,
                  Math.ceil(
                    ((c[0] + c[1]) /
                      (2500 *
                        (1 + (levels.robotics || 0)) *
                        Math.pow(2, levels.nanite || 0))) *
                      (3600 / ECONOMY_SPEED) *
                      slowdown,
                  ),
                );
              resources.metal -= c[0];
              resources.crystal -= c[1];
              resources.deuterium -= c[2];
              levels[building.id] = (levels[building.id] || 0) + 1;
              economyScore += (c[0] + c[1] + c[2]) / 1000;
              nextActionAt = now + seconds * 1000;
              lastAction = `${building.name} niveau ${levels[building.id]} (construction ralentie)`;
            }
          }
        }
        return {
          ...ai,
          status: active ? "active" : "inactive",
          militaryScore,
          economyScore,
          researchScore,
          score: militaryScore + economyScore + researchScore,
          fleet: Object.values(fleetComposition).reduce((a, b) => a + b, 0),
          fleetComposition,
          defenses,
          levels,
          research,
          resources,
          nextActionAt,
          lastResourceTick: now,
          lastAction: active
            ? lastAction
            : longInactive
              ? `Inactif jusqu'au ${new Date(ai.inactiveUntil!).toLocaleDateString("fr-FR")} · production automatique active`
              : "Hors ligne · production automatique active",
        };
      }),
    }));
  }, [now, ready, game.lastAiTick]);
  useEffect(() => {
    if (!ready || !game.missions.some((m) => m.end <= now)) return;
    setGame((g) => {
      let resources = { ...g.resources },
        darkMatter = g.darkMatter || 0,
        merchants = g.merchants || 0,
        ships = { ...g.ships },
        playerScores = { ...g.playerScores },
        scoreRemainders = { ...g.scoreRemainders },
        ais = [...g.aiEmpires],
        debrisFields = [...(g.debrisFields || [])],
        moons = [...(g.moons || [])],
        reports: string[] = [];
      for (const m of g.missions.filter((x) => x.end <= now)) {
        if (m.type === "expedition") {
          const roll = Math.random(),
            sent = { ...m.ships },
            topScore = Math.max(
              Object.values(g.playerScores).reduce((sum, score) => sum + score, 0),
              ...g.aiEmpires.map((ai) => ai.score || 0),
            ),
            totalStructure = Object.entries(sent).reduce(
              (sum, [id, count]) => sum + (COMBAT_STATS[id]?.hull || 0) * count,
              0,
            ),
            expeditionPoints = Math.min(
              expeditionPointCap(topScore),
              Math.floor(totalStructure / 200),
            ),
            cargo = cargoCapacity(sent, g.research),
            pathfinderBonus = (sent.pathfinder || 0) > 0 ? 2 : 1,
            rarity = Math.random(),
            factor =
              rarity < 0.01
                ? 100 + Math.random() * 100
                : rarity < 0.11
                  ? 50 + Math.random() * 50
                  : 10 + Math.random() * 40;
          let survivors = { ...sent };
          if (roll < 0.0033) {
            survivors = {};
            reports.push(
              "Rapport d'expédition — La flotte a disparu dans un trou noir. Aucun signal n'a survécu.",
            );
          } else if (roll < 0.0613 || (roll >= 0.0613 && roll < 0.0873)) {
            const alien = roll >= 0.0613,
              lossRate = alien
                ? 0.18 + Math.random() * 0.42
                : 0.08 + Math.random() * 0.28;
            survivors = Object.fromEntries(
              Object.entries(sent).map(([id, n]) => [
                id,
                Math.max(0, Math.floor(n * (1 - lossRate))),
              ]),
            );
            reports.push(
              `Rapport d'expédition — Rencontre avec des ${alien ? "aliens" : "pirates"}. Après le combat, ${Math.round(lossRate * 100)} % de la flotte a été perdu.`,
            );
          } else if (roll < 0.4123) {
            const resourceRoll = Math.random(),
              kind: Resource =
                resourceRoll < 0.685
                  ? "metal"
                  : resourceRoll < 0.925
                    ? "crystal"
                    : "deuterium",
              divider = kind === "metal" ? 1 : kind === "crystal" ? 2 : 3,
              gain = Math.floor(
                Math.min(
                  cargo,
                  (factor *
                    expeditionPoints *
                    ECONOMY_SPEED *
                    pathfinderBonus) /
                    divider,
                ),
              );
            resources[kind] += gain;
            reports.push(
              `Rapport d'expédition — Découverte ${rarity < 0.01 ? "exceptionnelle" : rarity < 0.11 ? "importante" : "ordinaire"} : ${fmt(gain)} ${kind === "metal" ? "métal" : kind === "crystal" ? "cristal" : "deutérium"}.`,
            );
          } else if (roll < 0.6323) {
            const budget = Math.floor(
                (factor * expeditionPoints * ECONOMY_SPEED * pathfinderBonus) /
                  2,
              ),
              maxSentHull = Math.max(
                ...Object.keys(sent).map((id) => COMBAT_STATS[id]?.hull || 0),
              ),
              candidates = SHIPS.filter(
                (ship) =>
                  !["solarSatellite", "crawler", "colonyShip", "recycler", "deathstar"].includes(
                    ship.id,
                  ) &&
                  (COMBAT_STATS[ship.id]?.hull || Infinity) <= maxSentHull,
              ).sort(
                (a, b) =>
                  (COMBAT_STATS[b.id]?.hull || 0) - (COMBAT_STATS[a.id]?.hull || 0),
              );
            let remainingBudget = budget;
            const found: Levels = {};
            for (const ship of candidates) {
              const value = COMBAT_STATS[ship.id]?.hull || 0;
              if (!value || remainingBudget < value) continue;
              const amount = Math.floor(remainingBudget / value);
              found[ship.id] = amount;
              ships[ship.id] = (ships[ship.id] || 0) + amount;
              remainingBudget -= amount * value;
              if (Object.keys(found).length >= 2) break;
            }
            reports.push(
              `Rapport d'expédition — Vaisseaux abandonnés récupérés : ${Object.entries(found)
                .map(([id, amount]) => `${amount} ${SHIPS.find((ship) => ship.id === id)?.name || id}`)
                .join(", ") || "aucun vaisseau compatible"}.`,
            );
          } else if (roll < 0.7223) {
            const foundDarkMatter =
              rarity < 0.01
                ? 1000 + Math.floor(Math.random() * 801)
                : rarity < 0.11
                  ? 500 + Math.floor(Math.random() * 201)
                  : 300 + Math.floor(Math.random() * 101);
            darkMatter += foundDarkMatter;
            reports.push(
              `Rapport d'expédition — La flotte a découvert ${fmt(foundDarkMatter)} unités de matière noire.`,
            );
          } else if (roll < 0.7293) {
            merchants += 1;
            reports.push(
              "Rapport d'expédition — Un marchand itinérant offre une transaction gratuite.",
            );
          } else if (roll < 0.7993)
            reports.push(
              "Rapport d'expédition — Une erreur de navigation a fortement retardé la flotte.",
            );
          else if (roll < 0.8193)
            reports.push(
              "Rapport d'expédition — Un courant hyperspatial favorable a accéléré le retour.",
            );
          else
            reports.push(
              "Rapport d'expédition — L'espace exploré était totalement vide.",
            );
          for (const [id, count] of Object.entries(survivors))
            ships[id] = (ships[id] || 0) + count;
          continue;
        }
        if (m.type === "recycle") {
          const count = m.ships.recycler || 0,
            index = debrisFields.findIndex((f) =>
              sameCoords(f, m.galaxy, m.system, m.position),
            );
          ships.recycler = (ships.recycler || 0) + count;
          if (index < 0) {
            reports.push(
              `Rapport de recyclage — Aucun débris trouvé en [${m.galaxy}:${m.system}:${m.position}].`,
            );
            continue;
          }
          const field = debrisFields[index],
            collected = harvest(
              field,
              count * shipCargo("recycler", g.research),
            );
          resources.metal += collected.metal;
          resources.crystal += collected.crystal;
          const remaining = {
            ...field,
            metal: field.metal - collected.metal,
            crystal: field.crystal - collected.crystal,
          };
          debrisFields =
            remaining.metal + remaining.crystal > 0
              ? debrisFields.map((f, i) => (i === index ? remaining : f))
              : debrisFields.filter((_, i) => i !== index);
          reports.push(
            `Rapport de recyclage — ${count} recycleur(s) ont collecté ${fmt(collected.metal)} métal et ${fmt(collected.crystal)} cristal en [${m.galaxy}:${m.system}:${m.position}].`,
          );
          continue;
        }
        const ai = ais.find((a) => a.id === m.targetId);
        if (!ai) continue;
        const aiResources = ai.resources || {
            metal: ai.score * 3,
            crystal: ai.score * 1.7,
            deuterium: ai.score * 0.6,
          },
          aiFleet = defaultAiFleet(ai),
          aiDefense = defaultAiDefense(ai),
          aiTech = ai.research || {
            weapons: Math.floor(Math.log10(ai.score)),
            shielding: Math.max(0, Math.floor(Math.log10(ai.score)) - 1),
            armour: Math.floor(Math.log10(ai.score)),
          };
        if (m.type === "espionage") {
          ships.probe = (ships.probe || 0) + (m.ships.probe || 1);
          const level = g.research.espionage || 0,
            base = `Rapport d'espionnage — ${ai.name} [${ai.galaxy}:${ai.system}:${ai.position}]`,
            economy =
              level >= 1
                ? `Ressources : ${fmt(aiResources.metal)} métal, ${fmt(aiResources.crystal)} cristal, ${fmt(aiResources.deuterium)} deutérium.`
                : "Niveau d'espionnage insuffisant pour détecter les ressources.",
            fleet =
              level >= 3
                ? `Flotte : ${
                    Object.entries(aiFleet)
                      .filter(([, n]) => n > 0)
                      .map(([id, n]) => `${label(id)} ×${n}`)
                      .join(", ") || "aucune"
                  }.`
                : "Flotte : données masquées (espionnage niveau 3 requis).",
            defense =
              level >= 5
                ? `Défenses : ${
                    Object.entries(aiDefense)
                      .filter(([, n]) => n > 0)
                      .map(([id, n]) => `${label(id)} ×${n}`)
                      .join(", ") || "aucune"
                  }.`
                : "Défenses : données masquées (niveau 5 requis).",
            tech =
              level >= 7
                ? `Armes ${aiTech.weapons || 0}, Bouclier ${aiTech.shielding || 0}, Protection ${aiTech.armour || 0}.`
                : "Recherches : données masquées (niveau 7 requis).";
          reports.push(`${base} — ${economy} ${fleet} ${defense} ${tech}`);
        } else {
          const result = simulateCombat(
            m.ships,
            aiFleet,
            aiDefense,
            g.research,
            aiTech,
          );
          for (const [id, count] of Object.entries(result.survivingAttackers))
            ships[id] = (ships[id] || 0) + count;
          const destroyed = Object.fromEntries(
              Object.entries(m.ships).map(([id, count]) => [
                id,
                Math.max(0, count - (result.survivingAttackers[id] || 0)),
              ]),
            ),
            militaryUpdate = removeMilitaryInvestment(
              playerScores,
              scoreRemainders,
              destroyed,
            );
          playerScores = militaryUpdate.scores;
          scoreRemainders = militaryUpdate.remainders;
          let loot = { metal: 0, crystal: 0, deuterium: 0 };
          if (result.outcome === "win") {
            loot = plunder(
              aiResources,
              cargoCapacity(result.survivingAttackers, g.research),
            );
            for (const r of ["metal", "crystal", "deuterium"] as Resource[]) {
              resources[r] += loot[r];
              aiResources[r] -= loot[r];
            }
          }
          const fieldIndex = debrisFields.findIndex((f) =>
              sameCoords(f, m.galaxy, m.system, m.position),
            ),
            oldField =
              fieldIndex >= 0
                ? debrisFields[fieldIndex]
                : {
                    galaxy: m.galaxy,
                    system: m.system,
                    position: m.position,
                    metal: 0,
                    crystal: 0,
                  },
            field = {
              ...oldField,
              metal: oldField.metal + result.debris.metal,
              crystal: oldField.crystal + result.debris.crystal,
            };
          if (field.metal + field.crystal > 0)
            debrisFields =
              fieldIndex >= 0
                ? debrisFields.map((f, i) => (i === fieldIndex ? field : f))
                : [...debrisFields, field];
          const chance = moonChance(result.debris),
            hasMoon = moons.some((x) =>
              sameCoords(x, m.galaxy, m.system, m.position),
            );
          let moonCreated = false;
          if (!hasMoon && chance > 0 && Math.random() * 100 < chance) {
            moonCreated = true;
            moons.push({
              id: `moon-${m.galaxy}-${m.system}-${m.position}`,
              name: `Lune de ${ai.name}`,
              galaxy: m.galaxy,
              system: m.system,
              position: m.position,
              ownerId: ai.id,
              diameter: Math.floor(8000 + Math.random() * 944),
              fields: 1,
            });
          }
          const remainingFleet = result.survivingDefenderFleet,
            fleetCount = Object.values(remainingFleet).reduce(
              (a, b) => a + b,
              0,
            ),
            destroyedAiUnits = {
              ...Object.fromEntries(
                Object.entries(aiFleet).map(([id, count]) => [
                  id,
                  Math.max(0, count - (remainingFleet[id] || 0)),
                ]),
              ),
              ...Object.fromEntries(
                Object.entries(aiDefense).map(([id, count]) => [
                  id,
                  Math.max(0, count - (result.survivingDefense[id] || 0)),
                ]),
              ),
            },
            remainingMilitary = Math.max(
              0,
              (ai.militaryScore || 0) -
                militaryResourceValue(destroyedAiUnits) / 1000,
            );
          ais = ais.map((a) =>
            a.id === ai.id
              ? {
                  ...a,
                  fleet: fleetCount,
                  militaryScore: remainingMilitary,
                  score:
                    (a.economyScore || 0) +
                    (a.researchScore || 0) +
                    remainingMilitary,
                  fleetComposition: remainingFleet,
                  defenses: result.survivingDefense,
                  research: aiTech,
                  resources: aiResources,
                  debris: { metal: field.metal, crystal: field.crystal },
                  lastAction:
                    result.outcome === "win"
                      ? "Défenses endommagées par votre attaque"
                      : "Combat défensif terminé",
                }
              : a,
          );
          const verdict =
              result.outcome === "win"
                ? "Victoire"
                : result.outcome === "loss"
                  ? "Défaite"
                  : "Match nul",
            losses =
              Object.values(m.ships).reduce((a, b) => a + b, 0) -
              Object.values(result.survivingAttackers).reduce(
                (a, b) => a + b,
                0,
              );
          reports.push(
            `Rapport de combat — ${verdict} contre ${ai.name} après ${result.rounds} round(s). Pertes attaquantes : ${losses}. Flotte de retour : ${Object.values(result.survivingAttackers).reduce((a, b) => a + b, 0)}. Butin : ${fmt(loot.metal)} métal, ${fmt(loot.crystal)} cristal, ${fmt(loot.deuterium)} deutérium. Nouveau champ de débris spatial : ${fmt(result.debris.metal)} métal et ${fmt(result.debris.crystal)} cristal (${chance} % de chance de lune).${moonCreated ? ` Une lune de ${fmt(moons[moons.length - 1].diameter)} km s'est formée !` : ""} Les défenses détruites n'ont produit aucun débris et ont bénéficié de 70 % de réparation.`,
          );
        }
      }
      return {
        ...g,
        resources,
        darkMatter,
        merchants,
        ships,
        playerScores,
        scoreRemainders,
        aiEmpires: ais,
        debrisFields,
        moons,
        missions: g.missions.filter((m) => m.end > now),
        messages: [...reports, ...g.messages],
      };
    });
  }, [now, ready, game.missions]);
  const energy = useMemo(
    () =>
      economy(
        game.levels,
        game.research,
        game.ships,
        game.productionSettings,
        game.planets.find((p) => p.id === game.activePlanetId)?.position || 7,
      ),
    [
      game.levels,
      game.research,
      game.ships,
      game.productionSettings,
      game.planets,
      game.activePlanetId,
    ],
  );
  const prod = useMemo(
    () => ({
      metal: Math.floor(energy.rates.metal),
      crystal: Math.floor(energy.rates.crystal),
      deuterium: Math.floor(energy.rates.deuterium),
    }),
    [energy],
  );
  function label(id: string) {
    return (
      [...BUILDINGS, ...RESEARCH, ...SHIPS, ...DEFENSES].find(
        (x) => x.id === id,
      )?.name || id
    );
  }
  function cost(base: number[], level = 0, factor = 2, count = 1) {
    return base.map((v) => Math.floor(v * Math.pow(factor, level) * count));
  }
  function researchCost(base: number[], level = 0, factor = 2) {
    return base.map(
      (v) => Math.round((v * Math.pow(factor, level)) / 100) * 100,
    );
  }
  function can(c: number[]) {
    return (
      game.resources.metal >= c[0] &&
      game.resources.crystal >= c[1] &&
      game.resources.deuterium >= c[2]
    );
  }
  function buildingTime(c: number[]) {
    return Math.max(
      1,
      Math.ceil(
        ((c[0] + c[1]) /
          (2500 *
            (1 + (game.levels.robotics || 0)) *
            Math.pow(2, game.levels.nanite || 0))) *
          (3600 / ECONOMY_SPEED),
      ),
    );
  }
  function shipyardTime(c: number[]) {
    return Math.max(
      1,
      Math.ceil(
        ((c[0] + c[1]) /
          (2500 *
            (1 + (game.levels.shipyard || 0)) *
            Math.pow(2, game.levels.nanite || 0))) *
          3600 / SHIPYARD_SPEED,
      ),
    );
  }
  function effectiveLabLevel(researchId: string) {
    const minimumLab =
        (PREREQS[researchId] || []).find(
          (requirement) =>
            requirement.scope === "building" && requirement.id === "lab",
        )?.level || 0,
      active = game.levels.lab || 0,
      extra = game.planets
        .filter((p) => p.id !== game.activePlanetId)
        .map((p) => p.levels.lab || 0)
        .filter((labLevel) => labLevel >= minimumLab)
        .sort((a, b) => b - a)
        .slice(0, game.research.intergalactic || 0),
      lab = active + extra.reduce((a, b) => a + b, 0);
    return lab;
  }
  function researchTime(c: number[], researchId: string) {
    const lab = effectiveLabLevel(researchId);
    return Math.max(
      1,
      Math.ceil((((c[0] + c[1]) / (1000 * (1 + lab))) * 3600) / RESEARCH_SPEED),
    );
  }
  function unmet(id: string) {
    return (PREREQS[id] || []).filter(
      (r) =>
        (r.scope === "building"
          ? game.levels[r.id] || 0
          : game.research[r.id] || 0) < r.level,
    );
  }
  function reqText(id: string) {
    const missing = unmet(id);
    return missing.length
      ? missing.map((r) => `${label(r.id)} ${r.level}`).join(" · ")
      : "Prérequis remplis";
  }
  function launch(
    kind: "building" | "research" | "ship" | "defense",
    id: string,
    c: number[],
    seconds: number,
    count = 1,
  ) {
    const queueKey =
      kind === "building"
        ? "buildingQueue"
        : kind === "research"
          ? "researchQueue"
          : "shipyardQueue";
    const activePlanet = game.planets.find((p) => p.id === game.activePlanetId),
      fieldCapacity =
        (activePlanet?.fields || 188) + (game.levels.terraformer || 0) * 5;
    if (
      game[queueKey] ||
      !can(c) ||
      (kind === "building" && usedPlanetFields(game.levels) >= fieldCapacity)
    )
      return;
    setGame((g) => ({
      ...g,
      resources: {
        metal: g.resources.metal - c[0],
        crystal: g.resources.crystal - c[1],
        deuterium: g.resources.deuterium - c[2],
      },
      [queueKey]: {
        kind,
        id,
        end: Date.now() + seconds * 1000,
        amount: count,
        spent: c[0] + c[1] + c[2],
      },
    }));
  }
  function demolish(id: string, base: number[], factor: number) {
    const level = game.levels[id] || 0;
    if (level < 1 || game.buildingQueue || id === "terraformer") return;
    const full = cost(base, level - 1, factor),
      ionDiscount = Math.max(
        0,
        1 - Math.min(25, game.research.ion || 0) * 0.04,
      ),
      price = full.map((v) => Math.floor(v * ionDiscount));
    if (!can(price)) return;
    const seconds = buildingTime(full);
    setGame((g) => ({
      ...g,
      resources: {
        metal: g.resources.metal - price[0],
        crystal: g.resources.crystal - price[1],
        deuterium: g.resources.deuterium - price[2],
      },
      buildingQueue: {
        kind: "building",
        id,
        end: Date.now() + seconds * 1000,
        direction: -1,
        destroyedValue: full[0] + full[1] + full[2],
      },
      messages: [
        `Démolition de ${label(id)} lancée · réduction Ions ${Math.min(100, (g.research.ion || 0) * 4)} %.`,
        ...g.messages,
      ],
    }));
  }
  function reset() {
    if (confirm("Réinitialiser entièrement la partie ?")) {
      localStorage.removeItem(SAVE_KEY);
      setGame({ ...INITIAL, last: Date.now() });
    }
  }
  function setProduction(id: keyof EnergySettings, value: number) {
    setGame((g) => ({
      ...g,
      productionSettings: { ...g.productionSettings, [id]: value },
    }));
  }
  function snapshot(g: Save): PlanetState[] {
    return g.planets.map((p) =>
      p.id === g.activePlanetId
        ? {
            ...p,
            name: g.planetName,
            resources: { ...g.resources },
            levels: { ...g.levels },
            ships: { ...g.ships },
            defenses: { ...g.defenses },
            buildingQueue: g.buildingQueue,
            shipyardQueue: g.shipyardQueue,
            productionSettings: { ...g.productionSettings },
            last: Date.now(),
          }
        : p,
    );
  }
  function switchPlanet(id: string) {
    setGame((g) => {
      const planets = snapshot(g),
        target = planets.find((p) => p.id === id);
      if (!target) return g;
      const hours = Math.max(0, (Date.now() - target.last) / 3600000),
        settings = { ...DEFAULT_PRODUCTION, ...target.productionSettings },
        rates = economy(
          target.levels,
          g.research,
          target.ships,
          settings,
          target.position,
        ).rates;
      const resources = {
        metal: Math.min(
          storageCapacity(target.levels.metalStorage || 0),
          Math.max(0, target.resources.metal + rates.metal * hours),
        ),
        crystal: Math.min(
          storageCapacity(target.levels.crystalStorage || 0),
          Math.max(0, target.resources.crystal + rates.crystal * hours),
        ),
        deuterium: Math.min(
          storageCapacity(target.levels.deutTank || 0),
          Math.max(0, target.resources.deuterium + rates.deuterium * hours),
        ),
      };
      return {
        ...g,
        planets: planets.map((p) =>
          p.id === id ? { ...p, resources, last: Date.now() } : p,
        ),
        activePlanetId: id,
        planetName: target.name,
        resources,
        levels: { ...target.levels },
        ships: { ...target.ships },
        defenses: { ...target.defenses },
        buildingQueue: target.buildingQueue || null,
        shipyardQueue: target.shipyardQueue || null,
        productionSettings: settings,
        last: Date.now(),
        messages: [
          `Commandement transféré vers ${target.name}.`,
          ...g.messages,
        ],
      };
    });
  }
  function colonize(galaxy: number, system: number, position: number) {
    if ((game.ships.colonyShip || 0) < 1) return;
    const max = maxPlanetsForAstrophysics(game.research.astrophysics || 0);
    if (game.planets.length >= max) return;
    const id = `p-${galaxy}-${system}-${position}`;
    if (game.planets.some((p) => p.id === id)) return;
    setGame((g) => {
      const planets = snapshot(g);
      const newPlanet: PlanetState = {
        id,
        name: `Colonie ${g.planets.length}`,
        galaxy,
        system,
        position,
        fields: planetFieldsForPosition(position),
        resources: { metal: 500, crystal: 500, deuterium: 0 },
        levels: {
          metalMine: 0,
          crystalMine: 0,
          deutSynth: 0,
          solar: 0,
          robotics: 0,
          shipyard: 0,
          lab: 0,
        },
        ships: {},
        defenses: {},
        buildingQueue: null,
        shipyardQueue: null,
        productionSettings: { ...DEFAULT_PRODUCTION },
        last: Date.now(),
      };
      return {
        ...g,
        ships: { ...g.ships, colonyShip: g.ships.colonyShip - 1 },
        planets: [...planets, newPlanet],
        messages: [
          `Nouvelle colonie fondée en [${galaxy}:${system}:${position}].`,
          ...g.messages,
        ],
      };
    });
  }
  function launchMission(
    type: "espionage" | "attack",
    ai: AiEmpire,
    selection: Levels,
  ) {
    const limit = 1 + (game.research.computer || 0);
    if (game.missions.length >= limit) return false;
    const requested =
      type === "espionage"
        ? Number(
            window.prompt(
              `Nombre de sondes à envoyer vers ${ai.name} (1 à ${game.ships.probe || 0})`,
              String(Math.min(7, game.ships.probe || 1)),
            ),
          )
        : 0;
    if (type === "espionage" && (!Number.isFinite(requested) || requested < 1))
      return false;
    const sent =
      type === "espionage"
        ? { probe: Math.max(1, Math.floor(requested)) }
        : Object.fromEntries(
            Object.entries(selection).filter(([, n]) => n > 0),
          );
    if (
      !Object.keys(sent).length ||
      Object.entries(sent).some(([id, n]) => (game.ships[id] || 0) < n)
    )
      return false;
    const seconds = flightSeconds(
        activePlanet,
        ai.galaxy,
        ai.system,
        ai.position,
        sent,
        game.research,
      ),
      start = Date.now();
    setGame((g) => ({
      ...g,
      ships: {
        ...g.ships,
        ...Object.fromEntries(
          Object.entries(sent).map(([id, n]) => [id, (g.ships[id] || 0) - n]),
        ),
      },
      missions: [
        ...g.missions,
        {
          id: `m-${start}`,
          type,
          targetId: ai.id,
          targetName: ai.name,
          galaxy: ai.galaxy,
          system: ai.system,
          position: ai.position,
          ships: sent,
          start,
          end: start + seconds * 1000,
        },
      ],
      messages: [
        `${type === "espionage" ? `Espionnage (${sent.probe} sonde${sent.probe > 1 ? "s" : ""})` : "Attaque"} lancé contre ${ai.name} · arrivée dans ${duration(seconds)}.`,
        ...g.messages,
      ],
    }));
    return true;
  }
  function launchRecycle(
    galaxy: number,
    system: number,
    position: number,
    count: number,
  ) {
    const amount = Math.min(Math.floor(count), game.ships.recycler || 0),
      limit = 1 + (game.research.computer || 0);
    if (amount < 1 || game.missions.length >= limit) return false;
    const sent = { recycler: amount },
      seconds = flightSeconds(
        activePlanet,
        galaxy,
        system,
        position,
        sent,
        game.research,
      ),
      start = Date.now();
    setGame((g) => ({
      ...g,
      ships: { ...g.ships, recycler: (g.ships.recycler || 0) - amount },
      missions: [
        ...g.missions,
        {
          id: `r-${start}`,
          type: "recycle",
          targetId: `df-${galaxy}-${system}-${position}`,
          targetName: "Champ de débris",
          galaxy,
          system,
          position,
          ships: sent,
          start,
          end: start + seconds * 1000,
        },
      ],
      messages: [
        `Recyclage lancé vers [${galaxy}:${system}:${position}] avec ${amount} recycleur(s) · arrivée dans ${duration(seconds)}.`,
        ...g.messages,
      ],
    }));
    return true;
  }
  const activePlanet =
    game.planets.find((p) => p.id === game.activePlanetId) || game.planets[0];
  const usedFields = usedPlanetFields(game.levels),
    fieldCapacity =
      (activePlanet?.fields || 188) + (game.levels.terraformer || 0) * 5,
    planetFull = usedFields >= fieldCapacity;
  const activeQueues = [
    game.buildingQueue,
    game.researchQueue,
    game.shipyardQueue,
  ].filter(Boolean) as Exclude<Queue, null>[];
  return (
    <div className="app">
      <header>
        <button className="brand" onClick={() => setTab("overview")}>
          <span className="mark">A</span>
          <span>
            SPACE<small>GAME</small>
          </span>
        </button>
        <div className="resources">
          {(["metal", "crystal", "deuterium"] as Resource[]).map((r, i) => (
            <div className={`res r${i}`} key={r}>
              <i>{["◆", "◇", "◉"][i]}</i>
              <span>
                <b>{fmt(game.resources[r])}</b>
                <small>
                  {prod[r] >= 0 ? "+" : ""}
                  {fmt(prod[r])}/h
                </small>
              </span>
            </div>
          ))}
          <div className="res darkMatterRes" title={`${game.merchants || 0} marchand(s) disponible(s)`}>
            <i>✦</i>
            <span>
              <b>{fmt(game.darkMatter || 0)}</b>
              <small>MATIÈRE NOIRE · {game.merchants || 0} MARCHAND(S)</small>
            </span>
          </div>
          <button
            className={`energyRes ${energy.balance < 0 ? "negative" : ""}`}
            onClick={() => setTab("energy")}
          >
            <i>ϟ</i>
            <span>
              <b>
                {fmt(energy.balance)} / {fmt(energy.produced)}
              </b>
              <small>ÉNERGIE · {Math.floor(energy.factor * 100)}%</small>
            </span>
          </button>
        </div>
        <div className="coords">
          <span>{game.planetName}</span>
          <small>
            [{activePlanet?.galaxy || 1}:{activePlanet?.system || 42}:
            {activePlanet?.position || 7}]
          </small>
        </div>
      </header>
      <aside>
        <div className="commander">
          <div className="avatar">
            {game.commanderName
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div>
            <small>COMMANDANT</small>
            <strong>{game.commanderName}</strong>
            <em>Niveau 6</em>
          </div>
        </div>
        <nav>
          {NAV.map(([id, n, ic]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <i>{ic}</i>
              {n}
              {id === "messages" && game.messages.length > 0 ? (
                <b>{game.messages.length}</b>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="universe">
          <span>UNIVERS</span>
          <strong>Orion Solo</strong>
          <small>Économie ×5 · Recherche ×5 · Flotte ×2</small>
        </div>
      </aside>
      <main>
        <div className="topline">
          <div>
            <span>SECTEUR ORION</span>
            <b>/</b>
            <strong>{NAV.find((x) => x[0] === tab)?.[1]}</strong>
          </div>
          {activeQueues.length ? (
            <div className="queue multi">
              {activeQueues.map((q) => (
                <span key={q.kind}>
                  <b>
                    {q.kind === "building"
                      ? "BÂT."
                      : q.kind === "research"
                        ? "RECH."
                        : "CHANTIER"}
                  </b>{" "}
                  {label(q.id)}{" "}
                  <time>
                    {duration(Math.max(0, Math.ceil((q.end - now) / 1000)))}
                  </time>
                </span>
              ))}
            </div>
          ) : (
            <span className="idle">AUCUNE ACTIVITÉ</span>
          )}
        </div>
        <div className="planetBar">
          <span>MONDES</span>
          {game.planets.map((p) => (
            <button
              key={p.id}
              className={p.id === game.activePlanetId ? "active" : ""}
              onClick={() => switchPlanet(p.id)}
            >
              <i>●</i>
              <b>{p.name}</b>
              <small>
                [{p.galaxy}:{p.system}:{p.position}] · {p.fields || 188} cases
              </small>
            </button>
          ))}
          <button className="addWorld" onClick={() => setTab("galaxy")}>
            ＋ Coloniser
          </button>
        </div>
        {tab === "overview" && (
          <Overview game={game} prod={prod} setTab={setTab} />
        )}
        {tab === "energy" && (
          <EnergyPanel
            game={game}
            energy={energy}
            setProduction={setProduction}
          />
        )}
        {tab === "buildings" && (
          <section>
            <Title
              pre="INFRASTRUCTURE"
              title="Bâtiments planétaires"
              sub="Durées divisées par 5, puis réduites par l'usine de robots et divisées par deux à chaque niveau de nanites."
            />
            <div className="cards">
              {BUILDINGS.map((b) => {
                const lvl = game.levels[b.id] || 0,
                  c = cost(b.base, lvl, b.factor),
                  demolitionBase =
                    lvl > 0 ? cost(b.base, lvl - 1, b.factor) : [0, 0, 0],
                  ionFactor = Math.max(
                    0,
                    1 - Math.min(25, game.research.ion || 0) * 0.04,
                  ),
                  demolitionCost = demolitionBase.map((v) =>
                    Math.floor(v * ionFactor),
                  ),
                  locked = unmet(b.id).length > 0,
                  image = "image" in b ? b.image : undefined,
                  t = buildingTime(c);
                return (
                  <Card
                    key={b.id}
                    icon={b.icon}
                    image={image}
                    name={b.name}
                    desc={b.desc}
                    level={`NIVEAU ${lvl} · ${duration(t)}`}
                    cost={c}
                    locked={locked}
                    requirements={
                      planetFull
                        ? `Planète pleine · ${usedFields}/${fieldCapacity} cases`
                        : reqText(b.id)
                    }
                    disabled={
                      !!game.buildingQueue || !can(c) || locked || planetFull
                    }
                    action="Améliorer"
                    onClick={() => launch("building", b.id, c, t)}
                    secondaryAction={
                      lvl > 0 && b.id !== "terraformer"
                        ? `Démolir · ${fmt(demolitionCost[0])} M / ${fmt(demolitionCost[1])} C / ${fmt(demolitionCost[2])} D`
                        : undefined
                    }
                    secondaryDisabled={
                      !!game.buildingQueue || !can(demolitionCost)
                    }
                    onSecondaryClick={() => demolish(b.id, b.base, b.factor)}
                  />
                );
              })}
            </div>
          </section>
        )}
        {tab === "research" && (
          <section>
            <Title
              pre="SCIENCE"
              title="Centre de recherche"
              sub="Durées ×5 avec le laboratoire actif et les meilleurs laboratoires reliés par le réseau intergalactique."
            />
            <div className="cards">
              {RESEARCH.map((b) => {
                const lvl = game.research[b.id] || 0,
                  c = researchCost(
                    b.base,
                    lvl,
                    b.id === "astrophysics" ? 1.75 : 2,
                  ),
                  gravitonEnergy =
                    b.id === "graviton" ? 300000 * Math.pow(3, lvl) : 0,
                  lacksGravitonEnergy =
                    gravitonEnergy > 0 && energy.balance < gravitonEnergy,
                  locked = unmet(b.id).length > 0 || lacksGravitonEnergy,
                  t = researchTime(c, b.id),
                  networkLab = effectiveLabLevel(b.id);
                return (
                  <Card
                    key={b.id}
                    icon={b.icon}
                    name={b.name}
                    desc={b.desc}
                    level={`NIVEAU ${lvl} · LABO EFFECTIF ${networkLab} · ${duration(t)}`}
                    cost={c}
                    locked={locked}
                    requirements={
                      lacksGravitonEnergy
                        ? `Énergie requise : ${fmt(gravitonEnergy)} · disponible : ${fmt(Math.max(0, energy.balance))}`
                        : reqText(b.id)
                    }
                    disabled={!!game.researchQueue || !can(c) || locked}
                    action="Rechercher"
                    onClick={() => launch("research", b.id, c, t)}
                  />
                );
              })}
            </div>
          </section>
        )}
        {tab === "shipyard" && (
          <section>
            <Title
              pre="ORBITALE"
              title="Chantier spatial"
              sub="Séries jusqu’à 1 000 000 d’unités · vitesse ×5, puis bonus du chantier spatial et des nanites."
            />
            <div className="amount">
              <span>Quantité</span>
              <button onClick={() => setAmount(Math.max(1, amount - 10))}>−10</button>
              <button onClick={() => setAmount(Math.max(1, amount - 1))}>−</button>
              <input
                aria-label="Quantité de vaisseaux à construire"
                type="number"
                min={1}
                max={1000000}
                value={amount}
                onChange={(event) =>
                  setAmount(
                    Math.min(
                      1000000,
                      Math.max(1, Math.floor(Number(event.target.value) || 1)),
                    ),
                  )
                }
              />
              <button onClick={() => setAmount(Math.min(1000000, amount + 1))}>+</button>
              <button onClick={() => setAmount(Math.min(1000000, amount + 10))}>+10</button>
            </div>
            <div className="cards">
              {SHIPS.map((b) => {
                const c = cost(b.base, 0, 1, amount),
                  locked = unmet(b.id).length > 0,
                  t = shipyardTime(c);
                return (
                  <Card
                    key={b.id}
                    icon={b.icon}
                    name={b.name}
                    desc={
                      shipCargo(b.id, game.research) > 0
                        ? `${b.desc} · Fret actuel ${fmt(shipCargo(b.id, game.research))} (+${(game.research.hyperspaceTech || 0) * 5} % Hyperespace)`
                        : b.desc
                    }
                    level={`${game.ships[b.id] || 0} DISPONIBLE(S) · ${duration(t)}`}
                    cost={c}
                    locked={locked}
                    requirements={reqText(b.id)}
                    disabled={!!game.shipyardQueue || !can(c) || locked}
                    action={`Construire ×${amount}`}
                    onClick={() => launch("ship", b.id, c, t, amount)}
                  />
                );
              })}
            </div>
          </section>
        )}
        {tab === "defense" && (
          <section>
            <Title
              pre="PROTECTION PLANÉTAIRE"
              title="Défenses"
              sub="Séries jusqu’à 1 000 000 d’unités · mêmes bonus de vitesse que les vaisseaux."
            />
            <div className="amount">
              <span>Quantité</span>
              <button onClick={() => setAmount(Math.max(1, amount - 10))}>−10</button>
              <button onClick={() => setAmount(Math.max(1, amount - 1))}>−</button>
              <input
                aria-label="Quantité de défenses à construire"
                type="number"
                min={1}
                max={1000000}
                value={amount}
                onChange={(event) =>
                  setAmount(
                    Math.min(
                      1000000,
                      Math.max(1, Math.floor(Number(event.target.value) || 1)),
                    ),
                  )
                }
              />
              <button onClick={() => setAmount(Math.min(1000000, amount + 1))}>+</button>
              <button onClick={() => setAmount(Math.min(1000000, amount + 10))}>+10</button>
            </div>
            <div className="cards">
              {DEFENSES.map((b) => {
                const c = cost(b.base, 0, 1, amount),
                  locked = unmet(b.id).length > 0,
                  t = shipyardTime(c);
                return (
                  <Card
                    key={b.id}
                    icon={b.icon}
                    name={b.name}
                    desc={b.desc}
                    level={`${game.defenses[b.id] || 0} DISPONIBLE(S) · ${duration(t)}`}
                    cost={c}
                    locked={locked}
                    requirements={reqText(b.id)}
                    disabled={!!game.shipyardQueue || !can(c) || locked}
                    action={`Construire ×${amount}`}
                    onClick={() => launch("defense", b.id, c, t, amount)}
                  />
                );
              })}
            </div>
          </section>
        )}
        {tab === "tech" && <TechTree game={game} />}
        {tab === "fleet" && (
          <Fleet game={game} setGame={setGame} now={now} />
        )}{" "}
        {tab === "galaxy" && (
          <Galaxy
            game={game}
            colonize={colonize}
            launchMission={launchMission}
            launchRecycle={launchRecycle}
          />
        )}{" "}
        {tab === "ranking" && <Ranking game={game} />}{" "}
        {tab === "messages" && (
          <Messages
            messages={game.messages}
            clear={() => setGame((g) => ({ ...g, messages: [] }))}
          />
        )}{" "}
        {tab === "settings" && <Settings game={game} setGame={setGame} />}
        <button className="reset" onClick={reset}>
          Réinitialiser la partie
        </button>
      </main>
    </div>
  );
}

function Title({
  pre,
  title,
  sub,
}: {
  pre: string;
  title: string;
  sub: string;
}) {
  return (
    <div className="title">
      <span>{pre}</span>
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
  );
}
function Cost({ c }: { c: number[] }) {
  return (
    <div className="cost">
      <span className="m">◆ {fmt(c[0])}</span>
      <span className="c">◇ {fmt(c[1])}</span>
      <span className="d">◉ {fmt(c[2])}</span>
    </div>
  );
}
function Card({
  icon,
  image,
  name,
  desc,
  level,
  cost,
  disabled,
  locked,
  requirements,
  action,
  onClick,
  secondaryAction,
  secondaryDisabled,
  onSecondaryClick,
}: {
  icon: string;
  image?: string;
  name: string;
  desc: string;
  level: string;
  cost: number[];
  disabled: boolean;
  locked: boolean;
  requirements: string;
  action: string;
  onClick: () => void;
  secondaryAction?: string;
  secondaryDisabled?: boolean;
  onSecondaryClick?: () => void;
}) {
  return (
    <article
      className={`card ${image ? "hasAsset" : ""} ${locked ? "locked" : ""}`}
    >
      {image ? (
        <div
          className="cardAsset"
          style={{
            backgroundImage: `linear-gradient(90deg,rgba(8,17,26,.05),rgba(8,17,26,.92)),url(${image})`,
          }}
          role="img"
          aria-label={`Illustration ${name}`}
        />
      ) : (
        <div className="cardIcon">{icon}</div>
      )}
      <div className="cardBody">
        <span className="level">{level}</span>
        <h3>{name}</h3>
        <p>{desc}</p>
        <div className={`requirements ${locked ? "missing" : "ready"}`}>
          {locked ? "VERROUILLÉ · " : "✓ "}
          {requirements}
        </div>
        <Cost c={cost} />
        <button disabled={disabled} onClick={onClick}>
          {action}
          <span>›</span>
        </button>
        {secondaryAction && onSecondaryClick && (
          <button
            className="demolishButton"
            disabled={secondaryDisabled}
            onClick={onSecondaryClick}
          >
            {secondaryAction}
            <span>−</span>
          </button>
        )}
      </div>
    </article>
  );
}
function Hint({ children }: { children: React.ReactNode }) {
  return <div className="hint">⌁ {children}</div>;
}
function EnergyPanel({
  game,
  energy,
  setProduction,
}: {
  game: Save;
  energy: ReturnType<typeof economy>;
  setProduction: (id: keyof EnergySettings, value: number) => void;
}) {
  const rows: [keyof EnergySettings, string, string, number, number][] = [
    [
      "metalMine",
      "Mine de métal",
      `Niveau ${game.levels.metalMine || 0}`,
      energy.rates.metal,
      -energy.details.usedMetal,
    ],
    [
      "crystalMine",
      "Mine de cristal",
      `Niveau ${game.levels.crystalMine || 0}`,
      energy.rates.crystal,
      -energy.details.usedCrystal,
    ],
    [
      "deutSynth",
      "Synthétiseur de deutérium",
      `Niveau ${game.levels.deutSynth || 0}`,
      energy.rates.deuterium + energy.details.fusionDeut,
      -energy.details.usedDeut,
    ],
    [
      "solar",
      "Centrale solaire",
      `Niveau ${game.levels.solar || 0}`,
      0,
      energy.details.solarEnergy,
    ],
    [
      "fusion",
      "Centrale de fusion",
      `Niveau ${game.levels.fusion || 0}`,
      -energy.details.fusionDeut,
      energy.details.fusionEnergy,
    ],
    [
      "solarSatellite",
      "Satellites solaires",
      `${game.ships.solarSatellite || 0} en orbite`,
      0,
      energy.details.satEnergy,
    ],
  ];
  return (
    <section>
      <Title
        pre="GESTION ÉNERGÉTIQUE"
        title="Production des ressources"
        sub={`Température maximale ${energy.details.maxTemp}°C · Réglez les installations par paliers de 10 %.`}
      />
      <div className={`energySummary ${energy.balance < 0 ? "deficit" : ""}`}>
        <div>
          <small>PRODUCTION</small>
          <b>+{fmt(energy.produced)}</b>
        </div>
        <div>
          <small>CONSOMMATION</small>
          <b>−{fmt(energy.consumed)}</b>
        </div>
        <div>
          <small>SOLDE</small>
          <b>
            {energy.balance > 0 ? "+" : ""}
            {fmt(energy.balance)}
          </b>
        </div>
        <div>
          <small>FACTEUR DE PRODUCTION</small>
          <b>{Math.floor(energy.factor * 100)}%</b>
        </div>
      </div>
      {energy.balance < 0 && (
        <Hint>
          Énergie insuffisante : les mines produisent à{" "}
          {Math.floor(energy.factor * 100)} %. Réduisez une mine ou augmentez
          les générateurs.
        </Hint>
      )}
      <div className="energyTable">
        <div className="energyTableHead">
          <span>INSTALLATION</span>
          <span>MÉTAL</span>
          <span>CRISTAL</span>
          <span>DEUTÉRIUM</span>
          <span>ÉNERGIE</span>
          <span>RENDEMENT</span>
        </div>
        {rows.map(([id, name, level, resource, power]) => (
          <div className="energyRow" key={id}>
            <div>
              <b>{name}</b>
              <small>{level}</small>
            </div>
            <span>{id === "metalMine" ? `+${fmt(resource)}` : "—"}</span>
            <span>{id === "crystalMine" ? `+${fmt(resource)}` : "—"}</span>
            <span className={resource < 0 ? "negative" : ""}>
              {id === "deutSynth" || id === "fusion"
                ? `${resource >= 0 ? "+" : ""}${fmt(resource)}`
                : "—"}
            </span>
            <span className={power < 0 ? "negative" : "positive"}>
              {power >= 0 ? "+" : ""}
              {fmt(power)}
            </span>
            <select
              aria-label={`Rendement ${name}`}
              value={game.productionSettings[id]}
              onChange={(e) => setProduction(id, Number(e.target.value))}
            >
              {Array.from({ length: 11 }, (_, i) => (
                <option value={i * 10} key={i}>
                  {i * 10}%
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <p className="energyNote">
        La centrale de fusion consomme du deutérium. Son rendement énergétique
        augmente avec la technologie Énergie. Les satellites produisent selon la
        température de la planète.
      </p>
    </section>
  );
}
function TechTree({ game }: { game: Save }) {
  const groups = [
    { name: "Bâtiments", items: BUILDINGS, scope: "building" as const },
    { name: "Recherches", items: RESEARCH, scope: "research" as const },
    { name: "Vaisseaux", items: SHIPS, scope: "ship" as const },
    { name: "Défenses", items: DEFENSES, scope: "defense" as const },
  ];
  const get = (r: Req) =>
    r.scope === "building" ? game.levels[r.id] || 0 : game.research[r.id] || 0;
  return (
    <section>
      <Title
        pre="DÉPENDANCES"
        title="Arbres technologiques"
        sub="Vue complète des chaînes de déblocage de votre empire."
      />
      <div className="treeLegend">
        <span className="ok">● Disponible</span>
        <span className="blocked">● Prérequis manquants</span>
      </div>
      {groups.map((group) => (
        <div className="techGroup" key={group.name}>
          <h2>{group.name}</h2>
          <div>
            {group.items.map((item) => {
              const reqs = PREREQS[item.id] || [],
                ready = reqs.every((r) => get(r) >= r.level);
              const level =
                group.scope === "building"
                  ? game.levels[item.id] || 0
                  : group.scope === "research"
                    ? game.research[item.id] || 0
                    : group.scope === "ship"
                      ? game.ships[item.id] || 0
                      : game.defenses[item.id] || 0;
              return (
                <article key={item.id} className={ready ? "ready" : "blocked"}>
                  <i>{item.icon}</i>
                  <div>
                    <b>{item.name}</b>
                    <small>
                      {level
                        ? `${group.scope === "ship" || group.scope === "defense" ? level + " construit(s)" : "Niveau " + level}`
                        : "Non développé"}
                    </small>
                  </div>
                  <ul>
                    {reqs.length ? (
                      reqs.map((r) => {
                        const current = get(r),
                          ok = current >= r.level;
                        return (
                          <li
                            className={ok ? "ok" : ""}
                            key={`${item.id}-${r.id}`}
                          >
                            {ok ? "✓" : "○"}{" "}
                            {[...BUILDINGS, ...RESEARCH].find(
                              (x) => x.id === r.id,
                            )?.name || r.id}{" "}
                            {r.level}{" "}
                            <em>
                              ({current}/{r.level})
                            </em>
                          </li>
                        );
                      })
                    ) : (
                      <li className="ok">✓ Aucun prérequis</li>
                    )}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
function Overview({
  game,
  prod,
  setTab,
}: {
  game: Save;
  prod: Record<Resource, number>;
  setTab: (s: string) => void;
}) {
  const used = Object.values(game.levels).reduce((a, b) => a + b, 0),
    planet =
      game.planets.find((world) => world.id === game.activePlanetId) ||
      game.planets[0],
    totalFields = (planet?.fields || 188) + (game.levels.terraformer || 0) * 5,
    diameter = Math.floor(Math.sqrt(planet?.fields || 188) * 1000),
    globalPoints =
      (game.playerScores?.economy || 0) +
      (game.playerScores?.research || 0) +
      (game.playerScores?.military || 0);
  return (
    <section>
      <Title
        pre={planet?.id === "home" ? "COLONIE PRINCIPALE" : "MONDE COLONIAL"}
        title={game.planetName}
        sub={`Monde tellurique · Position [${planet?.galaxy || 1}:${planet?.system || 42}:${planet?.position || 7}]`}
      />
      <div className="hero">
        <div className="planet">
          <div className="glow"></div>
          <div className="sphere">
            <span></span>
          </div>
        </div>
        <div className="planetData">
          <span>ÉTAT DE LA COLONIE</span>
          <h2>Stable & opérationnelle</h2>
          <div className="stats">
            <div>
              <small>DIAMÈTRE</small>
              <b>{fmt(diameter)} km</b>
            </div>
            <div>
              <small>CASES</small>
              <b>
                {used} / {totalFields}
              </b>
            </div>
            <div>
              <small>POINTS</small>
              <b>{fmt(globalPoints)}</b>
            </div>
          </div>
          <button onClick={() => setTab("buildings")}>
            Développer la colonie <b>›</b>
          </button>
        </div>
      </div>
      <div className="overviewGrid">
        <article className="panel">
          <span>PRODUCTION HORAIRE</span>
          {(["metal", "crystal", "deuterium"] as Resource[]).map((r, i) => (
            <div className="prod" key={r}>
              <i className={`r${i}`}>{["◆", "◇", "◉"][i]}</i>
              <b>{["Métal", "Cristal", "Deutérium"][i]}</b>
              <strong>+{fmt(prod[r])}</strong>
              <div>
                <span
                  style={{ width: `${Math.min(100, prod[r] / 2)}%` }}
                ></span>
              </div>
            </div>
          ))}
        </article>
        <article className="panel objectives">
          <span>OBJECTIFS DU COMMANDANT</span>
          <p className={game.levels.metalMine >= 5 ? "done" : ""}>
            <i>{game.levels.metalMine >= 5 ? "✓" : "1"}</i>
            <span>
              <b>Fondations solides</b>
              <small>Mine de métal niveau 5</small>
            </span>
          </p>
          <p className={game.levels.lab >= 1 ? "done" : ""}>
            <i>{game.levels.lab >= 1 ? "✓" : "2"}</i>
            <span>
              <b>Premier laboratoire</b>
              <small>Construire un laboratoire</small>
            </span>
          </p>
          <p className={game.ships.smallCargo >= 1 ? "done" : ""}>
            <i>{game.ships.smallCargo >= 1 ? "✓" : "3"}</i>
            <span>
              <b>Vers les étoiles</b>
              <small>Construire un transporteur</small>
            </span>
          </p>
        </article>
      </div>
    </section>
  );
}
function Fleet({
  game,
  setGame,
  now,
}: {
  game: Save;
  setGame: React.Dispatch<React.SetStateAction<Save>>;
  now: number;
}) {
  const astro = game.research.astrophysics || 0,
    expeditionLimit = expeditionSlotsForAstrophysics(astro),
    activeExpeditions = game.missions.filter(
      (m) => m.type === "expedition",
    ).length;
  const [expeditionSelection, setExpeditionSelection] = useState<Levels>({});
  const expeditionShips = SHIPS.filter(
      (ship) =>
        !["solarSatellite", "crawler"].includes(ship.id) &&
        (game.ships[ship.id] || 0) > 0,
    ),
    selectedExpeditionTotal = Object.values(expeditionSelection).reduce(
      (sum, amount) => sum + amount,
      0,
    );
  function expedition() {
    if (!selectedExpeditionTotal || activeExpeditions >= expeditionLimit) return;
    const sent = Object.fromEntries(
      Object.entries(expeditionSelection)
        .map(([id, amount]) => [
          id,
          Math.min(Math.max(0, Math.floor(amount)), game.ships[id] || 0),
        ])
        .filter(([, amount]) => Number(amount) > 0),
    ) as Levels;
    if (!Object.keys(sent).length) return;
    const start = Date.now(),
      seconds = Math.ceil(3600 / FLEET_SPEED);
    setGame((g) => ({
      ...g,
      ships: {
        ...g.ships,
        ...Object.fromEntries(
          Object.entries(sent).map(([id, n]) => [id, (g.ships[id] || 0) - n]),
        ),
      },
      missions: [
        ...g.missions,
        {
          id: `e-${start}`,
          type: "expedition",
          targetId: "deep-space",
          targetName: "Espace profond",
          galaxy: 0,
          system: 0,
          position: 16,
          ships: sent,
          start,
          end: start + seconds * 1000,
        },
      ],
      messages: [
        `Une expédition a quitté l'orbite pour la position 16 avec ${Object.values(sent).reduce((a, b) => a + b, 0)} vaisseau(x).`,
        ...g.messages,
      ],
    }));
    setExpeditionSelection({});
  }
  function moonShot() {
    const planet = game.planets.find((p) => p.id === game.activePlanetId);
    if (
      !planet ||
      (game.ships.lightFighter || 0) < 2000 ||
      game.moons.some((m) =>
        sameCoords(m, planet.galaxy, planet.system, planet.position),
      )
    )
      return;
    setGame((g) => {
      const success = Math.random() < 0.3,
        index = g.debrisFields.findIndex((f) =>
          sameCoords(f, planet.galaxy, planet.system, planet.position),
        ),
        base =
          index >= 0
            ? g.debrisFields[index]
            : {
                galaxy: planet.galaxy,
                system: planet.system,
                position: planet.position,
                metal: 0,
                crystal: 0,
              },
        field = {
          ...base,
          metal: base.metal + 1800000,
          crystal: base.crystal + 600000,
        },
        debrisFields =
          index >= 0
            ? g.debrisFields.map((f, i) => (i === index ? field : f))
            : [...g.debrisFields, field],
        moons = success
          ? [
              ...g.moons,
              {
                id: `moon-${planet.galaxy}-${planet.system}-${planet.position}`,
                name: `Lune de ${planet.name}`,
                galaxy: planet.galaxy,
                system: planet.system,
                position: planet.position,
                ownerId: "player",
                diameter: Math.floor(8000 + Math.random() * 944),
                fields: 1,
              },
            ]
          : g.moons,
        militaryUpdate = removeMilitaryInvestment(
          g.playerScores,
          g.scoreRemainders,
          { lightFighter: 2000 },
        );
      return {
        ...g,
        ships: { ...g.ships, lightFighter: g.ships.lightFighter - 2000 },
        playerScores: militaryUpdate.scores,
        scoreRemainders: militaryUpdate.remainders,
        debrisFields,
        moons,
        messages: [
          `Tentative de lune : 2 000 chasseurs légers sacrifiés. ${success ? "Une lune s'est formée !" : "Échec de formation lunaire."} Le champ contient ${fmt(field.metal)} métal et ${fmt(field.crystal)} cristal.`,
          ...g.messages,
        ],
      };
    });
  }
  return (
    <section>
      <Title
        pre="COMMANDEMENT"
        title="Flottes"
        sub="Mouvements en direct · vitesse de flotte ×2 · le vaisseau le plus lent détermine la durée."
      />
      <div className="driveSpeeds">
        <div>
          <span>COMBUSTION</span>
          <b>Niv. {game.research.combustion || 0}</b>
          <small>+{(game.research.combustion || 0) * 10}% vitesse</small>
        </div>
        <div>
          <span>IMPULSION</span>
          <b>Niv. {game.research.impulse || 0}</b>
          <small>+{(game.research.impulse || 0) * 20}% vitesse</small>
        </div>
        <div>
          <span>HYPERESPACE</span>
          <b>Niv. {game.research.hyperdrive || 0}</b>
          <small>+{(game.research.hyperdrive || 0) * 30}% vitesse</small>
        </div>
      </div>
      <div className="expeditionQuota">
        <span>TENTATIVE DE LUNE SOLO · 30 %</span>
        <b>2 000 chasseurs légers</b>
        <small>Les vaisseaux sacrifiés créent aussi un champ de débris.</small>
        <button
          disabled={
            (game.ships.lightFighter || 0) < 2000 ||
            game.moons.some((m) => {
              const p = game.planets.find((x) => x.id === game.activePlanetId);
              return !!p && sameCoords(m, p.galaxy, p.system, p.position);
            })
          }
          onClick={moonShot}
        >
          Sacrifier la flotte
        </button>
      </div>
      <div className="expeditionQuota">
        <span>EXPÉDITIONS SIMULTANÉES</span>
        <b>
          {activeExpeditions} / {expeditionLimit}
        </b>
        <small>⌊√ astrophysique {astro}⌋</small>
        <button
          disabled={
            !selectedExpeditionTotal || activeExpeditions >= expeditionLimit || astro < 1
          }
          onClick={expedition}
        >
          Lancer une expédition
        </button>
      </div>
      <div className="expeditionSelector">
        <div className="missionTools">
          <span>COMPOSITION DE L’EXPÉDITION</span>
          <button
            onClick={() =>
              setExpeditionSelection(
                Object.fromEntries(
                  expeditionShips.map((ship) => [ship.id, game.ships[ship.id] || 0]),
                ),
              )
            }
          >
            Tout sélectionner
          </button>
          <button onClick={() => setExpeditionSelection({})}>Vider</button>
          <strong>{selectedExpeditionTotal} vaisseau(x)</strong>
        </div>
        <div className="missionShips">
          {expeditionShips.map((ship) => (
            <label key={ship.id}>
              <span>
                {ship.name}
                <small>{game.ships[ship.id] || 0} disponible(s)</small>
              </span>
              <span className="shipAmount">
                <input
                  aria-label={`Nombre de ${ship.name}`}
                  type="number"
                  min={0}
                  max={game.ships[ship.id] || 0}
                  value={expeditionSelection[ship.id] || 0}
                  onChange={(event) =>
                    setExpeditionSelection((current) => ({
                      ...current,
                      [ship.id]: Math.min(
                        game.ships[ship.id] || 0,
                        Math.max(0, Math.floor(Number(event.target.value) || 0)),
                      ),
                    }))
                  }
                />
                <button
                  onClick={() =>
                    setExpeditionSelection((current) => ({
                      ...current,
                      [ship.id]: game.ships[ship.id] || 0,
                    }))
                  }
                >
                  MAX
                </button>
              </span>
            </label>
          ))}
        </div>
        {!expeditionShips.length && (
          <small>Construisez au moins un vaisseau mobile pour partir.</small>
        )}
      </div>
      {game.missions.length > 0 && (
        <div className="missionList live">
          <span>MOUVEMENTS DE FLOTTE EN TEMPS RÉEL</span>
          {game.missions.map((m) => (
            <MissionRow key={m.id} mission={m} now={now} />
          ))}
        </div>
      )}
      <div className="fleetBox">
        <span>VAISSEAUX DISPONIBLES</span>
        {SHIPS.map((s) => (
          <div key={s.id}>
            <i>{s.icon}</i>
            <b>{s.name}</b>
            <strong>{game.ships[s.id] || 0}</strong>
          </div>
        ))}
        <small>
          Combustion +10 %/niveau · Impulsion +20 %/niveau · Hyperespace +30
          %/niveau. Les changements de moteur du petit transporteur, bombardier
          et recycleur sont automatiques.
        </small>
      </div>
    </section>
  );
}
function MissionRow({ mission: m, now }: { mission: Mission; now: number }) {
  const start = m.start || Math.max(0, m.end - 60000),
    total = Math.max(1, m.end - start),
    progress = Math.max(0, Math.min(100, ((now - start) / total) * 100)),
    left = Math.max(0, Math.ceil((m.end - now) / 1000));
  return (
    <article>
      <i>
        {m.type === "attack"
          ? "⚔"
          : m.type === "expedition"
            ? "✦"
            : m.type === "recycle"
              ? "↻"
              : "◎"}
      </i>
      <div className="missionRoute">
        <b>
          {m.type === "attack"
            ? "Attaque"
            : m.type === "expedition"
              ? "Expédition"
              : m.type === "recycle"
                ? "Recyclage"
                : "Espionnage"}{" "}
          → {m.targetName}
        </b>
        <small>
          {m.type === "expedition"
            ? "Position 16 · espace profond"
            : `[${m.galaxy}:${m.system}:${m.position}] · ${Object.values(m.ships).reduce((a, b) => a + b, 0)} unité(s)`}
        </small>
        <div>
          <span style={{ width: `${progress}%` }}></span>
          <em style={{ left: `${progress}%` }}>◆</em>
        </div>
      </div>
      <time>{duration(left)}</time>
    </article>
  );
}
function Galaxy({
  game,
  colonize,
  launchMission,
  launchRecycle,
}: {
  game: Save;
  colonize: (g: number, s: number, p: number) => void;
  launchMission: (t: "espionage" | "attack", a: AiEmpire, s: Levels) => boolean;
  launchRecycle: (g: number, s: number, p: number, n: number) => boolean;
}) {
  const [galaxy, setGalaxy] = useState(1),
    [system, setSystem] = useState(42),
    [target, setTarget] = useState<AiEmpire | null>(null);
  const [selection, setSelection] = useState<Levels>({});
  const maxPlanets = maxPlanetsForAstrophysics(game.research.astrophysics || 0),
    canColonize =
      (game.ships.colonyShip || 0) > 0 && game.planets.length < maxPlanets;
  const combat = SHIPS.filter(
      (ship) =>
        !["solarSatellite", "crawler"].includes(ship.id) &&
        (game.ships[ship.id] || 0) > 0,
    ),
    selectedTotal = Object.values(selection).reduce((sum, n) => sum + n, 0);
  function sendAttack() {
    if (target && launchMission("attack", target, selection)) {
      setTarget(null);
      setSelection({});
    }
  }
  return (
    <section>
      <Title
        pre="CARTOGRAPHIE"
        title={`Galaxie ${galaxy} · Système ${system}`}
        sub="Espionnez les empires, attaquez leurs mondes et recyclez les champs de débris spatiaux."
      />
      <div className="galaxyControls">
        <label>
          Galaxie{" "}
          <button onClick={() => setGalaxy(Math.max(1, galaxy - 1))}>−</button>
          <b>{galaxy}</b>
          <button onClick={() => setGalaxy(Math.min(9, galaxy + 1))}>+</button>
        </label>
        <label>
          Système{" "}
          <button onClick={() => setSystem(system === 1 ? 499 : system - 1)}>
            ‹
          </button>
          <input
            value={system}
            onChange={(e) =>
              setSystem(Math.max(1, Math.min(499, Number(e.target.value) || 1)))
            }
          />
          <button onClick={() => setSystem(system === 499 ? 1 : system + 1)}>
            ›
          </button>
        </label>
        <div className="colonizeState">
          Flottes : {game.missions.length}/{1 + (game.research.computer || 0)}
        </div>
      </div>
      <div className="galaxy galaxyRich missionGalaxy">
        {Array.from({ length: 15 }, (_, i) => {
          const pos = i + 1,
            player = game.planets.find(
              (p) =>
                p.galaxy === galaxy &&
                p.system === system &&
                p.position === pos,
            ),
            ai = game.aiEmpires.find(
              (a) =>
                a.galaxy === galaxy &&
                a.system === system &&
                a.position === pos,
            ),
            field = (game.debrisFields || []).find((f) =>
              sameCoords(f, galaxy, system, pos),
            ),
            moon = (game.moons || []).find((m) =>
              sameCoords(m, galaxy, system, pos),
            );
          return (
            <div key={pos} className={player ? "home" : ai ? ai.status : ""}>
              <span>{pos}</span>
              <i>{player ? "●" : ai ? "◉" : "·"}</i>
              <b>
                {player ? player.name : ai ? ai.name : "Position libre"}
                {moon && " ☾"}
              </b>
              <small>
                {player ? (
                  "Votre planète"
                ) : ai ? (
                  <>
                    <em>
                      {ai.status === "inactive" ? "(i) Inactif" : "Actif"}
                    </em>{" "}
                    · {fmt(ai.score)} pts · {ai.fleet} vaisseaux
                  </>
                ) : (
                  "Monde colonisable"
                )}
              </small>
              {moon && (
                <small>
                  ☾ {moon.name} · {fmt(moon.diameter)} km · {moon.fields} case
                </small>
              )}
              {field && (
                <small>
                  ↻ Débris : {fmt(field.metal)} M · {fmt(field.crystal)} C
                </small>
              )}
              {ai ? (
                <div className="rowActions">
                  <button
                    disabled={
                      (game.ships.probe || 0) < 1 ||
                      game.missions.length >= 1 + (game.research.computer || 0)
                    }
                    onClick={() => launchMission("espionage", ai, { probe: 1 })}
                  >
                    Espionner
                  </button>
                  <button
                    disabled={
                      game.missions.length >=
                        1 + (game.research.computer || 0) || combat.length === 0
                    }
                    onClick={() => {
                      setSelection({});
                      setTarget(ai);
                    }}
                  >
                    Attaquer
                  </button>
                  {field && (
                    <button
                      disabled={
                        (game.ships.recycler || 0) < 1 ||
                        game.missions.length >=
                          1 + (game.research.computer || 0)
                      }
                      onClick={() =>
                        launchRecycle(
                          galaxy,
                          system,
                          pos,
                          Math.min(
                            game.ships.recycler || 0,
                            Math.ceil(
                              (field.metal + field.crystal) /
                                shipCargo("recycler", game.research),
                            ),
                          ),
                        )
                      }
                    >
                      Recycler
                    </button>
                  )}
                </div>
              ) : (
                !player && (
                  <button
                    disabled={!canColonize}
                    onClick={() => colonize(galaxy, system, pos)}
                  >
                    Coloniser
                  </button>
                )
              )}
            </div>
          );
        })}
      </div>
      {target && (
        <div className="missionComposer">
          <div className="missionHead">
            <span>
              ATTAQUE SUR [{target.galaxy}:{target.system}:{target.position}]
            </span>
            <button onClick={() => setTarget(null)}>×</button>
          </div>
          <h3>{target.name}</h3>
          <p>
            Sélectionnez les vaisseaux. Les transporteurs augmentent la capacité
            de pillage.
          </p>
          <div className="missionTools">
            <button
              onClick={() =>
                setSelection(
                  Object.fromEntries(
                    combat.map((ship) => [ship.id, game.ships[ship.id] || 0]),
                  ),
                )
              }
            >
              Tout sélectionner
            </button>
            <button onClick={() => setSelection({})}>Vider</button>
            <strong>{selectedTotal} vaisseau(x)</strong>
          </div>
          <div className="missionShips">
            {combat.map((s) => (
              <label key={s.id}>
                <span>
                  {s.name}
                  <small>{game.ships[s.id] || 0} disponible(s)</small>
                </span>
                <span className="shipAmount">
                  <input
                    type="number"
                    min="0"
                    max={game.ships[s.id] || 0}
                    step="1"
                    value={selection[s.id] || 0}
                    onChange={(e) =>
                      setSelection((v) => ({
                        ...v,
                        [s.id]: Math.max(
                          0,
                          Math.min(
                            game.ships[s.id] || 0,
                            Math.floor(Number(e.target.value) || 0),
                          ),
                        ),
                      }))
                    }
                  />
                  <button
                    onClick={() =>
                      setSelection((value) => ({
                        ...value,
                        [s.id]: game.ships[s.id] || 0,
                      }))
                    }
                  >
                    max
                  </button>
                </span>
              </label>
            ))}
          </div>
          <button
            className="launchAttack"
            disabled={!Object.values(selection).some((n) => n > 0)}
            onClick={sendAttack}
          >
            Lancer l'attaque
          </button>
        </div>
      )}{" "}
      {!canColonize && (
        <Hint>
          {(game.ships.colonyShip || 0) < 1
            ? "Construisez un vaisseau de colonisation pour fonder un nouveau monde."
            : `Développez l'astrophysique pour dépasser ${maxPlanets} planète(s).`}
        </Hint>
      )}
      <div className="aiPanel">
        <span>ACTIVITÉ DES EMPIRES IA</span>
        {game.aiEmpires.map((ai) => (
          <article key={ai.id} className={ai.status}>
            <i>{ai.status === "active" ? "●" : "○"}</i>
            <div>
              <b>{ai.name}</b>
              <small>
                [{ai.galaxy}:{ai.system}:{ai.position}] · {ai.lastAction}
              </small>
            </div>
            <strong>{fmt(ai.score)} pts</strong>
          </article>
        ))}
      </div>
    </section>
  );
}
function Ranking({ game }: { game: Save }) {
  const [category, setCategory] = useState<
      "global" | "economy" | "research" | "military"
    >("global"),
    playerEconomy = game.playerScores?.economy || 0,
    playerResearch = game.playerScores?.research || 0,
    playerMilitary = game.playerScores?.military || 0,
    rows = [
      {
        id: "player",
        name: game.commanderName,
        status: "active",
        personality: "Joueur",
        economy: playerEconomy,
        research: playerResearch,
        military: playerMilitary,
        global: playerEconomy + playerResearch + playerMilitary,
      },
      ...game.aiEmpires.map((ai) => ({
        id: ai.id,
        name: ai.name,
        status: ai.status,
        personality: ai.personality || "balanced",
        economy: ai.economyScore || Math.floor(ai.score * 0.4),
        research: ai.researchScore || Math.floor(ai.score * 0.2),
        military: ai.militaryScore || Math.floor(ai.score * 0.3),
        global: ai.score,
      })),
    ].sort((a, b) => b[category] - a[category]);
  return (
    <section>
      <Title
        pre="STATISTIQUES DE L'UNIVERS"
        title="Classement des empires"
        sub={`${rows.length} joueurs simulés · économie ×5 · recherche ×5 · flottes ×2`}
      />
      <div className="rankingTabs">
        {(["global", "economy", "research", "military"] as const).map((c) => (
          <button
            className={category === c ? "active" : ""}
            onClick={() => setCategory(c)}
            key={c}
          >
            {c === "global"
              ? "Global"
              : c === "economy"
                ? "Économie"
                : c === "research"
                  ? "Recherche"
                  : "Militaire"}
          </button>
        ))}
      </div>
      <div className="rankingTable">
        <div>
          <b>#</b>
          <b>Empire</b>
          <b>Profil / statut</b>
          <b>Points</b>
        </div>
        {rows.map((row, index) => (
          <div className={row.id === "player" ? "playerRank" : ""} key={row.id}>
            <strong>{index + 1}</strong>
            <span>{row.name}</span>
            <small>
              {row.personality} ·{" "}
              {row.status === "active" ? "en ligne" : "hors ligne / inactif"}
            </small>
            <b>{fmt(row[category])}</b>
          </div>
        ))}
      </div>
    </section>
  );
}

function Settings({
  game,
  setGame,
}: {
  game: Save;
  setGame: React.Dispatch<React.SetStateAction<Save>>;
}) {
  const [commander, setCommander] = useState(game.commanderName),
    [planet, setPlanet] = useState(game.planetName),
    [saved, setSaved] = useState(false);
  useEffect(
    () => setPlanet(game.planetName),
    [game.activePlanetId, game.planetName],
  );
  function save(e: React.FormEvent) {
    e.preventDefault();
    const c = commander.trim().slice(0, 24),
      p = planet.trim().slice(0, 24);
    if (!c || !p) return;
    setGame((g) => ({
      ...g,
      commanderName: c,
      planetName: p,
      planets: g.planets.map((world) =>
        world.id === g.activePlanetId ? { ...world, name: p } : world,
      ),
      messages: [
        `Identité mise à jour : Commandant ${c}, planète ${p}.`,
        ...g.messages,
      ],
    }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }
  function abandonPlanet() {
    if (game.planets.length <= 1) return;
    const abandoned =
      game.planets.find((world) => world.id === game.activePlanetId) ||
      game.planets[0];
    if (
      !confirm(
        `Abandonner définitivement ${game.planetName} [${abandoned.galaxy}:${abandoned.system}:${abandoned.position}] ? Toutes ses ressources, constructions, flottes et défenses seront perdues.`,
      )
    )
      return;
    setGame((g) => {
      const remaining = g.planets.filter((world) => world.id !== g.activePlanetId),
        target = remaining[0],
        economyLost = buildingResourceValue(g.levels),
        militaryLost = militaryResourceValue(g.ships) + militaryResourceValue(g.defenses),
        economyInvested = Math.max(
          0,
          g.playerScores.economy * 1000 + g.scoreRemainders.economy - economyLost,
        ),
        militaryInvested = Math.max(
          0,
          g.playerScores.military * 1000 +
            g.scoreRemainders.military -
            militaryLost,
        );
      return {
        ...g,
        planets: remaining,
        activePlanetId: target.id,
        planetName: target.name,
        resources: { ...target.resources },
        levels: { ...target.levels },
        ships: { ...target.ships },
        defenses: { ...target.defenses },
        productionSettings: {
          ...DEFAULT_PRODUCTION,
          ...target.productionSettings,
        },
        buildingQueue: target.buildingQueue || null,
        shipyardQueue: target.shipyardQueue || null,
        playerScores: {
          ...g.playerScores,
          economy: Math.floor(economyInvested / 1000),
          military: Math.floor(militaryInvested / 1000),
        },
        scoreRemainders: {
          ...g.scoreRemainders,
          economy: economyInvested % 1000,
          military: militaryInvested % 1000,
        },
        moons: g.moons.filter(
          (moon) =>
            !sameCoords(
              moon,
              abandoned.galaxy,
              abandoned.system,
              abandoned.position,
            ),
        ),
        messages: [
          `Planète abandonnée : ${abandoned.name} [${abandoned.galaxy}:${abandoned.system}:${abandoned.position}]. Le commandement a été transféré vers ${target.name}.`,
          ...g.messages,
        ],
      };
    });
  }
  return (
    <section>
      <Title
        pre="PERSONNALISATION"
        title="Réglages du commandement"
        sub="Personnalisez l'identité de votre empire solo."
      />
      <form className="settingsBox" onSubmit={save}>
        <label>
          <span>Nom du commandant</span>
          <small>Visible dans le panneau de commandement.</small>
          <input
            maxLength={24}
            value={commander}
            onChange={(e) => setCommander(e.target.value)}
            placeholder="Nom du commandant"
          />
        </label>
        <label>
          <span>Nom de la planète active</span>
          <small>Renomme uniquement le monde actuellement sélectionné.</small>
          <input
            maxLength={24}
            value={planet}
            onChange={(e) => setPlanet(e.target.value)}
            placeholder="Nom de la planète"
          />
        </label>
        <button type="submit">Enregistrer les modifications</button>
        {saved && <em>✓ Modifications enregistrées</em>}
      </form>
      <div className="dangerZone">
        <span>ZONE DANGEREUSE</span>
        <b>Abandonner {game.planetName}</b>
        <small>
          Cette action détruit définitivement toutes les possessions locales. La
          recherche commune à l’empire est conservée.
        </small>
        <button disabled={game.planets.length <= 1} onClick={abandonPlanet}>
          {game.planets.length <= 1
            ? "Impossible d’abandonner le dernier monde"
            : "Abandonner cette planète"}
        </button>
      </div>
    </section>
  );
}
function Messages({
  messages,
  clear,
}: {
  messages: string[];
  clear: () => void;
}) {
  return (
    <section>
      <Title
        pre="TRANSMISSIONS"
        title="Messages"
        sub="Rapports automatiques de votre empire."
      />
      <div className="messages">
        <button onClick={clear}>Tout archiver</button>
        {messages.length ? (
          messages.map((m, i) => (
            <article key={i}>
              <i>◈</i>
              <div>
                <b>Commandement central</b>
                <p>{m}</p>
                <small>Transmission sécurisée</small>
              </div>
            </article>
          ))
        ) : (
          <div className="empty">Aucune transmission.</div>
        )}
      </div>
    </section>
  );
}
