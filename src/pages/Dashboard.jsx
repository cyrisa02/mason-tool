import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { computeStatus, statusColor } from "../lib/status";

const today = () => new Date().toISOString().slice(0, 10);

export default function Dashboard() {
  const [chantiers, setChantiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setEmail(session?.user?.email);
    });

    supabase
      .from("chantiers")
      .select("*, lots(*, materiaux(*))")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!error) setChantiers(data || []);
        setLoading(false);
      });
  }, []);

  // Agrégation des statuts
  const stats = {
    bloques: 0,
    derives: 0,
    aPreparer: 0,
    enCours: 0,
    termines: 0,
  };

  const chantiersTries = (chantiers || []).map((c) => {
    const st = computeStatus(c);
    if (st.level === "danger") stats.bloques++;
    else if (st.label === "À surveiller") stats.derives++;
    else if (st.label === "À préparer") stats.aPreparer++;
    else if (st.label === "En cours") stats.enCours++;
    else if (st.label === "Terminé") stats.termines++;
    return { ...c, _status: st };
  });

  // Tri : bloqués d'abord, puis dérivés, puis à préparer, puis en cours, puis terminés
  const ordre = { danger: 0, warn: 1, ok: 2 };
  chantiersTries.sort((a, b) => {
    if (ordre[a._status.level] !== ordre[b._status.level])
      return ordre[a._status.level] - ordre[b._status.level];
    return new Date(b.created_at) - new Date(a.created_at);
  });

  // Alertes globales : matériaux en retard (tous chantiers confondus)
  const retardsGlobaux = (chantiers || [])
    .flatMap((c) => ({
      chantier: c,
      mats: (c.lots || []).flatMap((l) => l.materiaux || []),
    }))
    .flatMap(({ chantier, mats }) =>
      mats
        .filter(
          (m) =>
            m.date_prevue &&
            m.date_prevue < today() &&
            m.statut_livraison !== "recu",
        )
        .map((m) => ({ chantier, mat: m })),
    );

  if (loading) return <p className="p-6 text-gray-500">Chargement…</p>;

  return (
    <div className="p-4 space-y-4">
      {/* En-tête : session */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">🏠 Dashboard</h1>
        {email && (
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-sm text-gray-500 underline"
          >
            {email}
          </button>
        )}
      </div>

      {/* Cartes agrégées : vue d'ensemble en 4 chiffres */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-red-50 border border-red-300 rounded-xl p-4">
          <p className="text-3xl font-bold text-red-700">{stats.bloques}</p>
          <p className="text-sm text-red-600">Bloqués</p>
        </div>
        <div className="bg-orange-50 border border-orange-300 rounded-xl p-4">
          <p className="text-3xl font-bold text-orange-700">{stats.derives}</p>
          <p className="text-sm text-orange-600">À surveiller</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-300 rounded-xl p-4">
          <p className="text-3xl font-bold text-yellow-700">
            {stats.aPreparer}
          </p>
          <p className="text-sm text-yellow-600">À préparer</p>
        </div>
        <div className="bg-green-50 border border-green-300 rounded-xl p-4">
          <p className="text-3xl font-bold text-green-700">
            {stats.enCours + stats.termines}
          </p>
          <p className="text-sm text-green-600">En cours / Terminés</p>
        </div>
      </div>

      {/* Bloc alertes retard globales */}
      {retardsGlobaux.length > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-3 space-y-2">
          <p className="font-bold text-red-700">
            🔴 {retardsGlobaux.length} livraison(s) en retard — action requise
          </p>
          {retardsGlobaux.map(({ chantier, mat }, idx) => (
            <div
              key={idx}
              className="flex justify-between items-center text-sm"
            >
              <span>
                <Link
                  to={`/chantiers/${chantier.id}`}
                  className="font-semibold underline"
                >
                  {chantier.nom_projet}
                </Link>
                {" — "}
                {mat.designation} (prévu {mat.date_prevue})
              </span>
              <a
                href={`mailto:?subject=Relance%20${encodeURIComponent(mat.designation)}&body=Bonjour%20${encodeURIComponent(mat.fournisseur || "")},%20la%20livraison%20du%20${mat.date_prevue}%20est%20en%20retard.`}
                className="text-chantier-accent font-semibold underline"
              >
                Relancer
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Liste des chantiers triée par urgence */}
      {chantiersTries.length === 0 && (
        <p className="text-gray-500">
          Aucun chantier. Appuie sur ➕ pour en créer un.
        </p>
      )}

      {chantiersTries.map((c) => (
        <Link
          key={c.id}
          to={`/chantiers/${c.id}`}
          className={`block border rounded-xl p-4 ${statusColor(c._status.level)}`}
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="font-bold text-lg">{c.nom_projet}</p>
              <p className="text-sm opacity-70">{c.client_nom}</p>
            </div>
            <span className="text-xs font-bold uppercase px-2 py-1 rounded-full bg-white/60">
              {c._status.label}
            </span>
          </div>
          {c._status.reason && (
            <p className="text-sm mt-2 font-semibold">⚠️ {c._status.reason}</p>
          )}
          {c.date_cible && (
            <p className="text-xs mt-1 opacity-70">Cible : {c.date_cible}</p>
          )}
        </Link>
      ))}
    </div>
  );
}
