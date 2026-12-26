INSERT INTO species_catalog
  (id, display_name, element, rarity, base_stats)
VALUES
  ('verdina', 'Verdina', 'flora', 0, '{"hp":52,"attack":12,"defense":11,"speed":10}'),
  ('florivana', 'Florivana', 'flora', 1, '{"hp":78,"attack":19,"defense":17,"speed":14}'),
  ('selvaria', 'Selvaria', 'flora', 3, '{"hp":118,"attack":30,"defense":27,"speed":19}'),
  ('brasiko', 'Brasiko', 'fogo', 0, '{"hp":50,"attack":14,"defense":9,"speed":13}'),
  ('fogarim', 'Fogarim', 'fogo', 1, '{"hp":74,"attack":22,"defense":14,"speed":18}'),
  ('vulkarion', 'Vulkarion', 'fogo', 3, '{"hp":112,"attack":34,"defense":21,"speed":24}'),
  ('marelin', 'Marelin', 'agua', 0, '{"hp":56,"attack":12,"defense":12,"speed":9}'),
  ('ondalune', 'Ondalune', 'agua', 1, '{"hp":82,"attack":19,"defense":18,"speed":15}'),
  ('abissalune', 'Abissalune', 'agua', 3, '{"hp":124,"attack":29,"defense":28,"speed":20}')
ON CONFLICT (id) DO NOTHING;

UPDATE species_catalog SET evolution_species_id = 'florivana', evolution_level = 10 WHERE id = 'verdina';
UPDATE species_catalog SET evolution_species_id = 'selvaria', evolution_level = 30 WHERE id = 'florivana';
UPDATE species_catalog SET evolution_species_id = 'fogarim', evolution_level = 10 WHERE id = 'brasiko';
UPDATE species_catalog SET evolution_species_id = 'vulkarion', evolution_level = 30 WHERE id = 'fogarim';
UPDATE species_catalog SET evolution_species_id = 'ondalune', evolution_level = 10 WHERE id = 'marelin';
UPDATE species_catalog SET evolution_species_id = 'abissalune', evolution_level = 30 WHERE id = 'ondalune';

INSERT INTO crafting_recipes
  (id, version, profession_id, required_level, inputs, outputs, equipment_durability)
VALUES
  ('field-potion', 1, 'alchemy', 1, '{"herb":2}', '{"potion":1}', 50)
ON CONFLICT (id, version) DO UPDATE
SET profession_id = EXCLUDED.profession_id,
    required_level = EXCLUDED.required_level,
    inputs = EXCLUDED.inputs,
    outputs = EXCLUDED.outputs,
    equipment_durability = EXCLUDED.equipment_durability;

INSERT INTO rotations
  (id, opens_at_ms, closes_at_ms, required_level, config)
VALUES
  ('outland-fringe', 0, 4102444800000, 200,
   '{"pityThreshold":50,"keyCost":1,"access":"outland"}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO seasonal_feature_flags
  (key, enabled, starts_at_ms, ends_at_ms, config)
VALUES
  ('seasonal-launch', TRUE, 0, 4102444800000,
   '{"shop":"temporary","doubleXp":false}')
ON CONFLICT (key) DO NOTHING;

INSERT INTO creator_codes
  (code, creator_id, starts_at_ms, ends_at_ms, max_redemptions, config)
VALUES
  ('MIRANDA', 'miranda', 0, 4102444800000, 100000,
   '{"reward":{"gems":20},"attribution":"creator"}')
ON CONFLICT (code) DO NOTHING;
