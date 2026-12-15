import cartRepository from "../../Repository/cart.repository.js";
import AppError from "../../ErrorHandlers/appError.js";
import productRepository from "../../Repository/product.repository.js";


class CartService {
  async viewCart(userId: string) {
    const cart = await cartRepository.viewCart(userId);
    if (!cart) {
      throw new AppError("You have no active cart", 404);
    }
    const items = cart.items.map((item)=>{
      const price = Number(item.product.price)

      // unit price
      return{
        id:item.id,
        product:item.product,
        quantity:item.quantity,
        subTotal: price * item.quantity
      }
    
    })
      // total sum
      const totalAmount = items.reduce((sum, item)=>{

        return  sum + item.subTotal
      },0)
    return {
      id:cart.id,
      items,
      totalAmount
    }
  }

  async addToCart(userId: string, productId: string, quantity: number) {
    // check if user has existing cart
    let custCart = await cartRepository.findCartByCustomerId(userId);
    // if it doesn't, create a new one
    if (!custCart) {
      custCart = await cartRepository.createCart(userId);
    }

    // check if product is available
    const productAvail = await productRepository.findProductById(productId);

    if (!productAvail) {
      throw new AppError("Product not found", 404);
    }

    if (!productAvail?.isAvailable || productAvail.quantity <= 0) {
      throw new AppError("Product is out of stock", 400);
    }

    // validate qty to be a number
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new AppError("Invalid quantity", 400);
    }

    // check qty over available qty
    if (quantity > productAvail.quantity) {
      throw new AppError("Insufficient stock", 400);
    }

    // check if product already added to avoid duplicate
    const existingItem = await cartRepository.findCartItem(
      custCart.id,
      productId,
    );

    // calculte new quantity

    let totalQuantity = quantity;

    if (existingItem) {
      totalQuantity = existingItem.quantity + quantity;
    }

    // check total qty against available stock

    if (totalQuantity > productAvail.quantity) {
      throw new AppError("Insufficient stock", 400);
    }
    // update existing item or create a new one
    if (existingItem) {
      return await cartRepository.updateCartItem(
        existingItem.id,
        totalQuantity,
      );
    }

    const newCart = await cartRepository.addToCart(
      custCart.id,
      productId,
      quantity,
    );

    return newCart;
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
}

export default new CartService;