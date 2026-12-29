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

  async updatePaymentStatus(
    reference: string,
    paymentStatus: PaymentStatus,
  ) {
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
      const payment = await tx.payment.update({
        where: { reference },
        data: {
          paymentStatus: PaymentStatus.SUCCESSFUL,
          paidAt: new Date(),
        },
      });

      const order = await tx.order.update({
        where: { id: orderId },
        data: {
          orderStatus: OrderStatus.CONFIRMED,
        },
      });

      return { payment, order };
    });
  }
}

export default new PaymentRepository();
