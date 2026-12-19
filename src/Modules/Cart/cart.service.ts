import cartRepository from "../../Repository/cart.repository.js";
import AppError from "../../ErrorHandlers/appError.js";
import productRepository from "../../Repository/product.repository.js";

class CartService {
  async viewCart(userId: string) {
    const cart = await cartRepository.viewCart(userId);
    if (!cart) {
      throw new AppError("You have no active cart", 404);
    }
    if (cart.items.length === 0) {
      throw new AppError("Cart is empty", 400);
    }

    const items = cart.items.map((item) => {
      const price = Number(item.product.price);

      // unit price
      return {
        id: item.id,
        product: item.product,
        quantity: item.quantity,
        subTotal: price * item.quantity,
      };
    });
    // total sum
    const totalAmount = items.reduce((sum, item) => {
      return sum + item.subTotal;
    }, 0);
    return {
      id: cart.id,
      items,
      totalAmount,
    };
  }

  async addToCart(
    custId: string,
    items: { productId: string; quantity: number }[],
  ) {
    // Check if customer has an existing cart
    let custCart = await cartRepository.findCartByCustomerId(custId);

    // Create cart if one doesn't exist
    if (!custCart) {
      custCart = await cartRepository.createCart(custId);
    }

    // Process each product
    for (const item of items) {
      const { productId, quantity } = item;

      // Check if product exists
      const productAvail = await productRepository.findProductById(productId);

      if (!productAvail) {
        throw new AppError(`Product ${productId} not found`, 404);
      }

      // Check availability
      if (!productAvail.isAvailable || productAvail.quantity <= 0) {
        throw new AppError(`${productAvail.name} is out of stock`, 400);
      }

      // Validate quantity
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new AppError("Invalid quantity", 400);
      }

      // Check requested quantity against available stock
      if (quantity > productAvail.quantity) {
        throw new AppError(`Insufficient stock for ${productAvail.name}`, 400);
      }

      // Check if product already exists in cart
      const existingItem = await cartRepository.findCartItem(
        custCart.id,
        productId,
      );

      // Calculate total quantity
      let totalQuantity = quantity;

      if (existingItem) {
        totalQuantity = existingItem.quantity + quantity;
      }

      // Validate combined quantity
      if (totalQuantity > productAvail.quantity) {
        throw new AppError(`Insufficient stock for ${productAvail.name}`, 400);
      }

      // Update existing item or create a new one
      if (existingItem) {
        await cartRepository.updateCartItem(existingItem.id, totalQuantity);
      } else {
        await cartRepository.addToCart(custCart.id, productId, quantity);
      }
    }

    // Return updated cart
    return await cartRepository.viewCart(custId);
  }

  async updateCartItem(userId: string, cartItemId: string, quantity: number) {
    const custCart = await this.viewCart(userId);
    const item = custCart.items.find((cartItem) => {
      return cartItem.id === cartItemId;
    });
    if (!item) {
      throw new AppError("Cart item not found", 404);
    }
    // Validate quantity
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new AppError("Invalid quantity", 400);
    }

    // Check product availability
    if (!item.product.isAvailable || item.product.quantity <= 0) {
      throw new AppError("Product is out of stock", 400);
    }

    // Check available stock
    if (quantity > item.product.quantity) {
      throw new AppError("Insufficient stock", 400);
    }

    // Update cart item
    return await cartRepository.updateCartItem(cartItemId, quantity);
  }

  async deleteCartItem(userId: string, cartItemId: string) {
    const custCart = await this.viewCart(userId);
    const item = custCart.items.find((cartItem) => {
      return cartItem.id === cartItemId;
    });
    if (!item) {
      throw new AppError("Cart item not found", 404);
    }

    const removedItem = await cartRepository.removeCartItem(item.id);

    return removedItem;
  }

  async clearcart(cartId: string) {
    return await cartRepository.clearCart(cartId);
  }
}

export default new CartService();
