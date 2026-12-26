CREATE TABLE players (
  id UUID PRIMARY KEY,
  created_at_ms BIGINT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'suspended', 'closed'))
);

CREATE TABLE player_progress (
  player_id UUID PRIMARY KEY REFERENCES players(id),
  last_server_tick_ms BIGINT NOT NULL,
  offline_version BIGINT NOT NULL DEFAULT 0 CHECK (offline_version >= 0),
  trainer_level INTEGER NOT NULL DEFAULT 1 CHECK (trainer_level BETWEEN 1 AND 100),
  trainer_xp BIGINT NOT NULL DEFAULT 0 CHECK (trainer_xp >= 0)
);

CREATE TABLE species_catalog (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  element TEXT NOT NULL,
  rarity SMALLINT NOT NULL CHECK (rarity BETWEEN 0 AND 4),
  base_stats JSONB NOT NULL CHECK (jsonb_typeof(base_stats) = 'object'),
  evolution_species_id TEXT REFERENCES species_catalog(id),
  evolution_level INTEGER CHECK (evolution_level BETWEEN 1 AND 100),
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK ((evolution_species_id IS NULL) = (evolution_level IS NULL))
);

CREATE TABLE monster_instances (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES players(id),
  species_id TEXT NOT NULL REFERENCES species_catalog(id),
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 100),
  stars SMALLINT NOT NULL CHECK (stars BETWEEN 1 AND 5),
  ivs JSONB NOT NULL CHECK (jsonb_typeof(ivs) = 'object'),
  nature TEXT NOT NULL CHECK (nature IN ('balanced', 'fierce', 'guarded', 'swift', 'vital')),
  is_shiny BOOLEAN NOT NULL DEFAULT FALSE,
  mega_state JSONB,
  locked BOOLEAN NOT NULL DEFAULT FALSE,
  tradeable BOOLEAN NOT NULL DEFAULT TRUE,
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL
);
CREATE INDEX monster_instances_owner_idx ON monster_instances(owner_id);

CREATE TABLE player_inventory (
  player_id UUID NOT NULL REFERENCES players(id),
  item_id TEXT NOT NULL,
  quantity BIGINT NOT NULL CHECK (quantity >= 0),
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  PRIMARY KEY (player_id, item_id)
);

CREATE TABLE offline_claims (
  player_id UUID NOT NULL REFERENCES players(id),
  idempotency_key TEXT NOT NULL,
  cursor_version BIGINT NOT NULL,
  started_at_ms BIGINT NOT NULL,
  completed_at_ms BIGINT NOT NULL,
  elapsed_ms BIGINT NOT NULL CHECK (elapsed_ms >= 0),
  seed BIGINT NOT NULL,
  summary JSONB NOT NULL,
  created_at_ms BIGINT NOT NULL,
  PRIMARY KEY (player_id, idempotency_key),
  UNIQUE (player_id, cursor_version)
);

CREATE TABLE forge_audits (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id),
  idempotency_key TEXT NOT NULL,
  target_instance_id UUID NOT NULL,
  catalyst_instance_id UUID NOT NULL,
  random_seed BIGINT NOT NULL,
  request_fingerprint TEXT NOT NULL,
  probability_table JSONB NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('upgrade', 'lateral', 'failure', 'downgrade', 'material-loss')),
  result_snapshot JSONB,
  created_at_ms BIGINT NOT NULL,
  UNIQUE (player_id, idempotency_key)
);

CREATE TABLE currency_accounts (
  account_id TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('soft', 'premium')),
  balance_minor BIGINT NOT NULL CHECK (balance_minor >= 0),
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  PRIMARY KEY (account_id, currency)
);

CREATE TABLE currency_ledger (
  id UUID PRIMARY KEY,
  idempotency_key TEXT NOT NULL,
  posting_index SMALLINT NOT NULL CHECK (posting_index >= 0),
  account_id TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('soft', 'premium')),
  delta_minor BIGINT NOT NULL CHECK (delta_minor <> 0),
  reference_id TEXT NOT NULL,
  created_at_ms BIGINT NOT NULL,
  UNIQUE (idempotency_key, posting_index)
);
CREATE INDEX currency_ledger_account_idx ON currency_ledger(account_id, currency, created_at_ms);

CREATE FUNCTION reject_currency_ledger_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'currency_ledger is append-only';
END;
$$;

CREATE TRIGGER currency_ledger_append_only
BEFORE UPDATE OR DELETE ON currency_ledger
FOR EACH ROW EXECUTE FUNCTION reject_currency_ledger_mutation();

CREATE FUNCTION ensure_currency_ledger_balanced() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT currency
    FROM currency_ledger
    WHERE idempotency_key = NEW.idempotency_key
    GROUP BY currency
    HAVING SUM(delta_minor) <> 0
  ) THEN
    RAISE EXCEPTION 'currency ledger transaction % is not balanced', NEW.idempotency_key;
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER currency_ledger_balanced
AFTER INSERT ON currency_ledger
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION ensure_currency_ledger_balanced();

