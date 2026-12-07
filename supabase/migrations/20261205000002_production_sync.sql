-- Align products and contact_messages columns with storefront/admin features
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS image text,
  ADD COLUMN IF NOT EXISTS alt_image text,
  ADD COLUMN IF NOT EXISTS images text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'face',
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS stock integer DEFAULT 25 NOT NULL,
  ADD COLUMN IF NOT EXISTS collections text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS is_trending boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS ingredients text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS variants jsonb DEFAULT '[]'::jsonb NOT NULL;

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS reply_text text,
  ADD COLUMN IF NOT EXISTS replied_at timestamp with time zone;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cart jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS wishlist text[] DEFAULT '{}'::text[] NOT NULL;

-- Allow admins to manage profiles role assignments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can update any profile'
  ) THEN
    CREATE POLICY "Admins can update any profile" ON public.profiles
      FOR UPDATE USING (public.is_admin());
  END IF;
END $$;
