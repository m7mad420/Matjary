# ADR-004: Asynchronous Side Effects via Transactional Outbox & BullMQ

## Status
Accepted

## Context
E-commerce events (e.g. `order.created`, `payment.confirmed`) trigger external side-effects including WhatsApp messages, SMS alerts, courier shipments, and webhook dispatches. Direct synchronous HTTP calls inside database transactions lead to distributed transaction failures, slow response times, and lost events if external APIs timeout.

## Decision
1. We implement the **Transactional Outbox Pattern**:
   - Whenever a domain entity changes, an event record is written to the `outbox_events` table within the same atomic PostgreSQL transaction.
2. A lightweight outbox publisher worker polls/listens to new outbox records and publishes jobs into **BullMQ** (backed by Redis).
3. Dedicated worker processors execute asynchronous tasks with:
   - Exponential backoff retries (3 to 5 attempts).
   - Idempotency keys (`idempotency_key` per job).
   - Dead-letter queues (DLQ) for alerting on prolonged third-party outages.

## Consequences
- **Positive:** Zero lost notifications/orders, fast API response time (<300ms p95), resilient to network interruptions.
- **Negative:** Eventual consistency for notifications (typically <2s delay).

