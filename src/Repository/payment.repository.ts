import prisma from "../lib/prisma.js";
import { PaymentStatus, OrderStatus } from "../generated/prisma/enums.js";
import type { Prisma } from "../generated/prisma/client.js";

export interface CreatePaymentInput {
  orderId: string;
  reference: string;
  idempotencyKey: string;
  amount: Prisma.Decimal;
  provider: string;
}

class PaymentRepository {
  async createPayment(data: CreatePaymentInput) {
    return prisma.payment.create({
      data: {
        orderId: data.orderId,
        reference: data.reference,
        idempotencyKey: data.idempotencyKey,
        amount: data.amount,
        provider: data.provider,
      },
    });
  }

  async findPaymentByReference(reference: string) {
    return prisma.payment.findUnique({
      where: { reference },
    });
  }

  async updatePaymentStatus(reference: string, paymentStatus: PaymentStatus) {
    return prisma.payment.update({
      where: { reference },
      data: { paymentStatus },
    });
  }

  async findPaymentsByOrderId(orderId: string) {
    return prisma.payment.findMany({
      where: { orderId },
    });
  }

  async findPaymentByIdempotencyKey(idempotencyKey: string) {
    return prisma.payment.findUnique({
      where: { idempotencyKey },
    });
  }

  async updateAuthorizationUrl(reference: string, authorizationUrl: string) {
    return prisma.payment.update({
      where: { reference },
      data: { authorizationUrl },
    });
  }

  async completePayment(reference: string, orderId: string) {
    return prisma.$transaction(async (tx) => {
      // Complete payment only if it is still pending
      const paymentUpdate = await tx.payment.updateMany({
        where: {
          reference,
          paymentStatus: PaymentStatus.PENDING,
        },
        data: {
          paymentStatus: PaymentStatus.SUCCESSFUL,
          paidAt: new Date(),
        },
      });

      // Prevent duplicate processing
      if (paymentUpdate.count === 0) {
        return null;
      }

      // Confirm order only if it is still pending
      const orderUpdate = await tx.order.updateMany({
        where: {
          id: orderId,
          orderStatus: OrderStatus.PENDING,
        },
        data: {
          orderStatus: OrderStatus.CONFIRMED,
        },
      });

      // Fetch updated records
      const payment = await tx.payment.findUniqueOrThrow({
        where: { reference },
      });

      const order = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
      });

      return {
        payment,
        order,
        requiresReview: orderUpdate.count === 0,
      };
    });
  }

  async findCustomerPaymentHistory(customerId: string) {
    return prisma.payment.findMany({
      where: {
        order: {
          customerId,
        },
      },
      select: {
        id: true,
        orderId: true,
        reference: true,
        amount: true,
        currency: true,
        provider: true,
        paymentStatus: true,
        createdAt: true,
        paidAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }
}

export default new PaymentRepository();
