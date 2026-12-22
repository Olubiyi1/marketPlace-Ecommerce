import prisma from "../lib/prisma.js";

class CartRepository {
  async findCartByCustomerId(customerId: string) {
    return prisma.cart.findUnique({
      where: {
        customerId,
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
  async viewCart(customerId: string) {
    return await prisma.cart.findUnique({
      where: {
        customerId,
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
  async createCart(customerId: string) {
    return prisma.cart.create({
      data: {
        customerId,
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
  async findCartItem(cartId: string, productId: string) {
    return prisma.cartItem.findFirst({
      where: {
        cartId,
        productId,
      },
    });
  }

  async addToCart(cartId: string, productId: string, quantity: number) {
    return prisma.cartItem.create({
      data: {
        cartId,
        productId,
        quantity,
      },
      include: {
        product: true,
      },
    });
  }

  async updateCartItem(cartItemId: string, quantity: number) {
    return prisma.cartItem.update({
      where: {
        id: cartItemId,
      },
      data: {
        quantity,
      },
      include: {
        product: true,
      },
    });
  }

  async removeCartItem(cartItemId: string) {
    return prisma.cartItem.delete({
      where: {
        id: cartItemId,
      },
    });
  }
  async clearCart(custId: string) {
    return prisma.cartItem.deleteMany({
      where: {
        cart: {
          is: {
            customerId: custId,
          },
        },
      },
    });
  }
}

export default new CartRepository();
