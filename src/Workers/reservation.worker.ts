import { Worker } from "bullmq";
import redisConnection from "../config/redis.config.js";
import prisma from "../lib/prisma.js";

const reservationWorker = new Worker(
  "reservation-expiry",
  async (job) => {
    const { orderId } = job.data;

    await prisma.$transaction(async (tx) => {
      // 1. Cancel the order if it is still pending and expired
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

      // 2. Stop if the order was not cancelled
      if (cancelledOrder.count === 0) {
        console.log(`Order ${orderId} is not eligible for cancellation`);
        return;
      }

      // 3. Expire all pending payment attempts for this order
      await tx.payment.updateMany({
        where: {
          orderId,
          paymentStatus: "PENDING",
        },
        data: {
          paymentStatus: "EXPIRED",
        },
      });

      // 4. Retrieve all items belonging to the order
      const orderItems = await tx.orderItem.findMany({
        where: {
          orderId,
        },
      });

      // 5. Restore the reserved stock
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

      console.log(
        `Order ${orderId} cancelled, pending payments expired, and stock restored`,
      );
    });
  },
  {
    connection: redisConnection,
  },
);

export default reservationWorker;
