# E-commerce API

A TypeScript e-commerce backend built with **Express, Prisma and PostgreSQL**, with order reservations handled by **BullMQ** and payments by **Paystack**. It's developed **contract-first**: endpoints are defined in OpenAPI before they're implemented.

> ✅ **Status:** Core features complete. Testing and refinements are ongoing.

## Tech Stack

Node.js · TypeScript · Express · Prisma · PostgreSQL · Redis · BullMQ · Paystack · OpenAPI · Docker

## Features

- **Authentication:** registration, login, password hashing, email verification, password reset, JWT and authorization middleware
- **Products:** creation, management, retrieval and stock tracking
- **Orders:** order items, total calculation, status management and customer order history
- **Payments:** initialization, verification, retries and status tracking
- **Reliability:** signed webhooks, idempotency and duplicate payment prevention
- **Reservations:** expired pending orders are cancelled and their stock restored

## How an Order Works

1. A customer creates an order and the stock is reserved.
2. A delayed BullMQ job is scheduled to expire the reservation.
3. The customer pays through Paystack.
4. The API verifies the webhook signature and processes the payment.
5. If payment isn't completed in time, the order is cancelled and the stock restored.

A successful payment for an expired or cancelled order is flagged for review.

## Architecture

```text
Controller → Service → Repository → Prisma → PostgreSQL
```

## Project Structure

```text
src/
├── modules/
│   ├── auth/
│   ├── user/
│   ├── product/
│   ├── order/
│   └── payment/
├── middleware/
├── helpers/
├── repositories/
└── utils/

docs/
└── openapi.yaml
```

## Getting Started

You'll need Node.js, Docker with Docker Compose, and a Paystack test key.

```bash
npm install
cp .env.example .env      # then fill in your values
docker compose up -d      # starts PostgreSQL and Redis
npx prisma migrate dev
npm run dev
```

To stop PostgreSQL and Redis, run `docker compose down`.

## API Documentation

See [`docs/openapi.yaml`](docs/openapi.yaml).

## What I Learned

Building this taught me to design for data consistency, handle payment and order edge cases, and process background jobs reliably.