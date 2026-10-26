CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Si el rol cambia:
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Permitir la asignación si el perfil tiene rol 'cliente' por defecto y aún no había completado cédula o teléfono (primer inicio)
    IF OLD.role = 'cliente' AND (OLD.id_number IS NULL OR OLD.id_number = '' OR OLD.phone IS NULL OR OLD.phone = '') THEN
      NULL;
    ELSIF public.get_my_role() <> 'administrador' THEN
      RAISE EXCEPTION 'Operación denegada: no tienes autorización para cambiar tu rol.';
    END IF;
  END IF;
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;
