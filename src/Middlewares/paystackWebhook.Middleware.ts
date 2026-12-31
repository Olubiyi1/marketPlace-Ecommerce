import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import config from "../config/config.js";
import ResponseHandler from "../Utils/responseHandler.js";

const TOLERANCE = 300;

const verifyPayment = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const rawBody = req.body;
  const signature = req.get("paystack-signature");
  const secret = config.paystack_webhook_secret;

  // Check if body is a Buffer
  if (!Buffer.isBuffer(rawBody)) {
    return ResponseHandler.badRequest(
      res,
      "Invalid webhook request body",
      400,
    );
  }

  // Check for signature and secret
  if (!signature || !secret) {
    return ResponseHandler.badRequest(
      res,
      "Webhook signature or secret missing",
      400,
    );
  }

  // Extract timestamp and signatures
  let timestamp: number | null = null;
  const signatures: { kid: string; hex: string }[] = [];

  for (const part of signature.split(",")) {
    const [key, ...rest] = part.split("=");
    const value = rest.join("=").trim();

    if (key.trim() === "t") {
      if (timestamp !== null || !/^\d+$/.test(value)) {
        return ResponseHandler.badRequest(
          res,
          "Invalid webhook timestamp",
          401,
        );
      }

      timestamp = Number(value);
    } else if (key.trim() === "v1") {
      const separator = value.indexOf(":");

      if (separator !== -1) {
        signatures.push({
          kid: value.slice(0, separator),
          hex: value.slice(separator + 1),
        });
      }
    }
  }

  // Ensure timestamp and signature exist
  if (timestamp === null || signatures.length === 0) {
    return ResponseHandler.badRequest(
      res,
      "Invalid webhook signature",
      401,
    );
  }

  // Validate timestamp
  const currentTime = Math.floor(Date.now() / 1000);

  if (Math.abs(currentTime - timestamp) > TOLERANCE) {
    return ResponseHandler.badRequest(
      res,
      "Webhook signature has expired",
      401,
    );
  }

  // Generate expected signature
  const expectedSignature = crypto
    .createHmac("sha512", secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest();

  // Compare signatures safely
  const isValid = signatures.some(({ hex }) => {
    if (!/^[0-9a-f]{128}$/i.test(hex)) {
      return false;
    }

    const receivedSignature = Buffer.from(hex, "hex");

    return (
      receivedSignature.length === expectedSignature.length &&
      crypto.timingSafeEqual(expectedSignature, receivedSignature)
    );
  });

  // Reject invalid signature
  if (!isValid) {
    return ResponseHandler.badRequest(
      res,
      "Invalid webhook signature",
      401,
    );
  }

  // Signature is valid; continue to controller
  next();
};

export default verifyPayment;