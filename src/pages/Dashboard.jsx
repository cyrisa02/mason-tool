import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { computeStatus, statusColor } from "../lib/status";

const today = () => new Date().toISOString().slice(0, 10);

export default function Dashboard() {
  const nav = useNavigate();
  const [user, setUser] = useState(null);
  const [chantiers, setChantiers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Session au montage
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) loadChantiers();
      else setLoading(false);
    });

    // 2. Écoute des changements (login/logout) → l'UI se met à jour en direct
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadChantiers();
      else {
        setChantiers([]);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  function loadChantiers() {
    supabase
      .from("chantiers")
      .select("*, lots(*, materiaux(*))")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!error) setChantiers(data || []);
        setLoading(false);
      });
  }

  if (loading) return <p className="p-6 text-gray-500">Chargement…</p>;

  // ── ÉCRAN NON CONNECTÉ : CTA plein écran ──
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center space-y-6">
        <div className="text-6xl">🏗️</div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">MasonTool</h1>
          <p className="text-gray-500 mt-2">
            Chiffrage express et suivi matériaux,
            <br />
            même hors réseau sur le chantier.
          </p>
        </div>
        <button
          onClick={() => nav("/login")}
          className="w-full max-w-xs bg-chantier-accent text-white font-bold py-4 rounded-xl shadow-lg active:scale-95 transition"
        >
          Se connecter / Créer un compte
        </button>
        <p className="text-xs text-gray-400">
          Tes données restent les tiennes, sécurisées par utilisateur.
        </p>
      </div>
    );
  }

  // ── ÉCRAN CONNECTÉ : stats + liste ──
  const stats = {
    bloques: 0,
    derives: 0,
    aPreparer: 0,
    enCours: 0,
    termines: 0,
  };
  const tries = chantiers.map((c) => {
    const st = computeStatus(c);
    if (st.level === "danger") stats.bloques++;
    else if (st.label === "À surveiller") stats.derives++;
    else if (st.label === "À préparer") stats.aPreparer++;
    else if (st.label === "Terminé") stats.termines++;
    else stats.enCours++;
    return { ...c, _status: st };
  });

  const ordre = { danger: 0, warn: 1, ok: 2 };
  tries.sort((a, b) =>
    ordre[a._status.level] !== ordre[b._status.level]
      ? ordre[a._status.level] - ordre[b._status.level]
      : new Date(b.created_at) - new Date(a.created_at),
  );

  const retardsGlobaux = chantiers
    .flatMap((c) =>
      (c.lots || [])
        .flatMap((l) => l.materiaux || [])
        .map((m) => ({ chantier: c, mat: m })),
    )
    .filter(
      ({ mat }) =>
        mat.date_prevue &&
        mat.date_prevue < today() &&
        mat.statut_livraison !== "recu",
    );

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">🏠 Dashboard</h1>
        <button
          onClick={() => supabase.auth.signOut()}
          className="text-sm text-gray-500 underline"
        >
          {user.email}
        </button>
      </div>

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

      {tries.length === 0 && (
        <p className="text-gray-500">
          Aucun chantier. Appuie sur ➕ pour en créer un.
        </p>
      )}

      {tries.map((c) => (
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
