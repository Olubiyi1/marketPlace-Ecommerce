import AppError from "../../ErrorHandlers/appError.js";
import paymentRepository from "../../Repository/payment.repository.js";
import orderRepository from "../../Repository/order.repository.js";
import { randomUUID } from "node:crypto";
import paystackClient from "../../config/payment.config.js";
import axios from "axios";
import { PaymentStatus } from "../../generated/prisma/enums.js";
import type { PaystackWebhookData } from "./payement.types.js";

class PaymentService {
  async initializePayment(
    orderId: string,
    customerId: string,
    idempotencyKey: string,
  ) {
    // Check customer order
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
    // Find payment in database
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

    // Verify transaction with Paystack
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

    // Validate transaction reference
    if (transaction.reference !== existingPayment.reference) {
      throw new AppError("Payment reference mismatch", 400);
    }

    // Validate transaction amount
    const expectedAmount = existingPayment.amount.mul(100).toNumber();

    if (transaction.amount !== expectedAmount) {
      throw new AppError("Payment amount mismatch", 400);
    }

    // Validate transaction currency
    if (transaction.currency !== existingPayment.currency) {
      throw new AppError("Payment currency mismatch", 400);
    }

    // Validate transaction status
    if (transaction.status !== "success") {
      throw new AppError("Payment has not been completed successfully", 400);
    }

    // Complete payment
    const completedPayment = await paymentRepository.completePayment(
      existingPayment.reference,
      existingPayment.orderId,
    );

    if (!completedPayment) {
      // Check whether another request already completed the payment
      const latestPayment =
        await paymentRepository.findPaymentByReference(reference);

      if (latestPayment?.paymentStatus === PaymentStatus.SUCCESSFUL) {
        return {
          message: "Payment has already been verified",
          payment: latestPayment,
        };
      }

      throw new AppError(
        "Payment could not be completed. The order may have expired or been cancelled.",
        409,
      );
    }

    return {
      message: completedPayment.requiresReview
        ? "Payment successful, but the order requires review"
        : "Payment verified successfully",
      ...completedPayment,
    };
  }

  // Handle Paystack webhook
  async handleWebhook(event: string, data: PaystackWebhookData) {
    // Ignore unsupported events
    if (event !== "charge.success") {
      return {
        message: "Webhook event ignored",
      };
    }

    // Extract transaction details
    const { reference, status, amount, currency } = data;

    // Find payment
    const existingPayment =
      await paymentRepository.findPaymentByReference(reference);

    if (!existingPayment) {
      throw new AppError("Payment not found", 404);
    }

    // Prevent duplicate processing
    if (existingPayment.paymentStatus === PaymentStatus.SUCCESSFUL) {
      return {
        message: "Payment already processed",
      };
    }

    // Validate transaction status
    if (status !== "success") {
      throw new AppError("Payment was not successful", 400);
    }

    // Validate transaction amount
    const expectedAmount = existingPayment.amount.mul(100).toNumber();

    if (amount !== expectedAmount) {
      throw new AppError("Payment amount mismatch", 400);
    }

    // Validate transaction currency
    if (currency !== existingPayment.currency) {
      throw new AppError("Payment currency mismatch", 400);
    }

    // Complete payment
    const result = await paymentRepository.completePayment(
      existingPayment.reference,
      existingPayment.orderId,
    );

    if (!result) {
      // Check whether another request already completed the payment
      const latestPayment =
        await paymentRepository.findPaymentByReference(reference);

      if (latestPayment?.paymentStatus === PaymentStatus.SUCCESSFUL) {
        return {
          message: "Payment already processed",
        };
      }

      throw new AppError(
        "Payment could not be completed. The order may have expired or been cancelled.",
        409,
      );
    }

    return {
      message: result.requiresReview
        ? "Payment successful, but the order requires review"
        : "Payment completed successfully",
      ...result,
    };
  }

  async retryPayment(reference: string, customerId: string) {
    // Find previous payment
    const existingPayment =
      await paymentRepository.findPaymentByReference(reference);

    if (!existingPayment) {
      throw new AppError("Payment not found", 404);
    }

    // Verify payment belongs to customer
    const custOrder = await orderRepository.findCustomerOrderById(
      existingPayment.orderId,
      customerId,
    );

    if (!custOrder) {
      throw new AppError("Order not found", 404);
    }

    // Check payment status
    if (existingPayment.paymentStatus === PaymentStatus.SUCCESSFUL) {
      throw new AppError("This payment has already been completed", 400);
    }

    if (existingPayment.paymentStatus !== PaymentStatus.FAILED) {
      throw new AppError("Only failed payments can be retried", 400);
    }

    // Generate a new idempotency key
    const idempotencyKey = randomUUID();

    // Initialize a new payment attempt
    return this.initializePayment(
      existingPayment.orderId,
      customerId,
      idempotencyKey,
    );
  }
  async getPaymentHistory(customerId: string) {
    // Fetch customer payment history
    const payments =
      await paymentRepository.findCustomerPaymentHistory(customerId);

    return {
      message: "Payment history retrieved successfully",
      payments,
    };
  }
}

export default new PaymentService();
