export const TEMPLATES = [
  {
    id: "dalle",
    label: "Dalle béton",
    icon: "🟫",
    inputs: [
      { key: "longueur", label: "Longueur (m)" },
      { key: "largeur", label: "Largeur (m)" },
      { key: "epaisseur", label: "Épaisseur (cm)" },
    ],
    compute: (i) => {
      const surface = (i.longueur || 0) * (i.largeur || 0);
      const volume = surface * ((i.epaisseur || 0) / 100);
      return { surface, volume };
    },
    lots: [
      {
        type: "Terrassement",
        description: "Décaissement + fond de forme",
        materials: [
          {
            designation: "GNT grave non traitée",
            unit: "m3",
            factor: (c) => c.surface * 0.1,
          },
        ],
      },
      {
        type: "Béton",
        description: "Dalle armée",
        materials: [
          { designation: "Béton C25/30", unit: "m3", factor: (c) => c.volume },
          {
            designation: "Treillis soudé ST25",
            unit: "m2",
            factor: (c) => c.surface * 1.1,
          },
          {
            designation: "Film polyane",
            unit: "m2",
            factor: (c) => c.surface * 1.2,
          },
        ],
      },
    ],
    checklist: [
      "Accès toupie vérifié ? (sinon prévoir pompe à béton)",
      "Pente / évacuation eaux validée",
      "Joints de dilatation si surface > 25 m²",
      "Acompte et conditions de règlement définis",
    ],
  },
  {
    id: "muret",
    label: "Muret",
    icon: "🧱",
    inputs: [
      { key: "longueur", label: "Longueur (m)" },
      { key: "hauteur", label: "Hauteur (m)" },
      { key: "epaisseur", label: "Épaisseur (cm)" },
    ],
    compute: (i) => {
      const surface = (i.longueur || 0) * (i.hauteur || 0);
      const volume = surface * ((i.epaisseur || 0) / 100);
      return { surface, volume, longueur: i.longueur || 0 };
    },
    lots: [
      {
        type: "Fondation",
        description: "Semelle filante",
        materials: [
          {
            designation: "Béton de propreté",
            unit: "m3",
            factor: (c) => c.longueur * 0.1,
          },
          {
            designation: "Béton semelle",
            unit: "m3",
            factor: (c) => c.longueur * 0.25,
          },
        ],
      },
      {
        type: "Élévation",
        description: "Agglos + chaînage",
        materials: [
          {
            designation: "Parpaing 20",
            unit: "u",
            factor: (c) => Math.round(c.surface * 12.5),
          },
          {
            designation: "Mortier bâtard",
            unit: "m3",
            factor: (c) => c.volume * 0.2,
          },
          {
            designation: "Ferraillage chaînage",
            unit: "ml",
            factor: (c) => c.longueur * 2,
          },
        ],
      },
    ],
    checklist: [
      "Fondations adaptées à la nature du sol ?",
      "Chaînage haut + raidisseurs prévus ?",
      "Déclaration préalable si > 2 m de haut ?",
    ],
  },
];
