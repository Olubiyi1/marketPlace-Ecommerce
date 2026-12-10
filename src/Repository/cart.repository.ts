import prisma from "../lib/prisma.js";

class CartRepository {
    
  async addToCart(userId: string, productId: string, quantity: number) {
    const cart = await prisma.cart.findUnique({
      where: {
        customerId: userId,
      },
    });

    let userCart = cart;

    if (!userCart) {
      userCart = await prisma.cart.create({
        data: {
          customerId: userId,
        },
      });
    }

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: userCart.id,
          productId,
        },
      },
    });

    if (existingItem) {
      return await prisma.cartItem.update({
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

    return await prisma.cartItem.create({
      data: {
        cartId: userCart.id,
        productId,
        quantity,
      },
    });
  }

  async findCart(userId: string) {
    return await prisma.cart.findUnique({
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
  }

  async updateCartItems(userId: string, productId: string, quantity: number) {
    const cart = await prisma.cart.findUnique({
      where: {
        customerId: userId,
      },
    });

    const cartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart!.id,
          productId,
        },
      },
    });

    return await prisma.cartItem.update({
      where: {
        id: cartItem!.id,
      },
      data: {
        quantity,
      },
    });
  }

  async removeCartItem(userId: string, productId: string) {
    return await prisma.$transaction(async (tx) => {
      // Find customer's cart
      const cart = await tx.cart.findUnique({
        where: {
          customerId: userId,
        },
      });

      // Find the specific cart item
      const cartItem = await tx.cartItem.findUnique({
        where: {
          cartId_productId: {
            cartId: cart!.id,
            productId,
          },
        },
      });

      // Delete the cart item
      const deletedItem = await tx.cartItem.delete({
        where: {
          id: cartItem!.id,
        },
      });

      // Check if other items remain
      const remainingItems = await tx.cartItem.count({
        where: {
          cartId: cart!.id,
        },
      });

      // Delete cart if empty
      if (remainingItems === 0) {
        await tx.cart.delete({
          where: {
            id: cart!.id,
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

export default new CartRepository();
