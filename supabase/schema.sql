-- =====================================================================
--  DENOYERS · Base de données de gestion des magasins (Supabase)
--  À exécuter une seule fois dans : Supabase > SQL Editor > New query
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.magasins (
  id          uuid primary key default gen_random_uuid(),
  nom         text not null,
  adresse     text,
  telephone   text,
  whatsapp    text,               -- format international, chiffres seulement (ex. 224620123456)
  actif       boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.profils (
  id          uuid primary key references auth.users(id) on delete cascade,
  nom         text not null,
  email       text,
  telephone   text,
  role        text not null default 'vendeur' check (role in ('admin', 'vendeur')),
  magasin_id  uuid references public.magasins(id) on delete set null,
  actif       boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.produits (
  id          text primary key,   -- ex. 'cim-portland'
  categorie   text not null,      -- ciment | fer | peinture | tuyauterie | outillage
  nom         text not null,
  description text,
  prix        integer check (prix is null or prix >= 0),   -- null = prix sur demande
  unite       text not null default 'unité',
  rang        integer not null default 99,
  actif       boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.stocks (
  magasin_id   uuid not null references public.magasins(id) on delete cascade,
  produit_id   text not null references public.produits(id) on delete cascade,
  quantite     numeric not null default 0,
  seuil_alerte numeric not null default 10,
  updated_at   timestamptz not null default now(),
  primary key (magasin_id, produit_id)
);

-- Journal de tous les mouvements de stock (traçabilité)
create table if not exists public.mouvements (
  id          bigint generated always as identity primary key,
  magasin_id  uuid not null references public.magasins(id) on delete cascade,
  produit_id  text not null references public.produits(id) on delete cascade,
  type        text not null check (type in ('entree', 'sortie', 'ajustement', 'vente', 'livraison', 'retour')),
  quantite    numeric not null,     -- positif = entrée en stock, négatif = sortie
  note        text,
  auteur_id   uuid default auth.uid() references public.profils(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.commandes (
  id              bigint generated always as identity primary key,
  magasin_id      uuid references public.magasins(id) on delete set null,
  client_nom      text not null,
  client_tel      text not null,
  zone            text,
  quartier        text,
  repere          text,
  date_souhaitee  text,
  paiement        text,
  lignes          jsonb not null default '[]'::jsonb,   -- [{produit_id, nom, quantite, prix, unite}]
  total           integer not null default 0,
  statut          text not null default 'nouvelle' check (statut in ('nouvelle', 'confirmee', 'livree', 'annulee')),
  note            text,
  traite_par      uuid references public.profils(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Ventes au comptoir enregistrées par les vendeurs
create table if not exists public.ventes (
  id             bigint generated always as identity primary key,
  ticket         uuid not null default gen_random_uuid(),   -- regroupe les lignes d'une même vente
  magasin_id     uuid not null references public.magasins(id) on delete cascade,
  vendeur_id     uuid default auth.uid() references public.profils(id) on delete set null,
  produit_id     text not null references public.produits(id),
  quantite       numeric not null check (quantite > 0),
  prix_unitaire  integer not null check (prix_unitaire >= 0),
  total          integer generated always as ((quantite * prix_unitaire)::integer) stored,
  client         text,
  paiement       text,
  created_at     timestamptz not null default now()
);

create index if not exists commandes_magasin_idx on public.commandes (magasin_id, created_at desc);
create index if not exists ventes_magasin_idx    on public.ventes (magasin_id, created_at desc);
create index if not exists mouvements_magasin_idx on public.mouvements (magasin_id, created_at desc);

-- ---------- Fonctions d'aide (rôle de l'utilisateur connecté) ----------

create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profils where id = auth.uid() and role = 'admin' and actif);
$$;

create or replace function public.mon_magasin() returns uuid
language sql stable security definer set search_path = public as $$
  select magasin_id from profils where id = auth.uid() and actif;
$$;

-- Accès à un magasin : l'admin à tous, le vendeur actif au sien
create or replace function public.acces_magasin(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.est_admin() or (m is not null and m = public.mon_magasin());
$$;

-- ---------- Déclencheurs ----------------------------------------------

-- Chaque mouvement met à jour le stock du magasin
create or replace function public.appliquer_mouvement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into stocks (magasin_id, produit_id, quantite, updated_at)
  values (new.magasin_id, new.produit_id, new.quantite, now())
  on conflict (magasin_id, produit_id)
  do update set quantite = stocks.quantite + excluded.quantite, updated_at = now();
  return new;
end $$;

drop trigger if exists trg_mouvement on public.mouvements;
create trigger trg_mouvement after insert on public.mouvements
  for each row execute function public.appliquer_mouvement();

-- Une vente au comptoir sort la marchandise du stock
create or replace function public.vente_vers_stock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into mouvements (magasin_id, produit_id, type, quantite, note, auteur_id)
  values (new.magasin_id, new.produit_id, 'vente', -new.quantite, 'Vente comptoir n° ' || new.id, new.vendeur_id);
  return new;
end $$;

drop trigger if exists trg_vente on public.ventes;
create trigger trg_vente after insert on public.ventes
  for each row execute function public.vente_vers_stock();

-- Une commande livrée sort la marchandise ; si on revient en arrière, elle y retourne
create or replace function public.commande_vers_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare l jsonb; sens int := 0;
begin
  new.updated_at := now();
  if new.statut = 'livree' and old.statut <> 'livree' then sens := -1; end if;
  if old.statut = 'livree' and new.statut <> 'livree' then sens := 1; end if;
  if sens <> 0 and new.magasin_id is not null then
    for l in select * from jsonb_array_elements(new.lignes) loop
      if exists (select 1 from produits where id = l->>'produit_id') then
        insert into mouvements (magasin_id, produit_id, type, quantite, note, auteur_id)
        values (new.magasin_id, l->>'produit_id',
                case when sens < 0 then 'livraison' else 'retour' end,
                sens * (l->>'quantite')::numeric,
                'Commande n° ' || new.id, auth.uid());
      end if;
    end loop;
  end if;
  return new;
end $$;

drop trigger if exists trg_commande on public.commandes;
create trigger trg_commande before update on public.commandes
  for each row execute function public.commande_vers_stock();

-- ---------- Commande passée depuis le site public ----------------------
-- Les prix sont recalculés ici à partir de la table produits :
-- le client ne peut pas modifier un prix depuis son navigateur.

create or replace function public.passer_commande(p jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  l jsonb; prod produits%rowtype; q numeric;
  lignes jsonb := '[]'::jsonb; tot bigint := 0; nid bigint; mag uuid;
begin
  if coalesce(trim(p->>'client_nom'), '') = '' or coalesce(trim(p->>'client_tel'), '') = '' then
    raise exception 'Nom et téléphone obligatoires';
  end if;
  if jsonb_typeof(p->'lignes') <> 'array' or jsonb_array_length(p->'lignes') = 0 or jsonb_array_length(p->'lignes') > 50 then
    raise exception 'Panier invalide';
  end if;
  mag := nullif(p->>'magasin_id', '')::uuid;
  if mag is not null and not exists (select 1 from magasins where id = mag and actif) then
    raise exception 'Magasin inconnu';
  end if;
  for l in select * from jsonb_array_elements(p->'lignes') loop
    select * into prod from produits where id = l->>'produit_id' and actif;
    if not found then continue; end if;
    q := greatest(1, least(100000, coalesce((l->>'quantite')::numeric, 1)));
    lignes := lignes || jsonb_build_object('produit_id', prod.id, 'nom', prod.nom, 'quantite', q, 'prix', prod.prix, 'unite', prod.unite);
    tot := tot + coalesce(prod.prix, 0) * q;
  end loop;
  if jsonb_array_length(lignes) = 0 then raise exception 'Aucun produit valide'; end if;
  insert into commandes (magasin_id, client_nom, client_tel, zone, quartier, repere, date_souhaitee, paiement, lignes, total)
  values (mag, left(p->>'client_nom', 120), left(p->>'client_tel', 40), left(p->>'zone', 80), left(p->>'quartier', 120),
          left(p->>'repere', 240), left(p->>'date_souhaitee', 80), left(p->>'paiement', 40), lignes, tot)
  returning id into nid;
  return nid;
end $$;

-- ---------- Sécurité : qui peut voir et modifier quoi ------------------

alter table public.magasins   enable row level security;
alter table public.profils    enable row level security;
alter table public.produits   enable row level security;
alter table public.stocks     enable row level security;
alter table public.mouvements enable row level security;
alter table public.commandes  enable row level security;
alter table public.ventes     enable row level security;

-- Magasins : visibles par tous (site public), gérés par l'admin
drop policy if exists magasins_lecture on public.magasins;
create policy magasins_lecture on public.magasins for select using (actif or public.est_admin());
drop policy if exists magasins_admin on public.magasins;
create policy magasins_admin on public.magasins for all using (public.est_admin()) with check (public.est_admin());

-- Profils : chacun voit le sien, l'admin voit et gère tout le monde
drop policy if exists profils_lecture on public.profils;
create policy profils_lecture on public.profils for select using (id = auth.uid() or public.est_admin());
drop policy if exists profils_admin on public.profils;
create policy profils_admin on public.profils for all using (public.est_admin()) with check (public.est_admin());

-- Produits : catalogue visible par tous, géré par l'admin
drop policy if exists produits_lecture on public.produits;
create policy produits_lecture on public.produits for select using (actif or public.est_admin());
drop policy if exists produits_admin on public.produits;
create policy produits_admin on public.produits for all using (public.est_admin()) with check (public.est_admin());

-- Stocks : lecture par le magasin concerné ; seul l'admin règle les seuils
-- (les quantités changent uniquement via les mouvements)
drop policy if exists stocks_lecture on public.stocks;
create policy stocks_lecture on public.stocks for select using (public.acces_magasin(magasin_id));
drop policy if exists stocks_admin on public.stocks;
create policy stocks_admin on public.stocks for all using (public.est_admin()) with check (public.est_admin());

-- Mouvements : le vendeur enregistre les entrées / sorties / ajustements de son magasin
drop policy if exists mouvements_lecture on public.mouvements;
create policy mouvements_lecture on public.mouvements for select using (public.acces_magasin(magasin_id));
drop policy if exists mouvements_ajout on public.mouvements;
create policy mouvements_ajout on public.mouvements for insert
  with check (public.acces_magasin(magasin_id) and type in ('entree', 'sortie', 'ajustement') and auteur_id = auth.uid());

-- Commandes : le magasin concerné les voit et les traite ; l'admin voit tout
drop policy if exists commandes_lecture on public.commandes;
create policy commandes_lecture on public.commandes for select using (public.acces_magasin(magasin_id));
drop policy if exists commandes_maj on public.commandes;
create policy commandes_maj on public.commandes for update
  using (public.acces_magasin(magasin_id)) with check (public.acces_magasin(magasin_id));
drop policy if exists commandes_suppr on public.commandes;
create policy commandes_suppr on public.commandes for delete using (public.est_admin());

-- Ventes : le vendeur enregistre les ventes de son magasin, sous son nom
drop policy if exists ventes_lecture on public.ventes;
create policy ventes_lecture on public.ventes for select using (public.acces_magasin(magasin_id));
drop policy if exists ventes_ajout on public.ventes;
create policy ventes_ajout on public.ventes for insert
  with check (public.acces_magasin(magasin_id) and vendeur_id = auth.uid());

-- Les vendeurs ne peuvent modifier que le statut, la note et le magasin d'une commande
revoke update on public.commandes from anon, authenticated;
grant update (statut, note, traite_par, magasin_id) on public.commandes to authenticated;

-- Droits d'exécution
revoke all on function public.passer_commande(jsonb) from public;
grant execute on function public.passer_commande(jsonb) to anon, authenticated;
grant execute on function public.est_admin(), public.mon_magasin(), public.acces_magasin(uuid) to anon, authenticated;

-- ---------- Catalogue de départ (modifiable ensuite dans l'espace gestion) ----

insert into public.produits (id, categorie, nom, description, prix, unite, rang) values
  ('cim-portland',   'ciment',     'Ciment Portland 50 kg',     'Maçonnerie, dalles, enduits. Au sac ou à la palette.', 95000,  'sac',   1),
  ('fer-12',         'fer',        'Fer à béton Ø 12 mm',       'Haute adhérence : poteaux, poutres, semelles.',        85000,  'barre', 2),
  ('fer-08',         'fer',        'Fer à béton Ø 8 mm',        'Cadres, étriers et chaînages.',                        48000,  'barre', 3),
  ('cim-rapide',     'ciment',     'Ciment prise rapide 50 kg', 'Scellements et réparations rapides.',                  110000, 'sac',   4),
  ('tuyau-pvc',      'tuyauterie', 'Tuyau PVC',                 'Évacuation et adduction d''eau. Plusieurs diamètres.', null,   'barre', 5),
  ('raccords',       'tuyauterie', 'Raccords et accessoires',   'Coudes, tés, manchons, colle PVC.',                    null,   'unité', 6),
  ('peinture-eau',   'peinture',   'Peinture à eau',            'Murs et plafonds intérieurs. Plusieurs teintes.',      null,   'seau',  7),
  ('peinture-huile', 'peinture',   'Peinture à huile',          'Boiseries, métal et façades exposées.',                null,   'pot',   8),
  ('outillage',      'outillage',  'Outillage de chantier',     'Demandez la liste du matériel disponible.',            null,   'unité', 9)
on conflict (id) do nothing;
