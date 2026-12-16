export function computeStatus(chantier) {
  if (chantier.statut === "termine")
    return { level: "ok", label: "Terminé", reason: "" };

  const today = new Date().toISOString().slice(0, 10);
  const allMats = (chantier.lots || []).flatMap((l) => l.materiaux || []);

  const manquant = allMats.filter((m) => m.statut_livraison === "manquant");
  const retardEnCours = allMats.filter(
    (m) =>
      m.date_prevue && m.date_prevue < today && m.statut_livraison !== "recu",
  );
  const retardConsume = allMats.filter(
    (m) => m.date_reelle && m.date_prevue && m.date_reelle > m.date_prevue,
  );
  const aCommander = allMats.filter(
    (m) => m.statut_livraison === "a_commander",
  );

  if (manquant.length || retardEnCours.length)
    return {
      level: "danger",
      label: "Bloqué",
      reason: retardEnCours.length
        ? `${retardEnCours.length} matériau(x) en retard de livraison`
        : `${manquant.length} matériau(x) manquant(s)`,
    };

  if (retardConsume.length)
    return {
      level: "warn",
      label: "À surveiller",
      reason: `${retardConsume.length} livraison(s) en retard`,
    };

  if (aCommander.length)
    return {
      level: "warn",
      label: "À préparer",
      reason: `${aCommander.length} à commander`,
    };

  return { level: "ok", label: "En cours", reason: "" };
}

const COLORS = {
  ok: "bg-chantier-ok/10 text-green-700 border-green-300",
  warn: "bg-yellow-50 text-yellow-700 border-yellow-300",
  danger: "bg-red-50 text-red-700 border-red-300",
};
export const statusColor = (level) => COLORS[level] || COLORS.ok;
