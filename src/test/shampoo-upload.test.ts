// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { productRepository } from "@/repositories/productRepository";
import { processMultipleImageFiles } from "@/lib/imageUtils";
import { Product } from "@/types";

describe("Herbal Shampoo Image Upload & Formulation Persistence", () => {
  it("should successfully process and accept various image formats including .jfif and .webp", async () => {
    // Create mock File objects for various formats that users upload
    const jfifFile = new File(["mock-jfif-binary-data"], "herbal-shampoo-bottle.jfif", {
      type: "image/jpeg",
    });
    const pngFile = new File(["mock-png-binary-data"], "shampoo-ingredients.png", {
      type: "image/png",
    });
    const webpFile = new File(["mock-webp-binary-data"], "shampoo-texture.webp", {
      type: "image/webp",
    });

    const processed = await processMultipleImageFiles([jfifFile, pngFile, webpFile]);
    expect(processed).toBeDefined();
    // In jsdom environment, fallback data URLs are returned without crashing
    expect(processed.length).toBe(3);
    processed.forEach((url) => {
      expect(url.startsWith("data:")).toBe(true);
    });
  });

  it("should update existing Herbal Shampoo with new images without error", async () => {
    const existing = await productRepository.getProductBySlug("herbal-shampoo");
    expect(existing).toBeDefined();

    const newShampooImages = [
      "data:image/webp;base64,herbalShampooBottleCover",
      "data:image/webp;base64,herbalShampooLather",
      "data:image/webp;base64,herbalShampooIngredients",
    ];

    const updated = await productRepository.updateProduct("herbal-shampoo", {
      image: newShampooImages[0],
      altImage: newShampooImages[1],
      images: newShampooImages,
    });

    expect(updated).toBeDefined();
    expect(updated.slug).toBe("herbal-shampoo");
    expect(updated.image).toBe("data:image/webp;base64,herbalShampooBottleCover");
    expect(updated.altImage).toBe("data:image/webp;base64,herbalShampooLather");
    expect(updated.images).toEqual(newShampooImages);

    // Verify persisted
    const fetched = await productRepository.getProductBySlug("herbal-shampoo");
    expect(fetched?.image).toBe(newShampooImages[0]);
    expect(fetched?.images).toEqual(newShampooImages);
  });

  it("should automatically disambiguate slug if user adds a new formulation with the same name/slug", async () => {
    const duplicateShampoo: Product = {
      slug: "herbal-shampoo",
      name: "Herbal Shampoo Special Edition",
      tagline: "Enriched with Hibiscus & Bhringraj",
      price: 1100,
      size: "250 ml",
      image: "data:image/webp;base64,specialEditionShampoo",
      images: ["data:image/webp;base64,specialEditionShampoo"],
      short: "Special edition herbal wash formulation",
      benefits: ["Intense hair fall defense", "Scalp hydration"],
      ingredients: ["Bhringraj", "Hibiscus", "Amla"],
      directions: ["Massage into wet scalp"],
      howToUse: ["Use 3 times weekly"],
      shelfLife: "12 months",
      category: "hair",
      sku: "HSSE-250",
      stock: 50,
      isFeatured: true,
      isTrending: true,
      collections: ["new-arrivals"],
      variants: [],
    };

    // Creating with existing slug "herbal-shampoo" must not crash, but auto-create herbal-shampoo-2
    const created = await productRepository.createProduct(duplicateShampoo);
    expect(created).toBeDefined();
    expect(created.slug).toBe("herbal-shampoo-2");
    expect(created.name).toBe("Herbal Shampoo Special Edition");

    // Fetch both to verify both exist independently
    const original = await productRepository.getProductBySlug("herbal-shampoo");
    const newEdition = await productRepository.getProductBySlug("herbal-shampoo-2");

    expect(original).toBeDefined();
    expect(newEdition).toBeDefined();
    expect(original?.slug).toBe("herbal-shampoo");
    expect(newEdition?.slug).toBe("herbal-shampoo-2");
  });
});
