import { supabase } from "@/lib/supabase";
import { products as localProducts, Product } from "@/data/products";
import { DatabaseError } from "@/lib/exceptions";

// Fallback Local Storage Key
const LOCAL_PRODUCTS_KEY = "root_local_products_v1";

// Helper to enrich static products with Variants, SKU, Stock, Images, Collections, isFeatured, isTrending
function enrichProducts(baseProducts: Product[]): Product[] {
  return baseProducts.map((p) => {
    const slug = p.slug;
    const enriched: Product = {
      ...p,
      sku:
        p.sku ||
        `${slug
          .split("-")
          .map((w: string) => w[0].toUpperCase())
          .join("")}-${p.size.replace(/\s+/g, "")}`,
      stock: p.stock !== undefined ? p.stock : 25,
      images: p.images || [p.image, p.altImage || p.image].filter(Boolean),
      collections:
        p.collections ||
        (slug.includes("glow") ? ["bestsellers", "glow-series"] : ["new-arrivals"]),
      isFeatured: p.isFeatured !== undefined ? p.isFeatured : slug === "glow-drops",
      isTrending: p.isTrending !== undefined ? p.isTrending : slug === "glow-face-pack",
      variants: p.variants || [
        {
          id: `${slug}-var-1`,
          name: p.size,
          sku: `${slug
            .split("-")
            .map((w: string) => w[0].toUpperCase())
            .join("")}-${p.size.replace(/\s+/g, "")}`,
          price: p.price,
          stock: p.stock !== undefined ? p.stock : 15,
        },
        {
          id: `${slug}-var-2`,
          name: p.size.includes("ml")
            ? `${parseInt(p.size) * 2} ml`
            : p.size.includes("g")
              ? `${parseInt(p.size) * 2} g`
              : "Large Size",
          sku: `${slug
            .split("-")
            .map((w: string) => w[0].toUpperCase())
            .join("")}-${p.size.replace(/\s+/g, "")}-LG`,
          price: Math.round(p.price * 1.8),
          stock: 10,
        },
      ],
    };
    return enriched;
  });
}

let runtimeProductsCache: Product[] | null = null;

// Initialize Local Products list from LocalStorage or Fallback Static List
function getStoredProducts(): Product[] {
  if (runtimeProductsCache && runtimeProductsCache.length > 0) {
    return [...runtimeProductsCache];
  }
  if (typeof window === "undefined") {
    const enriched = enrichProducts(localProducts);
    runtimeProductsCache = enriched;
    return [...enriched];
  }
  const stored = localStorage.getItem(LOCAL_PRODUCTS_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        runtimeProductsCache = parsed;
        return [...parsed];
      }
    } catch (e) {
      console.error("Failed to parse stored products, falling back", e);
    }
  }
  const enriched = enrichProducts(localProducts);
  runtimeProductsCache = enriched;
  try {
    localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(enriched));
  } catch (err) {
    console.warn("[Product Repository] Initial cache write warning:", err);
  }
  return [...enriched];
}

function saveStoredProducts(productsList: Product[]) {
  runtimeProductsCache = [...productsList];
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(productsList));
  } catch (err) {
    console.warn("[Product Repository] LocalStorage write quota reached, optimizing payload:", err);
    try {
      // Lighten stored products by capping images array to max 4 images per product
      const lightened = productsList.map((p) => ({
        ...p,
        images: (p.images || (p.image ? [p.image] : [])).slice(0, 4),
      }));
      localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(lightened));
    } catch (e2) {
      console.error(
        "[Product Repository] LocalStorage full; keeping product catalog safely in memory:",
        e2,
      );
    }
  }
}

