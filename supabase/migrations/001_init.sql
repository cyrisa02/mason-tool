-- Droits automatiques pour toutes les futures tables du schéma public
ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT USAGE, SELECT ON SEQUENCES TO anon, authenticated;

-- Table chantiers (pivot entre les 2 briques)
CREATE TABLE chantiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nom_projet TEXT NOT NULL,
  client_nom TEXT,
  client_tel TEXT,
  adresse TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon'
    CHECK (statut IN ('brouillon','a_preparer','en_cours','bloque','termine')),
  date_cible DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Lots / postes de chiffrage (Brique 1)
CREATE TABLE lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chantier_id UUID REFERENCES chantiers(id) ON DELETE CASCADE,
  ordre INT DEFAULT 0,
  type_ouvrage TEXT NOT NULL, -- dalle, muret, linteau, terrasse, enduit, fondation
  description TEXT,
  quantite NUMERIC,
  unite TEXT, -- m2, m3, ml, u
  statut_validation TEXT DEFAULT 'a_verifier'
);

-- Matériaux (Brique 2)
CREATE TABLE materiaux (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id UUID REFERENCES lots(id) ON DELETE CASCADE,
  designation TEXT NOT NULL,
  quantite_besoin NUMERIC,
  statut_livraison TEXT DEFAULT 'a_commander'
    CHECK (statut_livraison IN ('a_commander','commande','livre_partiel','recu','manquant')),
  fournisseur TEXT,
  date_prevue DATE,
  date_reelle DATE
);

-- Alertes / actions à faire
CREATE TABLE alertes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chantier_id UUID REFERENCES chantiers(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('retard_materiau','acces','client','autre')),
  message TEXT,
  resolue BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE chantiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE materiaux ENABLE ROW LEVEL SECURITY;
ALTER TABLE alertes ENABLE ROW LEVEL SECURITY;

-- Politiques : un user ne voit que ses données
CREATE POLICY "own chantiers" ON chantiers FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "own lots" ON lots FOR ALL
  USING (EXISTS (SELECT 1 FROM chantiers WHERE id = lots.chantier_id AND user_id = auth.uid()));
CREATE POLICY "own materiaux" ON materiaux FOR ALL
  USING (EXISTS (SELECT 1 FROM lots JOIN chantiers ON lots.chantier_id = chantiers.id WHERE lots.id = materiaux.lot_id AND chantiers.user_id = auth.uid()));
CREATE POLICY "own alertes" ON alertes FOR ALL
  USING (EXISTS (SELECT 1 FROM chantiers WHERE id = alertes.chantier_id AND user_id = auth.uid()));

-- Trigger updated_at auto
CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_chantiers_updated
BEFORE UPDATE ON chantiers FOR EACH ROW EXECUTE FUNCTION update_updated_at();