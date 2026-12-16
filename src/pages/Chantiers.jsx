import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { computeStatus, statusColor } from "../lib/status";

export default function Chantiers() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // La RLS filtre déjà sur auth.uid() → pas besoin de .eq('user_id', ...)
    supabase
      .from("chantiers")
      .select("*, lots(*, materiaux(*))")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!error) setItems(data || []);
        setLoading(false);
      });
  }, []);

  if (loading) return <p className="p-6 text-gray-500">Chargement…</p>;

  return (
    <div className="p-4 space-y-3">
      <h1 className="text-xl font-bold">📋 Chantiers</h1>

      {items.length === 0 && (
        <p className="text-gray-500">
          Aucun chantier. Appuie sur ➕ pour en créer un.
        </p>
      )}

      {items.map((c) => {
        const st = computeStatus(c);
        return (
          <Link
            key={c.id}
            to={`/chantiers/${c.id}`}
            className={`block border rounded-xl p-4 ${statusColor(st.level)}`}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-lg">{c.nom_projet}</p>
                <p className="text-sm opacity-70">{c.client_nom}</p>
              </div>
              <span className="text-xs font-bold uppercase px-2 py-1 rounded-full bg-white/60">
                {st.label}
              </span>
            </div>
            {st.reason && (
              <p className="text-sm mt-2 font-semibold">⚠️ {st.reason}</p>
            )}
            {c.date_cible && (
              <p className="text-xs mt-1 opacity-70">Cible : {c.date_cible}</p>
            )}
          </Link>
        );
      })}
    </div>
  );
}
