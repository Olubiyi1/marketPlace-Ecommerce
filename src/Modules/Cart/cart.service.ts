import cartRepository from "../../Repository/cart.repository.js";


class CartService {
  // Add product to cart
  async addToCart(userId: string, productId: string, quantity: number) {
    const cart = await cartRepository.addToCart(userId, productId, quantity);

    return cart;
  }

  // Find customer's cart
  async findCart(userId: string) {
    const cart = await cartRepository.findCart(userId);

    return cart;
  }

  // Update cart item quantity
  async updateCartItem(userId: string, productId: string, quantity: number) {
    const cartItem = await cartRepository.updateCartItems(
      userId,
      productId,
      quantity,
    );

    return cartItem;
  }

  // Remove cart item
  async removeCartItem(userId: string, productId: string) {
    const result = await cartRepository.removeCartItem(userId, productId);

    return result;
  }
}

export default new CartService();
