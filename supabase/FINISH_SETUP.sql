-- Run this once in Supabase Dashboard -> SQL Editor to finish production setup
-- Project: Root — Truly Natural

-- 1. Expand order statuses for returns and refunds
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'));

-- 2. Add storefront product & contact reply columns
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
  ADD COLUMN IF NOT EXISTS variants jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS compare_at_price numeric(12, 2),
  ADD COLUMN IF NOT EXISTS sale_badge text;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS carrier text,
  ADD COLUMN IF NOT EXISTS tracking_timeline jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS coupon_code text,
  ADD COLUMN IF NOT EXISTS subtotal numeric(12, 2),
  ADD COLUMN IF NOT EXISTS tax_amount numeric(12, 2),
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'cod',
  ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS return_reason text,
  ADD COLUMN IF NOT EXISTS return_details text,
  ADD COLUMN IF NOT EXISTS refund_status text DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS refund_amount numeric(12, 2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'Users can update own orders for cancel or return'
  ) THEN
    CREATE POLICY "Users can update own orders for cancel or return" ON public.orders
      FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS reply_text text,
  ADD COLUMN IF NOT EXISTS replied_at timestamp with time zone;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cart jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS wishlist text[] DEFAULT '{}'::text[] NOT NULL;

-- 3. Allow admins to update user roles in profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can update any profile'
  ) THEN
    CREATE POLICY "Admins can update any profile" ON public.profiles
      FOR UPDATE USING (public.is_admin());
  END IF;
END $$;

-- 4. Enforce root.truly@gmail.com as the ONLY admin account
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND lower(email) = 'root.truly@gmail.com'
      AND deleted_at IS NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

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
    full_name = EXCLUDED.full_name,
    avatar_url = EXCLUDED.avatar_url,
    role = CASE WHEN lower(EXCLUDED.email) = 'root.truly@gmail.com' THEN 'admin' ELSE 'customer' END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

UPDATE public.profiles
SET role = CASE WHEN lower(email) = 'root.truly@gmail.com' THEN 'admin' ELSE 'customer' END;

-- 5. Seed initial Root products (idempotent)
INSERT INTO public.products (slug, name, tagline, price, size, short, image, alt_image, images, category, sku, stock, collections, is_featured, is_trending, ingredients, benefits, directions, how_to_use, shelf_life)
VALUES
  (
    'glow-drops',
    'Glow Drops',
    'Cold-pressed facial elixir',
    1450,
    '15 ml',
    'A weightless oil-serum of cold-pressed botanicals — restores luminosity and quiet hydration.',
    '/assets/glow-drops.jpg',
    '/assets/root-collection.jpg',
    ARRAY['/assets/glow-drops.jpg', '/assets/root-collection.jpg'],
    'face',
    'GD-15ml',
    25,
    ARRAY['bestsellers', 'glow-series'],
    true,
    false,
    ARRAY['Cold-pressed almond oil', 'Black seed oil', 'Rose otto', 'Sesame oil', 'Calendula infusion'],
    ARRAY['Restores natural luminosity', 'Calms and softens texture', 'Deeply nourishing, never greasy', 'Suitable for every skin type'],
    ARRAY['Warm 3–4 drops between palms.', 'Press gently into clean skin.', 'Use morning and night.'],
    ARRAY['Cleanse with lukewarm water.', 'Press drops into damp skin.', 'Follow with sunscreen during the day.'],
    '6 months from opening. Store away from direct sunlight.'
  ),
  (
    'glow-face-pack',
    'Glow Face Pack',
    'Stone-ground clay ritual',
    1250,
    '60 g',
    'Stone-ground multani mitti, sandalwood and rose — a slow, weekly ritual that returns clarity to skin.',
    '/assets/glow-face-pack.jpg',
    '/assets/root-collection.jpg',
    ARRAY['/assets/glow-face-pack.jpg', '/assets/root-collection.jpg'],
    'face',
    'GFP-60g',
    25,
    ARRAY['bestsellers', 'glow-series'],
    true,
    true,
    ARRAY['Multani mitti', 'Sandalwood', 'Rose', 'Neem', 'Turmeric'],
    ARRAY['Lifts dullness, restores even tone', 'Detoxifies without stripping', 'Soft, comforting finish', 'Made in small batches'],
    ARRAY['Mix one teaspoon with rose water.', 'Apply an even layer to clean skin.', 'Rinse after 10 minutes.'],
    ARRAY['Use once or twice a week.', 'Avoid the eye area.', 'Follow with Glow Drops.'],
    '9 months. Keep dry and sealed.'
  ),
  (
    'herbal-shampoo',
    'Herbal Shampoo',
    'For healthy, shiny, strong hair',
    950,
    '200 ml',
    'A gentle herbal wash — no sulphates, no silicones. Strengthens the root, returns shine to length.',
    '/assets/herbal-shampoo.jpg',
    '/assets/root-collection.jpg',
    ARRAY['/assets/herbal-shampoo.jpg', '/assets/root-collection.jpg'],
    'hair',
    'HS-200ml',
    25,
    ARRAY['new-arrivals'],
    true,
    false,
    ARRAY['Hibiscus', 'Amla', 'Bhringraj', 'Neem', 'Coconut'],
    ARRAY['Strengthens from the root', 'Restores natural shine', 'Calms scalp', 'Free of sulphates and silicones'],
    ARRAY['Apply to wet hair.', 'Massage into the scalp.', 'Rinse thoroughly.'],
    ARRAY['Use 2–3 times a week.', 'Pair with a natural conditioner.', 'Air-dry where possible.'],
    '12 months unopened. 6 months from opening.'
  )
ON CONFLICT (slug) WHERE deleted_at IS NULL DO NOTHING;

-- 6. Seed default coupons (idempotent)
INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, start_date, end_date, max_uses, uses_count, is_active)
VALUES
  ('ROOT20', 'percentage', 20, 0, now(), now() + interval '365 days', 100, 0, true),
  ('ROOT10', 'percentage', 10, 0, now(), now() + interval '365 days', 250, 0, true),
  ('SINCERE500', 'fixed_amount', 500, 2000, now(), now() + interval '365 days', 100, 0, true)
ON CONFLICT (code) WHERE deleted_at IS NULL DO NOTHING;
