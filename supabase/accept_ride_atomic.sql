-- ==============================================================================
-- FUNCIÓN ATÓMICA DE ASIGNACIÓN DE VIAJE (MOTOTAXI / TRAIGO)
-- Previene que múltiples conductores tomen el mismo viaje al mismo tiempo
-- utilizando bloqueo de fila (FOR UPDATE) a nivel de motor de base de datos.
-- ==============================================================================

CREATE OR REPLACE FUNCTION accept_ride_atomic(
  p_ride_id UUID,
  p_driver_id UUID,
  p_final_amount NUMERIC DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order RECORD;
BEGIN
  -- 1. Bloquear la fila del viaje para evitar lecturas concurrentes (Race Conditions)
  SELECT * INTO v_order
  FROM orders
  WHERE id = p_ride_id
  FOR UPDATE;

  -- 2. Validar existencia del viaje
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false, 
      'code', 'NOT_FOUND', 
      'message', 'El viaje solicitado ya no existe en el sistema.'
    );
  END IF;

  -- 3. Validar que el viaje siga en estado 'solicitado' (nadie más lo ha tomado)
  IF v_order.status != 'solicitado' THEN
    RETURN jsonb_build_object(
      'success', false, 
      'code', 'ALREADY_TAKEN', 
      'message', 'Este viaje ya fue tomado o cancelado por otro usuario.'
    );
  END IF;

  -- 4. Asignar el viaje y cambiar su estado a 'confirmado'
  UPDATE orders
  SET 
    driver_id = p_driver_id,
    status = 'confirmado',
    amount = COALESCE(p_final_amount, amount),
    updated_at = NOW()
  WHERE id = p_ride_id;

  -- 5. Cambiar el estado del conductor a no disponible ('busy') para no recibir más ofertas
  UPDATE profiles
  SET 
    is_available = false,
    updated_at = NOW()
  WHERE id = p_driver_id;

  RETURN jsonb_build_object(
    'success', true, 
    'code', 'ACCEPTED', 
    'ride_id', p_ride_id, 
    'message', 'Viaje asignado exitosamente.'
  );
END;
$$;
