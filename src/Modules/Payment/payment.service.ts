import AppError from "../../ErrorHandlers/appError.js";
import paymentRepository from "../../Repository/payment.repository.js";
import orderRepository from "../../Repository/order.repository.js";
import { randomUUID } from "node:crypto";
import paystackClient from "../../config/payment.config.js";
import axios from "axios";
import { PaymentStatus } from "../../generated/prisma/enums.js";

class PaymentService {
  async initializePayment(
    orderId: string,
    customerId: string,
    idempotencyKey: string,
  ) {
    // Check customer order against customer ID
    const custOrder = await orderRepository.findCustomerOrderById(
      orderId,
      customerId,
    );

    if (!custOrder) {
      throw new AppError("Your order doesn't exist", 404);
    }

    // Verify idempotency key
    if (!idempotencyKey) {
      throw new AppError("Invalid idempotency key supplied", 400);
    }

    // Check if key already exists
    const existingPayment =
      await paymentRepository.findPaymentByIdempotencyKey(idempotencyKey);

    if (existingPayment) {
      if (existingPayment.orderId !== orderId) {
        throw new AppError(
          "Idempotency key has already been used for another order",
          409,
        );
      }

      if (existingPayment.authorizationUrl) {
        return {
          payment: existingPayment,
          authorizationUrl: existingPayment.authorizationUrl,
          reference: existingPayment.reference,
        };
      }

      throw new AppError(
        "Payment initialization is incomplete. Please verify the existing payment before retrying.",
        409,
      );
    }

    // Check order status
    if (custOrder.orderStatus !== "PENDING") {
      throw new AppError("This order is not available for payment", 400);
    }

    // Check order reservation
    if (
      custOrder.reservationExpiry &&
      custOrder.reservationExpiry.getTime() <= Date.now()
    ) {
      throw new AppError("Order expired", 400);
    }

    // Check if order has already been paid
    const payments = await paymentRepository.findPaymentsByOrderId(orderId);

    const alreadyPaid = payments.some(
      (payment) => payment.paymentStatus === PaymentStatus.SUCCESSFUL,
    );

    if (alreadyPaid) {
      throw new AppError("This order has already been paid for", 400);
    }

    // Generate payment reference
    const paymentReference = `PAY-${randomUUID()}`;

    // Create payment record
    const payment = await paymentRepository.createPayment({
      orderId,
      reference: paymentReference,
      idempotencyKey,
      amount: custOrder.totalAmount,
      provider: "PAYSTACK",
    });

    // Convert amount to kobo
    const amtInKobo = custOrder.totalAmount.mul(100).toNumber();

    // Initialize Paystack transaction
    try {
      const response = await paystackClient.post("/transaction/initialize", {
        email: custOrder.customer.email,
        amount: amtInKobo,
        currency: "NGN",
        reference: paymentReference,
      });

      const authorizationUrl = response.data.data.authorization_url;

      // Save authorization URL
      await paymentRepository.updateAuthorizationUrl(
        paymentReference,
        authorizationUrl,
      );

      // Return payment details
      return {
        payment,
        authorizationUrl,
        reference: paymentReference,
      };
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        error.response &&
        error.response.status >= 400 &&
        error.response.status < 500
      ) {
        await paymentRepository.updatePaymentStatus(
          paymentReference,
          PaymentStatus.FAILED,
        );

        throw new AppError("Paystack rejected the payment initialization", 502);
      }

      throw new AppError(
        "Unable to confirm payment initialization. Please retry using the same idempotency key.",
        503,
      );
    }
  }

  // Verify an existing payment
  async verifyPayment(reference: string) {
    // Find payment in our database
    const existingPayment =
      await paymentRepository.findPaymentByReference(reference);

    if (!existingPayment) {
      throw new AppError("Payment not found", 404);
    }

    // Check if payment is already successful
    if (existingPayment.paymentStatus === PaymentStatus.SUCCESSFUL) {
      return {
        message: "Payment has already been verified",
        payment: existingPayment,
      };
    }

    // Ask Paystack to verify the transaction
    let response;

    try {
      response = await paystackClient.get(
        `/transaction/verify/${existingPayment.reference}`,
      );
    } catch (error) {
      throw new AppError(
        "Unable to verify payment with Paystack. Please try again.",
        503,
      );
    }

    const transaction = response.data.data;

    // Verify transaction reference
    if (transaction.reference !== existingPayment.reference) {
      throw new AppError("Payment reference mismatch", 400);
    }

    // Verify transaction amount
    const expectedAmount = existingPayment.amount.mul(100).toNumber();

    if (transaction.amount !== expectedAmount) {
      throw new AppError("Payment amount mismatch", 400);
    }

    // Check transaction status
    if (transaction.status !== "success") {
      throw new AppError("Payment has not been completed successfully", 400);
    }

    // Complete payment and confirm order
    const completedPayment = await paymentRepository.completePayment(
      existingPayment.reference,
      existingPayment.orderId,
    );

    return {
      message: "Payment verified successfully",
      payment: completedPayment.payment,
      order: completedPayment.order,
    };
  }
}

export default new PaymentService();
