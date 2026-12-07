-- Production-Ready Supabase PostgreSQL Database Schema
-- Project: Root - Nature Crafted Experience
-- Created: 2026-07-08

-- =========================================================================
-- 1. EXTENSIONS & SETUP
-- =========================================================================
-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create a common function to update the updated_at column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  new.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================================================================
-- 2. SCHEMAS & TABLES
-- =========================================================================

----------------------------------------------------------------------------
-- TABLE: Profiles (Users mapping)
----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email text UNIQUE NOT null,
  full_name text,
  avatar_url text,
  phone text,
  role text DEFAULT 'customer' NOT null CHECK (role IN ('customer', 'admin')),
  cart jsonb DEFAULT '[]'::jsonb NOT null,
  wishlist text[] DEFAULT '{}'::text[] NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

-- Index for fast user lookups and searches
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_deleted_at ON public.profiles(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: Addresses
----------------------------------------------------------------------------
CREATE TABLE public.addresses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT null,
  address_line1 text NOT null,
  address_line2 text,
  city text NOT null,
  state text NOT null,
  postal_code text NOT null,
  country text DEFAULT 'India' NOT null,
  phone text,
  is_default boolean DEFAULT false NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

-- Indexes for performance and soft deletes
CREATE INDEX idx_addresses_user_id ON public.addresses(user_id);
CREATE INDEX idx_addresses_is_default ON public.addresses(is_default) WHERE is_default = true;
CREATE INDEX idx_addresses_deleted_at ON public.addresses(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: Categories
----------------------------------------------------------------------------
CREATE TABLE public.categories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT null,
  slug text NOT null,
  description text,
  image_url text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

-- Soft delete-aware unique slug index
CREATE UNIQUE INDEX idx_categories_slug_unique ON public.categories(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_deleted_at ON public.categories(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: Products
----------------------------------------------------------------------------
CREATE TABLE public.products (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  slug text NOT null,
  name text NOT null,
  tagline text,
  price numeric(12, 2) NOT null CHECK (price >= 0),
  compare_at_price numeric(12, 2),
  sale_badge text,
  size text,
  short text,
  description text,
  image text,
  alt_image text,
  images text[] DEFAULT '{}'::text[] NOT null,
  category text DEFAULT 'face',
  sku text,
  stock integer DEFAULT 25 NOT null CHECK (stock >= 0),
  collections text[] DEFAULT '{}'::text[] NOT null,
  is_featured boolean DEFAULT false NOT null,
  is_trending boolean DEFAULT false NOT null,
  ingredients text[] DEFAULT '{}'::text[] NOT null,
  variants jsonb DEFAULT '[]'::jsonb NOT null,
  shelf_life text,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET null,
  benefits text[] DEFAULT '{}'::text[] NOT null,
  directions text[] DEFAULT '{}'::text[] NOT null,
  how_to_use text[] DEFAULT '{}'::text[] NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

-- Soft delete-aware unique slug index
CREATE UNIQUE INDEX idx_products_slug_unique ON public.products(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_category_id ON public.products(category_id);
CREATE INDEX idx_products_price ON public.products(price);
CREATE INDEX idx_products_deleted_at ON public.products(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: ProductImages
----------------------------------------------------------------------------
CREATE TABLE public.product_images (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  image_url text NOT null,
  alt_text text,
  display_order integer DEFAULT 0 NOT null CHECK (display_order >= 0),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE INDEX idx_product_images_product_id ON public.product_images(product_id);
CREATE INDEX idx_product_images_order ON public.product_images(product_id, display_order);

----------------------------------------------------------------------------
-- TABLE: ProductVariants
----------------------------------------------------------------------------
CREATE TABLE public.product_variants (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  name text NOT null,
  sku text NOT null,
  price numeric(12, 2) NOT null CHECK (price >= 0),
  compare_at_price numeric(12, 2),
  sale_badge text,
  size text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

CREATE UNIQUE INDEX idx_product_variants_sku_unique ON public.product_variants(sku) WHERE deleted_at IS NULL;
CREATE INDEX idx_product_variants_product_id ON public.product_variants(product_id);
CREATE INDEX idx_product_variants_deleted_at ON public.product_variants(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: Ingredients
----------------------------------------------------------------------------
CREATE TABLE public.ingredients (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT null,
  description text,
  benefits text[] DEFAULT '{}'::text[] NOT null,
  image_url text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE UNIQUE INDEX idx_ingredients_name_unique ON public.ingredients(name);

-- JUNCTION: Products <-> Ingredients
CREATE TABLE public.product_ingredients (
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  ingredient_id uuid REFERENCES public.ingredients(id) ON DELETE CASCADE NOT null,
  PRIMARY KEY (product_id, ingredient_id)
);

CREATE INDEX idx_product_ingredients_ingredient_id ON public.product_ingredients(ingredient_id);

----------------------------------------------------------------------------
-- TABLE: Coupons
----------------------------------------------------------------------------
CREATE TABLE public.coupons (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  code text NOT null,
  discount_type text NOT null CHECK (discount_type IN ('percentage', 'fixed_amount')),
  discount_value numeric(12, 2) NOT null CHECK (discount_value > 0),
  min_order_amount numeric(12, 2) DEFAULT 0.00 CHECK (min_order_amount >= 0),
  start_date timestamp with time zone NOT null,
  end_date timestamp with time zone NOT null,
  max_uses integer,
  uses_count integer DEFAULT 0 CHECK (uses_count >= 0),
  is_active boolean DEFAULT true NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone,
  CONSTRAINT chk_coupon_dates CHECK (end_date > start_date)
);

CREATE UNIQUE INDEX idx_coupons_code_unique ON public.coupons(code) WHERE deleted_at IS NULL;
CREATE INDEX idx_coupons_active ON public.coupons(is_active) WHERE is_active = true;
CREATE INDEX idx_coupons_deleted_at ON public.coupons(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: Orders
----------------------------------------------------------------------------
CREATE TABLE public.orders (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET null,
  email text NOT null,
  full_name text NOT null,
  address text NOT null,
  city text NOT null,
  state text NOT null,
  postal_code text NOT null,
  phone text,
  total_amount numeric(12, 2) NOT null CHECK (total_amount >= 0),
  subtotal numeric(12, 2),
  tax_amount numeric(12, 2),
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET null,
  coupon_code text,
  discount_amount numeric(12, 2) DEFAULT 0.00 CHECK (discount_amount >= 0),
  shipping_cost numeric(12, 2) DEFAULT 0.00 CHECK (shipping_cost >= 0),
  payment_method text DEFAULT 'cod',
  payment_status text DEFAULT 'pending',
  tracking_number text,
  carrier text,
  tracking_timeline jsonb DEFAULT '[]'::jsonb NOT null,
  return_reason text,
  return_details text,
  refund_status text DEFAULT 'none',
  refund_amount numeric(12, 2),
  status text DEFAULT 'pending' NOT null CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded')),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

CREATE INDEX idx_orders_user_id ON public.orders(user_id);
CREATE INDEX idx_orders_email ON public.orders(email);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_created_at ON public.orders(created_at);
CREATE INDEX idx_orders_deleted_at ON public.orders(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: OrderItems
----------------------------------------------------------------------------
CREATE TABLE public.order_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT null,
  product_slug text NOT null,
  product_id uuid REFERENCES public.products(id) ON DELETE SET null,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET null,
  qty integer NOT null CHECK (qty > 0),
  price numeric(12, 2) NOT null CHECK (price >= 0),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items(product_id);

----------------------------------------------------------------------------
-- TABLE: Payments
----------------------------------------------------------------------------
CREATE TABLE public.payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT null,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET null,
  payment_method text NOT null,
  payment_status text DEFAULT 'pending' NOT null CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  transaction_id text,
  amount numeric(12, 2) NOT null CHECK (amount >= 0),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE INDEX idx_payments_order_id ON public.payments(order_id);
CREATE INDEX idx_payments_user_id ON public.payments(user_id);
CREATE UNIQUE INDEX idx_payments_transaction_unique ON public.payments(transaction_id) WHERE transaction_id IS NOT NULL;

----------------------------------------------------------------------------
-- TABLE: Wishlist
----------------------------------------------------------------------------
CREATE TABLE public.wishlist (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT null,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  CONSTRAINT uq_user_product_wishlist UNIQUE (user_id, product_id)
);

CREATE INDEX idx_wishlist_user_id ON public.wishlist(user_id);

----------------------------------------------------------------------------
-- TABLE: Cart
----------------------------------------------------------------------------
CREATE TABLE public.cart (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT null,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  qty integer DEFAULT 1 NOT null CHECK (qty > 0),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  CONSTRAINT uq_user_product_variant_cart UNIQUE (user_id, product_id, variant_id)
);

CREATE INDEX idx_cart_user_id ON public.cart(user_id);

----------------------------------------------------------------------------
-- TABLE: Reviews
----------------------------------------------------------------------------
CREATE TABLE public.reviews (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET null,
  rating integer NOT null CHECK (rating >= 1 AND rating <= 5),
  title text,
  comment text,
  is_verified_buyer boolean DEFAULT false NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  deleted_at timestamp with time zone
);

CREATE INDEX idx_reviews_product_id ON public.reviews(product_id);
CREATE INDEX idx_reviews_rating ON public.reviews(rating);
CREATE INDEX idx_reviews_deleted_at ON public.reviews(deleted_at) WHERE deleted_at IS NULL;

----------------------------------------------------------------------------
-- TABLE: Inventory
----------------------------------------------------------------------------
CREATE TABLE public.inventory (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE NOT null,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity integer DEFAULT 0 NOT null CHECK (quantity >= 0),
  low_stock_threshold integer DEFAULT 5 NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE UNIQUE INDEX idx_inventory_product_variant ON public.inventory(product_id, variant_id);

----------------------------------------------------------------------------
-- TABLE: Newsletter
----------------------------------------------------------------------------
CREATE TABLE public.newsletter (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  email text UNIQUE NOT null,
  is_subscribed boolean DEFAULT true NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE INDEX idx_newsletter_subscribed ON public.newsletter(is_subscribed) WHERE is_subscribed = true;

----------------------------------------------------------------------------
-- TABLE: ContactMessages
----------------------------------------------------------------------------
CREATE TABLE public.contact_messages (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT null,
  email text NOT null,
  subject text,
  message text NOT null,
  is_read boolean DEFAULT false NOT null,
  reply_text text,
  replied_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

CREATE INDEX idx_contact_messages_email ON public.contact_messages(email);
CREATE INDEX idx_contact_messages_is_read ON public.contact_messages(is_read) WHERE is_read = false;

----------------------------------------------------------------------------
-- TABLE: HomepageContent
----------------------------------------------------------------------------
CREATE TABLE public.homepage_content (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  key text UNIQUE NOT null,
  content jsonb NOT null,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT null
);

-- =========================================================================
-- 3. TRIGGERS FOR UPDATED_AT COLUMNS
-- =========================================================================
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON public.addresses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_product_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_ingredients_updated_at BEFORE UPDATE ON public.ingredients FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_cart_updated_at BEFORE UPDATE ON public.cart FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON public.inventory FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_newsletter_updated_at BEFORE UPDATE ON public.newsletter FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_homepage_content_updated_at BEFORE UPDATE ON public.homepage_content FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================================================
-- 4. ROW LEVEL SECURITY (RLS) & POLICIES
-- =========================================================================

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_content ENABLE ROW LEVEL SECURITY;

-- Helper function to check if the current user is an admin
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

----------------------------------------------------------------------------
-- POLICIES: profiles
----------------------------------------------------------------------------
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

----------------------------------------------------------------------------
-- POLICIES: addresses
----------------------------------------------------------------------------
CREATE POLICY "Users can view their own addresses" ON public.addresses
  FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can insert their own addresses" ON public.addresses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own addresses" ON public.addresses
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete (soft or hard) their own addresses" ON public.addresses
  FOR UPDATE USING (auth.uid() = user_id); -- For soft deleting via setting deleted_at

CREATE POLICY "Admins have full access to addresses" ON public.addresses
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: products, categories, product_images, product_variants, ingredients, product_ingredients
----------------------------------------------------------------------------
CREATE POLICY "Anyone can view active categories" ON public.categories
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Anyone can view active products" ON public.products
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Anyone can view product images" ON public.product_images
  FOR SELECT USING (true);

CREATE POLICY "Anyone can view active product variants" ON public.product_variants
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Anyone can view ingredients" ON public.ingredients
  FOR SELECT USING (true);

CREATE POLICY "Anyone can view product ingredient mappings" ON public.product_ingredients
  FOR SELECT USING (true);

-- Admin policies for product-catalog tables
CREATE POLICY "Admins have full access to categories" ON public.categories FOR ALL USING (public.is_admin());
CREATE POLICY "Admins have full access to products" ON public.products FOR ALL USING (public.is_admin());
CREATE POLICY "Admins have full access to product_images" ON public.product_images FOR ALL USING (public.is_admin());
CREATE POLICY "Admins have full access to product_variants" ON public.product_variants FOR ALL USING (public.is_admin());
CREATE POLICY "Admins have full access to ingredients" ON public.ingredients FOR ALL USING (public.is_admin());
CREATE POLICY "Admins have full access to product_ingredients" ON public.product_ingredients FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: coupons
----------------------------------------------------------------------------
CREATE POLICY "Anyone can view active coupons" ON public.coupons
  FOR SELECT USING (is_active = true AND deleted_at IS NULL AND start_date <= now() AND end_date >= now());

CREATE POLICY "Admins have full access to coupons" ON public.coupons
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: orders & order_items
----------------------------------------------------------------------------
CREATE POLICY "Users can view their own orders" ON public.orders
  FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can create their own orders" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id OR auth.uid() IS NULL); -- Allow guest orders

CREATE POLICY "Users can update own orders for cancel or return" ON public.orders
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to orders" ON public.orders
  FOR ALL USING (public.is_admin());

CREATE POLICY "Users can view their own order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id AND (orders.user_id = auth.uid() OR orders.email = auth.jwt()->>'email')
    )
  );

CREATE POLICY "Users can create order items" ON public.order_items
  FOR INSERT WITH CHECK (true); -- Governed by parent order validation

CREATE POLICY "Admins have full access to order items" ON public.order_items
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: payments
----------------------------------------------------------------------------
CREATE POLICY "Users can view their own payments" ON public.payments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert payments for their orders" ON public.payments
  FOR INSERT WITH CHECK (auth.uid() = user_id OR auth.uid() IS NULL);

CREATE POLICY "Admins have full access to payments" ON public.payments
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: wishlist
----------------------------------------------------------------------------
CREATE POLICY "Users can manage their own wishlist" ON public.wishlist
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

----------------------------------------------------------------------------
-- POLICIES: cart
----------------------------------------------------------------------------
CREATE POLICY "Users can manage their own cart" ON public.cart
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

----------------------------------------------------------------------------
-- POLICIES: reviews
----------------------------------------------------------------------------
CREATE POLICY "Anyone can view active reviews" ON public.reviews
  FOR SELECT USING (deleted_at IS NULL);

CREATE POLICY "Authenticated users can create reviews" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews" ON public.reviews
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to reviews" ON public.reviews
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: inventory
----------------------------------------------------------------------------
CREATE POLICY "Anyone can view inventory stock levels" ON public.inventory
  FOR SELECT USING (true);

CREATE POLICY "Admins have full access to inventory" ON public.inventory
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: newsletter & contact_messages
----------------------------------------------------------------------------
CREATE POLICY "Anyone can subscribe to the newsletter" ON public.newsletter
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view/update their own subscription" ON public.newsletter
  FOR ALL USING (email = auth.jwt()->>'email');

CREATE POLICY "Anyone can submit contact messages" ON public.contact_messages
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins have full access to newsletter subscriptions" ON public.newsletter
  FOR ALL USING (public.is_admin());

CREATE POLICY "Admins have full access to contact messages" ON public.contact_messages
  FOR ALL USING (public.is_admin());

----------------------------------------------------------------------------
-- POLICIES: homepage_content
----------------------------------------------------------------------------
CREATE POLICY "Anyone can view homepage content" ON public.homepage_content
  FOR SELECT USING (true);

CREATE POLICY "Admins have full access to homepage content" ON public.homepage_content
  FOR ALL USING (public.is_admin());


-- =========================================================================
-- 5. AUTOMATIC SYNC FROM AUTH.USERS TO PUBLIC.PROFILES (TRIGGER)
-- =========================================================================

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

-- Create the trigger on auth.users (runs in auth context)
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
