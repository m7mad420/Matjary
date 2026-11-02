# ADR-002: Multi-Tenancy Architecture & PostgreSQL Row-Level Security (RLS)

## Status
Accepted

## Context
Matjary is a multi-tenant platform supporting thousands of independent merchant stores. Absolute data isolation is mandatory to prevent cross-tenant data leaks (SRS CON-1, NFR-SEC-003). We need a model that provides rock-solid security without incurring the excessive operational overhead and connection-pooling limits of separate databases per tenant.

## Decision
We adopt a **shared database, shared schema** architecture with defense-in-depth:
1. Every tenant-owned table contains a non-nullable `store_id UUID` column.
2. The application layer enforces tenant context on every request via `TenantContextMiddleware` and request-scoped services.
3. In PostgreSQL, **Row-Level Security (RLS)** is enabled on all tenant tables:
   ```sql
   ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation_policy ON orders
     FOR ALL
     USING (store_id = NULLIF(current_setting('app.current_store_id', true), '')::uuid);
   ```
4. A dedicated automated integration test suite runs on every PR, executing cross-tenant access attempts to verify RLS rejection.

## Consequences
- **Positive:** Cost-effective, simple database migrations, bulletproof defense-in-depth against programmer error (e.g. forgotten WHERE clause).
- **Negative:** Database transactions must execute `SET LOCAL app.current_store_id = :store_id` upon acquiring a connection from the pool.

