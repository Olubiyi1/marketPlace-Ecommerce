import prisma from "../lib/prisma.js";
import AppError from "../ErrorHandlers/appError.js";

class CartRepository {
  async addToCart(userId: string, productId: string, quantity: number) {
    const result = await prisma.$transaction(async (tx) => {
      // Validate quantity
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new AppError("Invalid quantity", 400);
      }

      // Find product
      const product = await tx.product.findUnique({
        where: {
          id: productId,
        },
      });

      if (!product) {
        throw new AppError("Product not found", 404);
      }

      if (!product.isAvailable) {
        throw new AppError("Product is not available", 400);
      }

      // Find customer's cart
      const cart = await tx.cart.findUnique({
        where: {
          customerId: userId,
        },
      });

      // Create cart if it doesn't exist
      let userCart = cart;

      if (!userCart) {
        userCart = await tx.cart.create({
          data: {
            customerId: userId,
          },
        });
      }

      // Find existing cart item
      const existingItem = await tx.cartItem.findUnique({
        where: {
          cartId_productId: {
            cartId: userCart.id,
            productId,
          },
        },
      });

      // Check available stock
      let currentQuantity = 0;

      if (existingItem) {
        currentQuantity = existingItem.quantity;
      }

      const newTotal = currentQuantity + quantity;

      if (newTotal > product.quantity) {
        throw new AppError("Not enough stock available", 400);
      }

      // Update existing cart item
      if (existingItem) {
        return await tx.cartItem.update({
          where: {
            id: existingItem.id,
          },
          data: {
            quantity: {
              increment: quantity,
            },
          },
        });
      }

      // Create new cart item
      return await tx.cartItem.create({
        data: {
          cartId: userCart.id,
          productId,
          quantity,
        },
      });
    });

    return result;
  }

  async findCart(userId: string) {
    const cart = await prisma.cart.findUnique({
      where: {
        customerId: userId,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart) {
      throw new AppError("Cart not found", 404);
    }

    return cart;
  }

  // update cart item
  async updateCartItems(userId: string, productId: string, quantity: number) {
    // find cart
    const cart = await prisma.cart.findUnique({
      where: {
        id: userId,
      },
    });
    if (!cart) {
      throw new AppError("Cart not found", 404);
    }

    // find product in cart
    const cartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });
    if (!cartItem) {
      throw new AppError("Cart item not found", 404);
    }

    // validate quantity
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new AppError("Invalid quantity", 400);
    }

    // find product
    const product = await prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!product || !product.isAvailable) {
      throw new AppError("Product is not available", 400);
    }

    // check stock
    if (quantity > product.quantity) {
      throw new AppError("Not enough quantity", 400);
    }

    // update cart item

    return await prisma.cartItem.update({
      where: {
        id: cartItem.id,
      },
      data: {
        quantity,
      },
    });
  }

  async removeCartItem(userId: string, productId: string) {
    return await prisma.$transaction(async (tx) => {
      //Find customer's cart
      const cart = await tx.cart.findUnique({
        where: {
          customerId: userId,
        },
      });

      if (!cart) {
        throw new AppError("Cart not found", 404);
      }

      // Find the specific cart item
      const cartItem = await tx.cartItem.findUnique({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId,
          },
        },
      });

      if (!cartItem) {
        throw new AppError("Cart item not found", 404);
      }

      //Delete the cart item
      const deletedItem = await tx.cartItem.delete({
        where: {
          id: cartItem.id,
        },
      });

      //Check if other items remain
      const remainingItems = await tx.cartItem.count({
        where: {
          cartId: cart.id,
        },
      });

      // Delete cart if empty
      if (remainingItems === 0) {
        await tx.cart.delete({
          where: {
            id: cart.id,
          },
        });
      }

      return {
        deletedItem,
        cartDeleted: remainingItems === 0,
      };
    });
  }
}

