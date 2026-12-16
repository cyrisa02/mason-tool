import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { TEMPLATES } from "../data/templates";
import { createChantier } from "../lib/createChantier";

export default function NouveauChantier() {
  const nav = useNavigate();
  const [nom, setNom] = useState("");
  const [client, setClient] = useState("");
  const [tpl, setTpl] = useState(null);
  const [vals, setVals] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const preview = useMemo(() => {
    if (!tpl) return null;
    const c = tpl.compute(vals);
    return tpl.lots.map((lot) => ({
      ...lot,
      materials: lot.materials.map((m) => ({
        ...m,
        qty: Math.round(m.factor(c) * 100) / 100,
      })),
    }));
  }, [tpl, vals]);

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      await createChantier({
        nom_projet: nom,
        client_nom: client,
        template: tpl,
        values: vals,
      });
      nav("/chantiers");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-bold">➕ Nouveau chantier</h1>
      <input
        placeholder="Nom du projet"
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        className="w-full border rounded-lg p-3"
      />
      <input
        placeholder="Client"
        value={client}
        onChange={(e) => setClient(e.target.value)}
        className="w-full border rounded-lg p-3"
      />

      <div>
        <p className="text-sm text-gray-500 mb-2">Type d'ouvrage</p>
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTpl(t);
                setVals({});
              }}
              className={`p-4 rounded-xl border-2 text-left ${tpl?.id === t.id ? "border-chantier-accent bg-orange-50" : "border-gray-200"}`}
            >
              <span className="text-2xl">{t.icon}</span>
              <p className="font-semibold">{t.label}</p>
            </button>
          ))}
        </div>
      </div>

      {tpl && (
        <div className="space-y-2">
          {tpl.inputs.map((inp) => (
            <label key={inp.key} className="flex items-center gap-2">
              <span className="w-32 text-sm">{inp.label}</span>
              <input
                type="number"
                value={vals[inp.key] || ""}
                onChange={(e) =>
                  setVals({ ...vals, [inp.key]: +e.target.value })
                }
                className="flex-1 border rounded-lg p-2"
              />
            </label>
          ))}

          {preview && (
            <div className="mt-4 space-y-3">
              {preview.map((lot) => (
                <div
                  key={lot.type}
                  className="border rounded-lg p-3 bg-gray-50"
                >
                  <p className="font-semibold">{lot.type}</p>
                  <ul className="text-sm text-gray-600">
                    {lot.materials.map((m) => (
                      <li key={m.designation}>
                        {m.designation} —{" "}
                        <b>
                          {m.qty} {m.unit}
                        </b>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="text-sm bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="font-semibold mb-1">⚠️ À vérifier avant envoi</p>
                {tpl.checklist.map((c) => (
                  <p key={c}>• {c}</p>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={submit}
            disabled={busy || !nom}
            className="w-full bg-chantier-accent text-white font-bold py-4 rounded-xl disabled:opacity-50"
          >
            {busy ? "Création…" : "Créer le chantier"}
          </button>
          {err && <p className="text-red-600 text-sm">{err}</p>}
        </div>
      )}
    </div>
  );
}
