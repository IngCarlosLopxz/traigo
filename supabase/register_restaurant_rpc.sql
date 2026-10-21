-- RPC para registro de restaurantes mediante link público autorizado
CREATE OR REPLACE FUNCTION public.register_new_restaurant(
  p_name TEXT,
  p_kind TEXT,
  p_category TEXT,
  p_delivery_time TEXT DEFAULT '25-35',
  p_delivery_fee NUMERIC DEFAULT 0,
  p_min_price NUMERIC DEFAULT 15000,
  p_image_url TEXT DEFAULT '',
  p_promo_text TEXT DEFAULT NULL,
  p_products JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_registration_active BOOLEAN;
  v_new_restaurant_id UUID;
  v_product JSONB;
  v_res_record JSONB;
BEGIN
  -- 1. Verificar si el link de registro está activo en la configuración del sistema
  SELECT restaurant_registration_enabled 
  INTO v_registration_active 
  FROM public.system_settings 
  WHERE id = 'current';

  IF v_registration_active IS NOT TRUE THEN
    RAISE EXCEPTION 'El enlace de registro de restaurantes está inactivo o deshabilitado.';
  END IF;

  -- 2. Validar categoría
  IF p_category NOT IN ('comida_rapida', 'gourmet', 'tradicional', 'postres_bebidas', 'saludable', 'tiendas') THEN
    p_category := 'comida_rapida';
  END IF;

  v_new_restaurant_id := gen_random_uuid();

  -- 3. Insertar el nuevo restaurante
  INSERT INTO public.restaurants (
    id, name, kind, category, rating, delivery_time,
    delivery_fee, min_price, image_url, promo_text, is_featured, created_at
  ) VALUES (
    v_new_restaurant_id,
    p_name,
    COALESCE(p_kind, 'Restaurante y Comidas'),
    p_category,
    5.0,
    COALESCE(p_delivery_time, '25-35'),
    COALESCE(p_delivery_fee, 0),
    COALESCE(p_min_price, 15000),
    COALESCE(NULLIF(p_image_url, ''), 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=75'),
    p_promo_text,
    true,
    now()
  );

  -- 4. Insertar productos de la carta inicial si se enviaron
  IF jsonb_array_length(p_products) > 0 THEN
    FOR v_product IN SELECT * FROM jsonb_array_elements(p_products)
    LOOP
      INSERT INTO public.products (
        id, restaurant_id, name, description, price,
        image_url, category, is_trending, is_bestseller, likes_count, created_at
      ) VALUES (
        gen_random_uuid(),
        v_new_restaurant_id,
        COALESCE(v_product->>'name', 'Plato Principal'),
        COALESCE(v_product->>'description', ''),
        COALESCE((v_product->>'price')::numeric, 15000),
        COALESCE(NULLIF(v_product->>'image_url', ''), 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=70'),
        p_category,
        COALESCE((v_product->>'is_trending')::boolean, false),
        COALESCE((v_product->>'is_bestseller')::boolean, false),
        0,
        now()
      );
    END LOOP;
  END IF;

  -- 5. Retornar el restaurante recién creado
  SELECT to_jsonb(r.*) INTO v_res_record
  FROM public.restaurants r
  WHERE r.id = v_new_restaurant_id;

  RETURN v_res_record;
END;
$$;
