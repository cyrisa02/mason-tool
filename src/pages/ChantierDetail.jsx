import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { computeStatus, statusColor } from "../lib/status";

const STATUTS = [
  "a_commander",
  "commande",
  "livre_partiel",
  "recu",
  "manquant",
];
const LABELS = {
  a_commander: "À commander",
  commande: "Commandé",
  livre_partiel: "Livré partiel",
  recu: "Reçu",
  manquant: "Manquant",
};
const today = () => new Date().toISOString().slice(0, 10);
const diffJours = (a, b) => Math.round((new Date(a) - new Date(b)) / 86400000);

export default function ChantierDetail() {
  const { id } = useParams();
  const [chantier, setChantier] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("chantiers")
      .select("*, lots(*, materiaux(*))")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (!error) setChantier(data);
        setLoading(false);
      });
  }, [id]);

  // Sauvegarde générique d'un champ matériau + sync local
  async function patchMat(matId, patch, lotId) {
    const { error } = await supabase
      .from("materiaux")
      .update(patch)
      .eq("id", matId);
    if (error) return alert(error.message);
    setChantier((c) => ({
      ...c,
      lots: c.lots.map((l) =>
        l.id === lotId
          ? {
              ...l,
              materiaux: l.materiaux.map((m) =>
                m.id === matId ? { ...m, ...patch } : m,
              ),
            }
          : l,
      ),
    }));
  }

  // Sauvegarde date cible chantier
  async function patchChantier(patch) {
    const { error } = await supabase
      .from("chantiers")
      .update(patch)
      .eq("id", id);
    if (error) return alert(error.message);
    setChantier((c) => ({ ...c, ...patch }));
  }

  if (loading) return <p className="p-6 text-gray-500">Chargement…</p>;
  if (!chantier)
    return <p className="p-6 text-red-600">Chantier introuvable</p>;

  const st = computeStatus(chantier);
  const allMats = (chantier.lots || []).flatMap((l) => l.materiaux || []);
  const retardEnCours = allMats.filter(
    (m) =>
      m.date_prevue && m.date_prevue < today() && m.statut_livraison !== "recu",
  );

  // Risque de dérive : une livraison prévue APRÈS la date cible
  const derive = chantier.date_cible
    ? allMats.filter(
        (m) =>
          m.date_prevue &&
          m.date_prevue > chantier.date_cible &&
          m.statut_livraison !== "recu",
      )
    : [];

  return (
    <div className="p-4 space-y-4">
      {/* En-tête = feu tricolore + date cible éditable */}
      <div className={`border rounded-xl p-4 ${statusColor(st.level)}`}>
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold">{chantier.nom_projet}</h1>
          <span className="text-xs font-bold uppercase px-2 py-1 rounded-full bg-white/60">
            {st.label}
          </span>
        </div>
        <p className="text-sm opacity-70">{chantier.client_nom}</p>
        {st.reason && (
          <p className="text-sm mt-1 font-semibold">⚠️ {st.reason}</p>
        )}

        <label className="flex items-center gap-2 mt-3 text-sm">
          <span className="w-28">Date cible chantier</span>
          <input
            type="date"
            value={chantier.date_cible || ""}
            onChange={(e) => patchChantier({ date_cible: e.target.value })}
            className="border rounded-lg p-1 bg-white text-gray-800"
          />
        </label>
      </div>

      {/* Bloc alerte retard (impact délai) */}
      {retardEnCours.length > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-3 space-y-2">
          <p className="font-bold text-red-700">
            🔴 Livraison en retard — relancer
          </p>
          {retardEnCours.map((m) => (
            <div
              key={m.id}
              className="flex justify-between items-center text-sm"
            >
              <span>
                {m.designation} — prévu {m.date_prevue}
                {m.fournisseur ? ` (${m.fournisseur})` : ""}
              </span>
              <a
                href={`mailto:?subject=Relance%20${encodeURIComponent(m.designation)}&body=Bonjour%20${encodeURIComponent(m.fournisseur || "")},%20la%20livraison%20du%20${m.date_prevue}%20est%20en%20retard.`}
                className="text-chantier-accent font-semibold underline"
              >
                Relancer
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Bloc risque de dérive planning */}
      {derive.length > 0 && (
        <div className="bg-orange-50 border border-orange-300 rounded-xl p-3">
          <p className="font-bold text-orange-700">
            🟠 Risque de dérive planning
          </p>
          <p className="text-sm">
            {derive.length} livraison(s) prévue(s) après la date cible (
            {chantier.date_cible}). Décaler la date cible ou prévenir le client.
          </p>
        </div>
      )}

      {/* Lots + matériaux éditables */}
      {(chantier.lots || []).map((lot) => (
        <div key={lot.id} className="border rounded-xl p-4 space-y-3">
          <div>
            <p className="font-bold">{lot.type_ouvrage}</p>
            <p className="text-xs text-gray-500">{lot.description}</p>
          </div>

          {(lot.materiaux || []).map((m) => {
            const retard =
              m.date_reelle && m.date_prevue && m.date_reelle > m.date_prevue;
            return (
              <div key={m.id} className="border-t pt-2 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium">{m.designation}</span>
                  <span className="text-gray-500">
                    {m.quantite_besoin} {m.unite}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Fournisseur"
                    defaultValue={m.fournisseur || ""}
                    onBlur={(e) =>
                      e.target.value !== (m.fournisseur || "") &&
                      patchMat(m.id, { fournisseur: e.target.value }, lot.id)
                    }
                    className="border rounded-lg p-2"
                  />
                  <select
                    value={m.statut_livraison}
                    onChange={(e) =>
                      patchMat(
                        m.id,
                        { statut_livraison: e.target.value },
                        lot.id,
                      )
                    }
                    className="border rounded-lg p-2"
                  >
                    {STATUTS.map((s) => (
                      <option key={s} value={s}>
                        {LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-gray-500">
                    Prévue
                    <input
                      type="date"
                      value={m.date_prevue || ""}
                      onChange={(e) => {
                        const patch = { date_prevue: e.target.value };
                        if (m.statut_livraison === "a_commander")
                          patch.statut_livraison = "commande";
                        patchMat(m.id, patch, lot.id);
                      }}
                      className="w-full border rounded-lg p-1 mt-0.5"
                    />
                  </label>
                  <label className="text-xs text-gray-500">
                    Reçue{" "}
                    {retard && (
                      <span className="text-red-600 font-bold">(retard)</span>
                    )}
                    <input
                      type="date"
                      value={m.date_reelle || ""}
                      onChange={(e) => {
                        const patch = { date_reelle: e.target.value };
                        if (e.target.value && m.statut_livraison !== "recu")
                          patch.statut_livraison = "recu";
                        patchMat(m.id, patch, lot.id);
                      }}
                      className="w-full border rounded-lg p-1 mt-0.5"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
