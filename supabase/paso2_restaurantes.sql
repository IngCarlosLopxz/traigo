-- ==============================================================================
-- PASO 2: INSERTAR RESTAURANTES (EJECUTA ESTO DESPUÉS DEL PASO 1)
-- ==============================================================================

INSERT INTO public.restaurants (id, name, kind, category, rating, delivery_time, delivery_fee, min_price, image_url, promo_text)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Burger Lab', 'Hamburguesas gourmet & papas', 'comida_rapida', 4.8, '20-30', 0, 18900, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=75', 'Envío gratis'),
  ('22222222-2222-2222-2222-222222222222', 'Sushi Zen', 'Japonesa & Poke Bowls', 'gourmet', 4.7, '30-40', 3500, 32000, 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=75', NULL),
  ('33333333-3333-3333-3333-333333333333', 'Pizzería Napoli', 'Pizza artesanal a la leña', 'tradicional', 4.6, '25-35', 2500, 24500, 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=75', '2x1 hoy'),
  ('44444444-4444-4444-4444-444444444444', 'Arepas & Café', 'Típica Colombiana', 'tradicional', 4.9, '15-25', 1500, 12000, 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=75', NULL),
  ('55555555-5555-5555-5555-555555555555', 'Tacos del Patrón', 'Mexicana & Taquería', 'comida_rapida', 4.7, '20-30', 2000, 16500, 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=75', 'Envío rápido'),
  ('66666666-6666-6666-6666-666666666666', 'Brasa & Fuego', 'Parrilla & Cortes Premium', 'gourmet', 4.9, '35-45', 3000, 38000, 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=75', 'Recomendado'),
  ('77777777-7777-7777-7777-777777777777', 'Súper Express', 'Supermercado & Despensa', 'tiendas', 4.5, '35-45', 4000, 15000, 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=75', NULL),
  ('88888888-8888-8888-8888-888888888888', 'Flores del Valle', 'Regalos & Floristería', 'tiendas', 4.9, '40-50', 5000, 45000, 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=75', NULL)
ON CONFLICT (id) DO UPDATE SET
  image_url = EXCLUDED.image_url,
  name = EXCLUDED.name,
  kind = EXCLUDED.kind;
