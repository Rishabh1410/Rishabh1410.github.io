-- Security Hardening, Private Settings & Manual Admin Email Allowlist
-- Protects customer PII, blocks profile role self-escalation, moves API secrets
-- out of public homepage_content, and establishes manual admin_permissions.

-- 1. Manual Admin Email Allowlist Table
CREATE TABLE IF NOT EXISTS public.admin_permissions (
  email text PRIMARY KEY,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'revoked')),
  added_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_permissions_email_lowercase CHECK (email = lower(email))
);

ALTER TABLE public.admin_permissions ENABLE ROW LEVEL SECURITY;

-- Normalize email on insert/update and protect permanent owner
CREATE OR REPLACE FUNCTION public.guard_admin_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF lower(OLD.email) = 'root.truly@gmail.com' THEN
      RAISE EXCEPTION 'Permanent owner admin (root.truly@gmail.com) cannot be deleted';
    END IF;
    RETURN OLD;
  END IF;

  NEW.email := lower(trim(NEW.email));
  NEW.updated_at := now();

  IF NEW.email = '' THEN
    RAISE EXCEPTION 'Admin permission email cannot be empty';
  END IF;

  IF NEW.email = 'root.truly@gmail.com' THEN
    NEW.role := 'admin';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_admin_permissions ON public.admin_permissions;
CREATE TRIGGER trg_guard_admin_permissions
BEFORE INSERT OR UPDATE OR DELETE ON public.admin_permissions
FOR EACH ROW EXECUTE FUNCTION public.guard_admin_permissions();

-- Seed permanent owner + backfill any existing admin profiles into manual list
INSERT INTO public.admin_permissions (email, role, added_by)
VALUES ('root.truly@gmail.com', 'admin', 'system')
ON CONFLICT (email) DO UPDATE SET role = 'admin', updated_at = now();

INSERT INTO public.admin_permissions (email, role, added_by)
SELECT lower(trim(email)), 'admin', 'migration'
FROM public.profiles
WHERE role = 'admin'
  AND deleted_at IS NULL
  AND coalesce(trim(email), '') <> ''
ON CONFLICT (email) DO NOTHING;

-- 2. Sync existing profile role whenever admin_permissions changes
CREATE OR REPLACE FUNCTION public.sync_profile_role_from_permission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_email text;
  next_role text;
BEGIN
  PERFORM set_config('app.syncing_admin_permission', '1', true);

  IF TG_OP = 'DELETE' THEN
    target_email := lower(OLD.email);
    IF target_email <> 'root.truly@gmail.com' THEN
      UPDATE public.profiles
      SET role = 'customer', updated_at = now()
      WHERE lower(email) = target_email;
    END IF;
    PERFORM set_config('app.syncing_admin_permission', '0', true);
    RETURN OLD;
  END IF;

  target_email := lower(NEW.email);
  next_role := CASE
    WHEN target_email = 'root.truly@gmail.com' OR NEW.role = 'admin' THEN 'admin'
    ELSE 'customer'
  END;

  UPDATE public.profiles
  SET role = next_role, updated_at = now()
  WHERE lower(email) = target_email AND deleted_at IS NULL;

  PERFORM set_config('app.syncing_admin_permission', '0', true);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_profile_role_from_permission ON public.admin_permissions;
CREATE TRIGGER trg_sync_profile_role_from_permission
AFTER INSERT OR UPDATE OR DELETE ON public.admin_permissions
FOR EACH ROW EXECUTE FUNCTION public.sync_profile_role_from_permission();

-- 3. Authoritative Admin Check Function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.deleted_at IS NULL
      AND (
        lower(p.email) = 'root.truly@gmail.com'
        OR EXISTS (
          SELECT 1
          FROM public.admin_permissions ap
          WHERE lower(ap.email) = lower(p.email)
            AND ap.role = 'admin'
        )
        OR (
          p.role = 'admin'
          AND NOT EXISTS (
            SELECT 1
            FROM public.admin_permissions ap
            WHERE lower(ap.email) = lower(p.email)
              AND ap.role = 'revoked'
          )
        )
      )
  );
$$;

