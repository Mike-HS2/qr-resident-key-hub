CREATE OR REPLACE FUNCTION public.audit_row_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE r record; pid uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  pid := (to_jsonb(r)->>'property_id')::uuid;
  IF TG_TABLE_NAME = 'properties' THEN pid := r.id; END IF;
  -- Parent deletion and cascading child deletion must not reference an already removed property.
  -- Keep the audit event and entity ID; only the nullable foreign key is cleared.
  IF pid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.properties WHERE id = pid) THEN pid := NULL; END IF;
  INSERT INTO public.audit_logs(actor_user_id, property_id, action, entity_type, entity_id, safe_metadata)
  VALUES (auth.uid(), pid, lower(TG_OP), TG_TABLE_NAME, r.id, '{}'::jsonb);
  RETURN NULL;
END;
$$;