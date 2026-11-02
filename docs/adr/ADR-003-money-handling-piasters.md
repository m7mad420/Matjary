# ADR-003: Monetary Representation in Smallest Currency Unit (Piasters)

## Status
Accepted

## Context
Floating-point arithmetic introduces rounding and precision errors in financial calculations (taxes, discounts, totals, refunds). In Egypt, the currency is the Egyptian Pound (EGP), where 1 EGP = 100 Piasters (قروش).

## Decision
1. All monetary values across database columns, API payloads, and internal calculations shall be represented as 64-bit integers (`BIGINT` in SQL, `number` / `bigint` in TypeScript) in **piasters** (SRS DR-001).
   - E.g., `EGP 250.50` is stored as `25050`.
2. A shared utility package `packages/money` provides immutable arithmetic, percentage calculation, discount distribution, and locale-aware formatting:
   - Arabic: `250.50 ج.م`
   - English: `EGP 250.50`
3. Raw floats or decimals for currency amounts are strictly prohibited in the codebase and checked via linter rules.

## Consequences
- **Positive:** Zero rounding bugs, accurate down to 1 piaster, deterministic financial ledger.
- **Negative:** Display layers must divide by 100 for user presentation.