DROP POLICY IF EXISTS "Admins can manage admin permissions" ON public.admin_permissions;
CREATE POLICY "Admins can manage admin permissions"
ON public.admin_permissions FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 4. Lock Down profiles RLS & Block Customer Role Self-Escalation
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users and admins can view profiles" ON public.profiles;
CREATE POLICY "Users and admins can view profiles"
ON public.profiles FOR SELECT
USING (auth.uid() = id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.guard_profile_role_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  has_permission boolean;
BEGIN
  IF lower(coalesce(NEW.email, '')) = 'root.truly@gmail.com' THEN
    NEW.role := 'admin';
    RETURN NEW;
  END IF;

  IF current_setting('role', true) IN ('service_role', 'postgres', 'supabase_admin')
     OR current_setting('app.syncing_admin_permission', true) = '1'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.admin_permissions ap
    WHERE lower(ap.email) = lower(coalesce(NEW.email, ''))
      AND ap.role = 'admin'
  ) INTO has_permission;

  NEW.role := CASE WHEN has_permission THEN 'admin' ELSE 'customer' END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_role_insert ON public.profiles;
CREATE TRIGGER trg_guard_profile_role_insert
BEFORE INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_insert();

CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(coalesce(NEW.email, OLD.email, '')) = 'root.truly@gmail.com' THEN
    NEW.role := 'admin';
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_setting('role', true) IN ('service_role', 'postgres', 'supabase_admin')
       OR current_setting('app.syncing_admin_permission', true) = '1'
       OR public.is_admin() THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Unauthorized role modification';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_role_change ON public.profiles;
CREATE TRIGGER trg_guard_profile_role_change
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_change();

-- 5. Update handle_new_user() to honor manual admin_permissions allowlist
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role text;
BEGIN
  SELECT CASE
    WHEN lower(coalesce(new.email, '')) = 'root.truly@gmail.com' THEN 'admin'
    WHEN EXISTS (
      SELECT 1 FROM public.admin_permissions ap
      WHERE lower(ap.email) = lower(coalesce(new.email, ''))
        AND ap.role = 'admin'
    ) THEN 'admin'
    ELSE 'customer'
  END INTO assigned_role;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'User'), '@', 1)),
    assigned_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = coalesce(excluded.email, public.profiles.email),
    role = CASE
      WHEN assigned_role = 'admin' THEN 'admin'
      ELSE public.profiles.role
    END,
    updated_at = now();

  RETURN new;
END;
$$;

-- 6. Admin-Only Private Settings Table (for WhatsApp & Instagram API secrets)
CREATE TABLE IF NOT EXISTS public.private_settings (
  key text PRIMARY KEY,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.private_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage private settings" ON public.private_settings;
CREATE POLICY "Admins can manage private settings"
ON public.private_settings FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Migrate existing secrets out of public homepage_content & strip secret keys
INSERT INTO public.private_settings (key, content)
SELECT
  'whatsapp_secrets',
  jsonb_build_object(
    'whatsappCallmebotKey', coalesce(content->>'whatsappCallmebotKey', ''),
    'whatsappWebhookUrl', coalesce(content->>'whatsappWebhookUrl', '')
  )
FROM public.homepage_content
WHERE key = 'contact_settings'
  AND (
    coalesce(content->>'whatsappCallmebotKey', '') <> ''
    OR coalesce(content->>'whatsappWebhookUrl', '') <> ''
  )
ON CONFLICT (key) DO UPDATE SET
  content = public.private_settings.content || EXCLUDED.content,
  updated_at = now();

INSERT INTO public.private_settings (key, content)
SELECT
  'instagram_secrets',
  jsonb_build_object(
    'accessToken', coalesce(content->>'accessToken', '')
  )
FROM public.homepage_content
WHERE key = 'instagram_config'
  AND coalesce(content->>'accessToken', '') <> ''
ON CONFLICT (key) DO UPDATE SET
  content = public.private_settings.content || EXCLUDED.content,
  updated_at = now();

UPDATE public.homepage_content
SET content = content - 'whatsappCallmebotKey' - 'whatsappWebhookUrl',
    updated_at = now()
WHERE key = 'contact_settings'
  AND (content ? 'whatsappCallmebotKey' OR content ? 'whatsappWebhookUrl');

UPDATE public.homepage_content
SET content = content - 'accessToken',
    updated_at = now()
WHERE key = 'instagram_config'
  AND content ? 'accessToken';