CREATE TABLE market_escrows (
  id UUID PRIMARY KEY,
  seller_id UUID NOT NULL REFERENCES players(id),
  buyer_id UUID REFERENCES players(id),
  asset_type TEXT NOT NULL CHECK (asset_type IN ('monster', 'item')),
  asset_id TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('soft', 'premium')),
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  fee_basis_points INTEGER NOT NULL CHECK (fee_basis_points BETWEEN 0 AND 10000),
  status TEXT NOT NULL CHECK (status IN ('open', 'settled', 'cancelled', 'expired')),
  idempotency_key TEXT NOT NULL,
  request_fingerprint TEXT NOT NULL,
  expires_at_ms BIGINT NOT NULL,
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  created_at_ms BIGINT NOT NULL,
  UNIQUE (seller_id, idempotency_key)
);
CREATE INDEX market_escrows_open_idx ON market_escrows(status, expires_at_ms) WHERE status = 'open';

CREATE TABLE market_asset_reservations (
  asset_type TEXT NOT NULL CHECK (asset_type IN ('monster', 'item')),
  asset_id TEXT NOT NULL,
  escrow_id UUID NOT NULL UNIQUE REFERENCES market_escrows(id),
  owner_id UUID NOT NULL REFERENCES players(id),
  created_at_ms BIGINT NOT NULL,
  PRIMARY KEY (asset_type, asset_id)
);

CREATE TABLE escrow_receipts (
  player_id UUID NOT NULL REFERENCES players(id),
  idempotency_key TEXT NOT NULL,
  escrow_id UUID NOT NULL REFERENCES market_escrows(id),
  request_fingerprint TEXT NOT NULL,
  postings JSONB NOT NULL,
  created_at_ms BIGINT NOT NULL,
  PRIMARY KEY (player_id, idempotency_key)
);

CREATE TABLE profession_progress (
  player_id UUID NOT NULL REFERENCES players(id),
  profession_id TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 100),
  xp BIGINT NOT NULL DEFAULT 0 CHECK (xp >= 0),
  PRIMARY KEY (player_id, profession_id)
);

CREATE TABLE equipment_instances (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES players(id),
  equipment_type TEXT NOT NULL,
  attributes JSONB NOT NULL CHECK (jsonb_typeof(attributes) = 'object'),
  durability INTEGER NOT NULL CHECK (durability >= 0),
  max_durability INTEGER NOT NULL CHECK (max_durability > 0),
  locked BOOLEAN NOT NULL DEFAULT FALSE,
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  CHECK (durability <= max_durability)
);

CREATE TABLE crafting_recipes (
  id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  profession_id TEXT NOT NULL,
  required_level INTEGER NOT NULL CHECK (required_level BETWEEN 1 AND 100),
  inputs JSONB NOT NULL CHECK (jsonb_typeof(inputs) = 'object'),
  outputs JSONB NOT NULL CHECK (jsonb_typeof(outputs) = 'object'),
  equipment_durability INTEGER CHECK (equipment_durability > 0),
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id, version)
);

CREATE TABLE guilds (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  treasury_account_id TEXT NOT NULL,
  created_at_ms BIGINT NOT NULL
);

CREATE TABLE guild_members (
  guild_id UUID NOT NULL REFERENCES guilds(id),
  player_id UUID NOT NULL REFERENCES players(id),
  role TEXT NOT NULL CHECK (role IN ('leader', 'officer', 'member')),
  joined_at_ms BIGINT NOT NULL,
  PRIMARY KEY (guild_id, player_id)
);

CREATE TABLE guild_buffs (
  guild_id UUID NOT NULL REFERENCES guilds(id),
  buff_id TEXT NOT NULL,
  config JSONB NOT NULL CHECK (jsonb_typeof(config) = 'object'),
  starts_at_ms BIGINT NOT NULL,
  ends_at_ms BIGINT NOT NULL CHECK (ends_at_ms > starts_at_ms),
  PRIMARY KEY (guild_id, buff_id, starts_at_ms)
);

CREATE TABLE gvg_events (
  id UUID PRIMARY KEY,
  opens_at_ms BIGINT NOT NULL,
  closes_at_ms BIGINT NOT NULL CHECK (closes_at_ms > opens_at_ms),
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'open', 'running', 'complete'))
);

CREATE TABLE gvg_signups (
  event_id UUID NOT NULL REFERENCES gvg_events(id),
  guild_id UUID NOT NULL REFERENCES guilds(id),
  signed_up_by UUID NOT NULL REFERENCES players(id),
  signed_up_at_ms BIGINT NOT NULL,
  PRIMARY KEY (event_id, guild_id)
);

