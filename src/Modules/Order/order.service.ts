import AppError from "../../ErrorHandlers/appError.js";
import { Prisma } from "../../generated/prisma/client.js";
import cartRepository from "../../Repository/cart.repository.js";
import orderRepository from "../../Repository/order.repository.js";
import reservationQueue from "../../Queues/reservation.queue.js";
import cartService from "../Cart/cart.service.js";

class OrderService {
  async createOrder(customerId: string) {
    // get all products Id from the order
    const cart = await cartService.viewCart(customerId);

    if (!cart || cart.items.length === 0) {
      throw new AppError("Your cart is empty", 400);
    }

    // extract product Ids
    const productId = cart.items.map((item) => {
      return item.product.id;
    });

    // retrieved products from db
    // this ensures that the db is our source of truth cos things might have changed after adding to cart
    const products = await orderRepository.findProductsByIds(productId);

    // check product availability
    products.forEach((product) => {
      if (!product.isAvailable) {
        throw new AppError(`${product.name} not available`, 409);
      }
    });

    // check qty against requested qty
    cart.items.forEach((item) => {
      const product = products.find((product) => {
        return product.id === item.product.id;
      });

      if (product && product.quantity < item.quantity) {
        throw new AppError(`Insufficient stock for ${product.name}`, 409);
      }
    });

    // calculate total price
    let totalAmount = new Prisma.Decimal(0);

    cart.items.forEach((item) => {
      const product = products.find((product) => {
        return product.id === item.product.id;
      });

      if (product) {
        const subTotal = product.price.mul(item.quantity);
        totalAmount = totalAmount.plus(subTotal);
      }
    });

    // prepare order items with their unit prices
    const orderItems = cart.items.map((item) => {
      const product = products.find((product) => {
        return product.id === item.product.id;
      });

      return {
        productId: item.product.id,
        quantity: item.quantity,
        unitPrice: product!.price,
      };
    });

    // send prepared data to repository

    const order = await orderRepository.createOrder(
      customerId,
      totalAmount,
      orderItems,
    );

    // Clear customer's cart
    await cartRepository.clearCart(cart.id);

    // clear order if not paid after 15mins
    await reservationQueue.add(
      "expire-reservation",
      {
        orderId: order.id,
      },
      {
        delay: 15 * 60 * 1000,
      },
    );
    return order;
  }

  // for customer
  async getCustomerOrderById(customerId: string, orderId: string) {
    const order = await orderRepository.findCustomerOrderById(
      orderId,
      customerId,
    );
    if (!order) {
      throw new AppError("Order not found", 404);
    }
    return order;
  }

  // for admin
  async getOrderById(orderId: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }
    return order;
  }
}

export default new OrderService();
