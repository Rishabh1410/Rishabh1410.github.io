-- Allow delegated admins while keeping root.truly@gmail.com permanently locked as Owner Admin,
-- and create the `root-media` Supabase Storage bucket for product/CMS uploads.

-- 1. is_admin() permits root.truly@gmail.com OR any user explicitly granted role = 'admin'
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND deleted_at IS NULL
      AND (lower(email) = 'root.truly@gmail.com' OR role = 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. handle_new_user() keeps existing delegated roles on subsequent logins, and always keeps root.truly@gmail.com as admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'avatar_url', ''),
    CASE WHEN lower(new.email) = 'root.truly@gmail.com' THEN 'admin' ELSE 'customer' END
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE
      WHEN COALESCE(EXCLUDED.full_name, '') <> '' THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END,
    avatar_url = CASE
      WHEN COALESCE(EXCLUDED.avatar_url, '') <> '' THEN EXCLUDED.avatar_url
      ELSE public.profiles.avatar_url
    END,
    role = CASE
      WHEN lower(EXCLUDED.email) = 'root.truly@gmail.com' THEN 'admin'
      ELSE public.profiles.role
    END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Protect permanent Owner Admin (root.truly@gmail.com) at database trigger level
CREATE OR REPLACE FUNCTION public.protect_root_owner_role()
RETURNS trigger AS $$
BEGIN
  IF lower(COALESCE(OLD.email, NEW.email)) = 'root.truly@gmail.com' THEN
    NEW.role := 'admin';
    NEW.deleted_at := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_root_owner_role ON public.profiles;
CREATE TRIGGER trg_protect_root_owner_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_root_owner_role();

-- Ensure root.truly@gmail.com holds admin if profile row already exists
UPDATE public.profiles
SET role = 'admin'
WHERE lower(email) = 'root.truly@gmail.com';

-- Ensure admins can update other users' roles safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can update any profile'
  ) THEN
    CREATE POLICY "Admins can update any profile" ON public.profiles
      FOR UPDATE USING (public.is_admin());
  END IF;
END $$;

-- 4. Create public storage bucket for uploaded product & homepage media
INSERT INTO storage.buckets (id, name, public)
VALUES ('root-media', 'root-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read root-media'
  ) THEN
    CREATE POLICY "Public read root-media" ON storage.objects
      FOR SELECT USING (bucket_id = 'root-media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Admins upload root-media'
  ) THEN
    CREATE POLICY "Admins upload root-media" ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = 'root-media' AND public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Admins update root-media'
  ) THEN
    CREATE POLICY "Admins update root-media" ON storage.objects
      FOR UPDATE USING (bucket_id = 'root-media' AND public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Admins delete root-media'
  ) THEN
    CREATE POLICY "Admins delete root-media" ON storage.objects
      FOR DELETE USING (bucket_id = 'root-media' AND public.is_admin());
  END IF;
END $$;
