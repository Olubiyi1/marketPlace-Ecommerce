import prisma from "../lib/prisma.js";
import { PaymentStatus } from "../generated/prisma/enums.js";

export interface CreatePaymentInput {
  orderId: string;
  reference: string;
  amount: number;
  provider: string;
}

class PaymentRepository {
  async createPayement(data: CreatePaymentInput) {
    return await prisma.payment.create({
      data: {
        orderId: data.orderId,
        reference: data.reference,
        amount: data.amount,
        provider: data.provider,
      },
    });
  }
  async findPaymentByReference(reference: string) {
    return await prisma.payment.findUnique({
      where: {
        reference,
      },
    });
  }

  async updatePaymentStatus(reference: string, paymentStatus: PaymentStatus) {
    return await prisma.payment.update({
      where: {
        reference,
      },
      data: {
        paymentStatus,
      },
    });
  }
  async findPaymentsByOrderId(orderId: string) {
    return await prisma.payment.findMany({
      where: {
        orderId,
      },
    });
  }
  async findPaymentByIdempotencyKey(idempotencyKey: string) {
    return prisma.payment.findUnique({
      where: {
        idempotencyKey,
      },
    });
  }
}

export default new PaymentRepository();
