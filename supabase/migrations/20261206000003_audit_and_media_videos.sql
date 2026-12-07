-- Persist critical audit trail logs in Supabase & configure `root-media` storage limits
-- for images and short (<50MB) MP4/WebM product/editorial videos.

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email text NOT NULL,
  actor_name text,
  actor_role text,
  action text NOT NULL,
  target text NOT NULL,
  original_state text,
  new_state text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'audit_logs' AND policyname = 'Admins can view audit logs'
  ) THEN
    CREATE POLICY "Admins can view audit logs" ON public.audit_logs
      FOR SELECT USING (public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'audit_logs' AND policyname = 'Authenticated or guest order audit insert'
  ) THEN
    CREATE POLICY "Authenticated or guest order audit insert" ON public.audit_logs
      FOR INSERT WITH CHECK (true);
  END IF;
END $$;

-- Enforce 50MB size cap and safe image/video MIME types on root-media bucket
UPDATE storage.buckets
SET
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'video/mp4',
    'video/webm'
  ]
WHERE id = 'root-media';

-- Safe stock decrement RPC callable by checkout customers/guests without exposing product writes
CREATE OR REPLACE FUNCTION public.decrement_product_stock(p_slug text, p_qty integer)
RETURNS void AS $$
BEGIN
  IF p_slug IS NULL OR p_qty IS NULL OR p_qty <= 0 THEN
    RETURN;
  END IF;
  UPDATE public.products
  SET stock = GREATEST(0, COALESCE(stock, 0) - p_qty)
  WHERE slug = p_slug AND deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.decrement_product_stock(text, integer) TO anon, authenticated;
