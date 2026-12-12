-- Exemplos de promoções (preços ilustrativos). Idempotente: npm run db:seed
INSERT INTO "promocoes" ("id", "titulo", "autor", "generos", "descricao", "capaUrl", "precoPromocional") VALUES
  ('seed-dom-casmurro', 'Dom Casmurro', 'Machado de Assis', ARRAY['Romance','Clássico'], 'Bentinho revisita o passado e a dúvida sobre Capitu.', NULL, 19.90),
  ('seed-bras-cubas', 'Memórias Póstumas de Brás Cubas', 'Machado de Assis', ARRAY['Romance','Clássico'], 'Um defunto autor conta a própria vida com ironia.', NULL, NULL),
  ('seed-hora-da-estrela', 'A Hora da Estrela', 'Clarice Lispector', ARRAY['Romance','Literatura brasileira'], 'A vida de Macabéa no Rio de Janeiro.', NULL, 24.50),
  ('seed-capitaes-da-areia', 'Capitães da Areia', 'Jorge Amado', ARRAY['Romance','Literatura brasileira'], 'Meninos de rua em Salvador.', NULL, 29.90),
  ('seed-1984', '1984', 'George Orwell', ARRAY['Ficção científica','Distopia'], 'Vigilância total sob o Grande Irmão.', 'https://covers.openlibrary.org/b/isbn/9780451524935-M.jpg', 27.90),
  ('seed-hobbit', 'O Hobbit', 'J. R. R. Tolkien', ARRAY['Fantasia','Aventura'], 'Bilbo parte com treze anões rumo à Montanha Solitária.', 'https://covers.openlibrary.org/b/isbn/9780547928227-M.jpg', 34.90),
  ('seed-assassinato-expresso', 'Assassinato no Expresso do Oriente', 'Agatha Christie', ARRAY['Mistério','Policial'], 'Poirot investiga um crime em um trem parado pela neve.', NULL, 22.00),
  ('seed-sapiens', 'Sapiens', 'Yuval Noah Harari', ARRAY['História','Não ficção'], 'Uma breve história da humanidade.', NULL, NULL)
ON CONFLICT ("id") DO NOTHING;
