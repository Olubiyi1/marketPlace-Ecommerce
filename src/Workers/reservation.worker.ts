import { Worker } from "bullmq";
import redisConnection from "../config/redis.config.js";
import prisma from "../lib/prisma.js";

const reservationWorker = new Worker(
  "reservation-expiry",
  async (job) => {
    const { orderId } = job.data;

    await prisma.$transaction(async (tx) => {
      // cancel order if still pending and expired

      
      const cancelledOrder = await tx.order.updateMany({
        where: {
          id: orderId,
          orderStatus: "PENDING",
          reservationExpiry: {
            lte: new Date(),
          },
        },
        data: {
          orderStatus: "CANCELLED",
        },
      });

      // stop if order wasnt cancelled
      if (cancelledOrder.count === 0) {
        console.log(`Order ${orderId} is not eligible for cancellation`);
        return;
      }

      //   retrieve all items belonging to the order

      const orderItems = await tx.orderItem.findMany({
        where: {
          orderId,
        },
      });

      //   restore stock for each product

      for (const item of orderItems) {
        await tx.product.update({
          where: {
            id: item.productId,
          },
          data: {
            quantity: {
              increment: item.quantity,
            },
          },
        });
      }
      console.log(`Order ${orderId} cancelled and stock restored`);
    });
  },
  {
    connection: redisConnection,
  },
);
export default reservationWorker;