export const productRepository = {
  // Read all products
  async getAllProducts(): Promise<Product[]> {
    try {
      const { data, error } = await supabase.from("products").select("*");

      if (error) {
        throw new DatabaseError("Failed to fetch products from Supabase", error);
      }

      if (data && data.length > 0) {
        // Map Supabase data if it exists, otherwise fall back
        return data as Product[];
      }

      return getStoredProducts();
    } catch (error) {
      console.warn(
        "[Product Repository]: Gracefully falling back to persistent local catalog after database error/missing table:",
        error,
      );
      return getStoredProducts();
    }
  },

  // Read single product by slug
  async getProductBySlug(slug: string): Promise<Product | null> {
    try {
      const { data, error } = await supabase.from("products").select("*").eq("slug", slug).single();

      if (error) {
        throw new DatabaseError(`Failed to fetch product with slug: ${slug}`, error);
      }

      if (data && (data as Product).slug) {
        return data as Product;
      }

      const localList = getStoredProducts();
      return localList.find((p) => p.slug === slug) || null;
    } catch (error) {
      console.warn(
        `[Product Repository]: Gracefully falling back to persistent local search for slug "${slug}":`,
        error,
      );
      const localList = getStoredProducts();
      return localList.find((p) => p.slug === slug) || null;
    }
  },

  // CRUD: Create Product
  async createProduct(product: Product): Promise<Product> {
    const localList = getStoredProducts();

    // Auto-disambiguate slug if it already exists (e.g. adding another "herbal-shampoo")
    let uniqueSlug = product.slug;
    let counter = 2;
    while (localList.some((p) => p.slug === uniqueSlug)) {
      uniqueSlug = `${product.slug}-${counter}`;
      counter++;
    }

    const newProduct: Product = {
      ...product,
      slug: uniqueSlug,
      image: product.image || (product.images && product.images[0]) || "",
      images:
        product.images && product.images.length > 0
          ? product.images
          : [product.image].filter(Boolean),
      collections: product.collections || [],
      variants: product.variants || [],
    };

    try {
      const { data, error } = await supabase.from("products").insert(newProduct).select().single();
      if (error) {
        console.warn("[Product Repository] Supabase insert note:", error);
      }

      const updatedList = [...localList.filter((p) => p.slug !== newProduct.slug), newProduct];
      saveStoredProducts(updatedList);

      return data ? (data as Product) : newProduct;
    } catch (error) {
      console.warn("[Product Repository] Create DB failed, persisting locally:", error);
      const updatedList = [...localList.filter((p) => p.slug !== newProduct.slug), newProduct];
      saveStoredProducts(updatedList);
      return newProduct;
    }
  },

  // CRUD: Update Product
  async updateProduct(slug: string, updatedFields: Partial<Product>): Promise<Product> {
    try {
      const { data, error } = await supabase
        .from("products")
        .update(updatedFields)
        .eq("slug", slug)
        .select()
        .single();

      if (error) {
        console.warn("[Product Repository] Supabase update note:", error);
      }

      const localList = getStoredProducts();
      const idx = localList.findIndex((p) => p.slug === slug);
      if (idx === -1) {
        const fallbackProduct: Product = {
          ...(updatedFields as Product),
          slug,
        };
        saveStoredProducts([...localList, fallbackProduct]);
        return fallbackProduct;
      }

      const mergedProduct = { ...localList[idx], ...updatedFields };
      localList[idx] = mergedProduct;
      saveStoredProducts(localList);

      return data ? (data as Product) : mergedProduct;
    } catch (error) {
      console.warn("[Product Repository] Update DB failed, saving changes locally:", error);
      const localList = getStoredProducts();
      const idx = localList.findIndex((p) => p.slug === slug);
      if (idx === -1) {
        const fallbackProduct: Product = {
          ...(updatedFields as Product),
          slug,
        };
        saveStoredProducts([...localList, fallbackProduct]);
        return fallbackProduct;
      }
      const mergedProduct = { ...localList[idx], ...updatedFields };
      localList[idx] = mergedProduct;
      saveStoredProducts(localList);
      return mergedProduct;
    }
  },

  // CRUD: Delete Product
  async deleteProduct(slug: string): Promise<boolean> {
    try {
      const { error } = await supabase.from("products").delete().eq("slug", slug);
      if (error) {
        throw new DatabaseError("Failed to delete product from database", error);
      }

      const localList = getStoredProducts();
      const filtered = localList.filter((p) => p.slug !== slug);
      saveStoredProducts(filtered);
      return true;
    } catch (error) {
      console.warn("[Product Repository] Delete DB failed, removing locally:", error);
      const localList = getStoredProducts();
      const filtered = localList.filter((p) => p.slug !== slug);
      saveStoredProducts(filtered);
      return true;
    }
  },

  // Advanced Querying with Search, Sort, Filter, Pagination
  async getQueriedProducts(options: {
    search?: string;
    category?: string;
    collection?: string;
    sort?: "price-asc" | "price-desc" | "name-asc" | "name-desc" | "newest";
    page?: number;
    limit?: number;
    featuredOnly?: boolean;
    trendingOnly?: boolean;
  }): Promise<{ products: Product[]; total: number; pages: number }> {
    const allProducts = await this.getAllProducts();
    let filtered = [...allProducts];

    // Search filter (name, tagline, short, ingredients)
    if (options.search) {
      const q = options.search.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.short.toLowerCase().includes(q) ||
          p.ingredients.some((ing) => ing.toLowerCase().includes(q)),
      );
    }

    // Category filter
    if (options.category && options.category !== "all") {
      filtered = filtered.filter(
        (p) => p.category.toLowerCase() === options.category?.toLowerCase(),
      );
    }

    // Collection filter
    if (options.collection && options.collection !== "all") {
      filtered = filtered.filter((p) =>
        p.collections?.some((c) => c.toLowerCase() === options.collection?.toLowerCase()),
      );
    }

    // Featured/Trending filters
    if (options.featuredOnly) {
      filtered = filtered.filter((p) => p.isFeatured);
    }
    if (options.trendingOnly) {
      filtered = filtered.filter((p) => p.isTrending);
    }

    // Sorting
    if (options.sort) {
      switch (options.sort) {
        case "price-asc":
          filtered.sort((a, b) => a.price - b.price);
          break;
        case "price-desc":
          filtered.sort((a, b) => b.price - a.price);
          break;
        case "name-asc":
          filtered.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case "name-desc":
          filtered.sort((a, b) => b.name.localeCompare(a.name));
          break;
        case "newest":
          // Since we might not have a createdAt on products, we can use their relative position
          // or fallback to alphabetical or defaults
          break;
      }
    }

    const total = filtered.length;
    const limit = options.limit || 12;
    const page = options.page || 1;
    const pages = Math.ceil(total / limit);
    const startIdx = (page - 1) * limit;
    const paginatedProducts = filtered.slice(startIdx, startIdx + limit);

    return {
      products: paginatedProducts,
      total,
      pages,
    };
  },

  // Get Related Products (sharing category or collections, excluding current)
  async getRelatedProducts(productSlug: string, limit = 4): Promise<Product[]> {
    const all = await this.getAllProducts();
    const target = all.find((p) => p.slug === productSlug);
    if (!target) return all.slice(0, limit);

    // Filter out current product
    const otherProducts = all.filter((p) => p.slug !== productSlug);

    // Calculate score based on shared categories and collections
    const scored = otherProducts.map((p) => {
      let score = 0;
      if (p.category === target.category) score += 3;

      const sharedCollections = p.collections?.filter((c) => target.collections?.includes(c)) || [];
      score += sharedCollections.length * 2;

      return { product: p, score };
    });

    // Sort by score descending and return top matches
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((s) => s.product);
  },
};

export default productRepository;
