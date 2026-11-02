# ADR-006: Explicit Order State Machine & Immutable Event History

## Status
Accepted

## Context
E-commerce orders in Egypt have complex lifecycles involving Cash-on-Delivery (COD) verification, partial online deposits, courier pickups, delivery attempts, and customer returns. Ad-hoc status updates cause inconsistent states (e.g., shipping an unpaid or cancelled order).

## Decision
1. We implement an explicit, table-driven state machine for orders separating:
   - **Order Lifecycle Status:** `pending_payment`, `pending_confirmation`, `new`, `confirmed`, `processing`, `ready_to_ship`, `shipped`, `out_for_delivery`, `delivered`, `failed_attempt`, `returned_to_sender`, `completed`, `cancelled`.
   - **Payment Status:** `pending`, `awaiting_manual_verification`, `paid`, `partially_paid`, `failed`, `refunded`, `partially_refunded`, `cod_pending`, `cod_collected`.
   - **Fulfilment Status:** `unfulfilled`, `partially_fulfilled`, `fulfilled`, `returned`.
2. Every state transition is validated against an allowed transition matrix.
3. Every transition generates an immutable `order_events` record capturing `from_status`, `to_status`, `actor_type`, `actor_id`, `reason`, and `timestamp`.

## Consequences
- **Positive:** Impossible invalid states (e.g. shipping a cancelled order is rejected), auditability for merchant-courier disputes.
- **Negative:** Transitions require strict validation code.