CREATE TABLE gvg_scores (
  event_id UUID NOT NULL REFERENCES gvg_events(id),
  guild_id UUID NOT NULL REFERENCES guilds(id),
  objective_points BIGINT NOT NULL DEFAULT 0 CHECK (objective_points >= 0),
  boss_damage BIGINT NOT NULL DEFAULT 0 CHECK (boss_damage >= 0),
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  PRIMARY KEY (event_id, guild_id)
);

CREATE TABLE boss_cooldowns (
  player_id UUID NOT NULL REFERENCES players(id),
  boss_id TEXT NOT NULL,
  next_available_at_ms BIGINT NOT NULL,
  PRIMARY KEY (player_id, boss_id)
);

CREATE TABLE rotations (
  id TEXT PRIMARY KEY,
  opens_at_ms BIGINT NOT NULL,
  closes_at_ms BIGINT NOT NULL CHECK (closes_at_ms > opens_at_ms),
  required_level INTEGER NOT NULL CHECK (required_level > 0),
  config JSONB NOT NULL CHECK (jsonb_typeof(config) = 'object')
);

CREATE TABLE player_rotation_progress (
  player_id UUID NOT NULL REFERENCES players(id),
  rotation_id TEXT NOT NULL REFERENCES rotations(id),
  progress_level INTEGER NOT NULL DEFAULT 0 CHECK (progress_level >= 0),
  access_key_count INTEGER NOT NULL DEFAULT 0 CHECK (access_key_count >= 0),
  legendary_pity INTEGER NOT NULL DEFAULT 0 CHECK (legendary_pity >= 0),
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  PRIMARY KEY (player_id, rotation_id)
);

CREATE TABLE pvp_matches (
  id UUID PRIMARY KEY,
  player_a UUID NOT NULL REFERENCES players(id),
  player_b UUID NOT NULL REFERENCES players(id),
  status TEXT NOT NULL CHECK (status IN ('queued', 'active', 'complete', 'cancelled')),
  rating_delta_a INTEGER,
  replay JSONB NOT NULL DEFAULT '[]'::jsonb,
  seed BIGINT NOT NULL,
  created_at_ms BIGINT NOT NULL,
  completed_at_ms BIGINT
);

CREATE TABLE pvp_commands (
  match_id UUID NOT NULL REFERENCES pvp_matches(id),
  player_id UUID NOT NULL REFERENCES players(id),
  turn_number INTEGER NOT NULL CHECK (turn_number >= 0),
  sequence_number INTEGER NOT NULL CHECK (sequence_number >= 0),
  command JSONB NOT NULL CHECK (jsonb_typeof(command) = 'object'),
  accepted BOOLEAN NOT NULL,
  result_hash TEXT,
  PRIMARY KEY (match_id, player_id, turn_number, sequence_number)
);

CREATE TABLE seasonal_feature_flags (
  key TEXT PRIMARY KEY,
  enabled BOOLEAN NOT NULL,
  starts_at_ms BIGINT NOT NULL,
  ends_at_ms BIGINT NOT NULL CHECK (ends_at_ms > starts_at_ms),
  config JSONB NOT NULL CHECK (jsonb_typeof(config) = 'object'),
  version BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE creator_redemptions (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id),
  creator_code TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  attributed_at_ms BIGINT NOT NULL,
  UNIQUE (player_id),
  UNIQUE (idempotency_key)
);

CREATE TABLE creator_codes (
  code TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  starts_at_ms BIGINT NOT NULL,
  ends_at_ms BIGINT NOT NULL CHECK (ends_at_ms > starts_at_ms),
  max_redemptions BIGINT CHECK (max_redemptions > 0),
  config JSONB NOT NULL CHECK (jsonb_typeof(config) = 'object'),
  enabled BOOLEAN NOT NULL DEFAULT TRUE
);
ALTER TABLE creator_redemptions
  ADD CONSTRAINT creator_redemptions_code_fk FOREIGN KEY (creator_code) REFERENCES creator_codes(code);

CREATE TABLE payment_intents (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id),
  provider TEXT NOT NULL,
  provider_intent_id TEXT,
  idempotency_key TEXT NOT NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'authorized', 'settled', 'refunded', 'failed')),
  kyc_status TEXT NOT NULL CHECK (kyc_status IN ('not_required', 'pending', 'verified', 'rejected')),
  created_at_ms BIGINT NOT NULL,
  UNIQUE (player_id, idempotency_key),
  UNIQUE (provider, provider_intent_id)
);

CREATE TABLE payment_webhook_events (
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  payment_intent_id UUID NOT NULL REFERENCES payment_intents(id),
  signature_verified BOOLEAN NOT NULL,
  received_at_ms BIGINT NOT NULL,
  processed_at_ms BIGINT,
  PRIMARY KEY (provider, provider_event_id)
);

CREATE TABLE domain_outbox (
  id UUID PRIMARY KEY,
  event_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  created_at_ms BIGINT NOT NULL,
  published_at_ms BIGINT
);
