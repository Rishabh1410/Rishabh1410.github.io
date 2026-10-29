import { productRepository } from "@/repositories/productRepository";
import { orderRepository } from "@/repositories/orderRepository";
import { Product, Order, OrderItem, CartItem } from "@/types";
import { showToast } from "@/lib/toast";
import { handleError } from "@/lib/exceptions";

export const shopService = {
  async getProducts(): Promise<Product[]> {
    try {
      return await productRepository.getAllProducts();
    } catch (error) {
      handleError(error, "Unable to load products. Please check your connection.");
      return [];
    }
  },

  async getProduct(slug: string): Promise<Product | null> {
    try {
      return await productRepository.getProductBySlug(slug);
    } catch (error) {
      handleError(error, `Unable to load details for product: ${slug}`);
      return null;
    }
  },

  // Advanced query matching (search, filter, sort, paginate)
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
    try {
      return await productRepository.getQueriedProducts(options);
    } catch (error) {
      handleError(error, "Unable to perform queried catalog search.");
      return { products: [], total: 0, pages: 0 };
    }
  },

  // Related products
  async getRelatedProducts(productSlug: string, limit = 4): Promise<Product[]> {
    try {
      return await productRepository.getRelatedProducts(productSlug, limit);
    } catch (error) {
      console.warn("[Shop Service] Related products retrieval failed:", error);
      return [];
    }
  },

  // Product CRUD
  async createProduct(product: Product): Promise<Product | null> {
    const toastId = showToast.loading("Creating product...", "Adding item to collection");
    try {
      const result = await productRepository.createProduct(product);
      showToast.dismiss(toastId);
      showToast.success("Success", `Product "${product.name}" created successfully.`);
      return result;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to create product.");
      return null;
    }
  },

  async updateProduct(slug: string, updatedFields: Partial<Product>): Promise<Product | null> {
    const toastId = showToast.loading("Updating product...", "Saving your changes");
    try {
      const result = await productRepository.updateProduct(slug, updatedFields);
      showToast.dismiss(toastId);
      showToast.success("Success", `Product updated successfully.`);
      return result;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to update product.");
      return null;
    }
  },

  async deleteProduct(slug: string): Promise<boolean> {
    const toastId = showToast.loading("Deleting product...", "Removing item from collection");
    try {
      const success = await productRepository.deleteProduct(slug);
      showToast.dismiss(toastId);
      if (success) {
        showToast.success("Deleted", "Product has been deleted successfully.");
      }
      return success;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to delete product.");
      return false;
    }
  },

  calculateCartTotal(items: CartItem[]): number {
    return items.reduce((total, item) => total + item.product.price * item.qty, 0);
  },

  async placeOrder(
    checkoutDetails: {
      email: string;
      fullName: string;
      address: string;
      city: string;
      postalCode: string;
      phone: string;
      userId?: string;
    },
    cartItems: CartItem[],
  ): Promise<Order | null> {
    const toastId = showToast.loading("Placing your order...", "Please do not close this window");

    try {
      if (cartItems.length === 0) {
        throw new Error("Your cart is empty.");
      }

      const totalAmount = this.calculateCartTotal(cartItems);

      const orderData: Omit<Order, "id" | "createdAt" | "status"> = {
        userId: checkoutDetails.userId,
        email: checkoutDetails.email,
        fullName: checkoutDetails.fullName,
        address: checkoutDetails.address,
        city: checkoutDetails.city,
        postalCode: checkoutDetails.postalCode,
        phone: checkoutDetails.phone,
        totalAmount,
      };

      const orderItems: OrderItem[] = cartItems.map((item) => ({
        productSlug: item.productSlug,
        qty: item.qty,
        price: item.product.price,
      }));

      const finalOrder = await orderRepository.createOrder(orderData, orderItems);

      showToast.dismiss(toastId);
      showToast.success("Order Placed Successfully!", `Order ID: ${finalOrder.id.slice(0, 8)}`);
      return finalOrder;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to place order. Please try again.");
      return null;
    }
  },

  async getOrderHistory(userId: string): Promise<Order[]> {
    try {
      return await orderRepository.getOrdersByUserId(userId);
    } catch (error) {
      handleError(error, "Failed to retrieve order history.");
      return [];
    }
  },
};

export default shopService;
