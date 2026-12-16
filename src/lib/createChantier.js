import { supabase } from "./supabase";

export async function createChantier({
  nom_projet,
  client_nom,
  template,
  values,
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Non connecté");

  const c = template.compute(values);

  const { data: chantier, error: e1 } = await supabase
    .from("chantiers")
    .insert({ user_id: user.id, nom_projet, client_nom, statut: "a_preparer" })
    .select()
    .single();
  if (e1) throw e1;

  for (const [i, lot] of template.lots.entries()) {
    const { data: l, error: e2 } = await supabase
      .from("lots")
      .insert({
        chantier_id: chantier.id,
        ordre: i,
        type_ouvrage: lot.type,
        description: lot.description,
      })
      .select()
      .single();
    if (e2) throw e2;
    const mats = lot.materials.map((m) => ({
      lot_id: l.id,
      designation: m.designation,
      quantite_besoin: Math.round(m.factor(c) * 100) / 100,
      unite: m.unit,
    }));
    const { error: e3 } = await supabase.from("materiaux").insert(mats);
    if (e3) throw e3;
  }
  return chantier;
}
