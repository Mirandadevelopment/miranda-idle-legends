INSERT INTO species_catalog
  (id, display_name, element, rarity, base_stats, evolution_species_id, evolution_level)
VALUES
  ('verdina', 'Verdina', 'flora', 0, '{"hp":52,"attack":12,"defense":11,"speed":10}', 'florivana', 10),
  ('florivana', 'Florivana', 'flora', 1, '{"hp":78,"attack":19,"defense":17,"speed":14}', 'selvaria', 30),
  ('selvaria', 'Selvaria', 'flora', 3, '{"hp":118,"attack":30,"defense":27,"speed":19}', NULL, NULL),
  ('brasiko', 'Brasiko', 'fogo', 0, '{"hp":50,"attack":14,"defense":9,"speed":13}', 'fogarim', 10),
  ('fogarim', 'Fogarim', 'fogo', 1, '{"hp":74,"attack":22,"defense":14,"speed":18}', 'vulkarion', 30),
  ('vulkarion', 'Vulkarion', 'fogo', 3, '{"hp":112,"attack":34,"defense":21,"speed":24}', NULL, NULL),
  ('marelin', 'Marelin', 'agua', 0, '{"hp":56,"attack":12,"defense":12,"speed":9}', 'ondalune', 10),
  ('ondalune', 'Ondalune', 'agua', 1, '{"hp":82,"attack":19,"defense":18,"speed":15}', 'abissalune', 30),
  ('abissalune', 'Abissalune', 'agua', 3, '{"hp":124,"attack":29,"defense":28,"speed":20}', NULL, NULL)
ON CONFLICT (id) DO NOTHING;
