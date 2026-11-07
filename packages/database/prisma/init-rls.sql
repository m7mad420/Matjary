-- ============================================================================
-- Matjary (متجري) — PostgreSQL 16 Row-Level Security (RLS) & Durability Init
-- Enforces strict multi-tenant isolation (SRS CON-1, NFR-SEC-003)
-- Mounted automatically by docker-compose.prod.yml and callable post-migration
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE SCHEMA IF NOT EXISTS app;

-- 1. Session Context Helpers
CREATE OR REPLACE FUNCTION app.current_store_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_store_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION app.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('app.is_platform_admin', true), 'false') = 'true';
$$;

-- 2. Durable State Snapshot Table (supports hybrid JSONB persistence & backups)
CREATE TABLE IF NOT EXISTS public.matjary_state_snapshots (
  id VARCHAR(64) PRIMARY KEY,
  state_json JSONB NOT NULL,
  global_config_json JSONB,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Idempotent RLS Policy Installer across all tenant-owned Prisma tables
CREATE OR REPLACE FUNCTION public.matjary_apply_rls_policies()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  tbl text;
  col_name text;
  nullable_store boolean;
  policy_expr text;
  tenant_tables text[] := ARRAY[
    'subscriptions',
    'subscription_invoices',
    'store_members',
    'custom_domains',
    'store_pages',
    'categories',
    'collections',
    'products',
    'product_variants',
    'stock_movements',
    'customers',
    'shipping_zones',
    'discount_codes',
    'orders',
    'payments',
    'shipments',
    'wa_connections',
    'wa_templates',
    'wa_messages',
    'integration_credentials',
    'outbox_events',
    'audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      SELECT c.column_name, (c.is_nullable = 'YES')
      INTO col_name, nullable_store
      FROM information_schema.columns c
      WHERE c.table_schema = 'public'
        AND c.table_name = tbl
        AND c.column_name IN ('storeId', 'store_id')
      LIMIT 1;

      IF col_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', tbl);
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON public.%I', tbl);

        IF nullable_store THEN
          policy_expr := format(
            '(app.is_platform_admin() OR %I = app.current_store_id() OR (%I IS NULL AND app.is_platform_admin()))',
            col_name,
            col_name
          );
        ELSE
          policy_expr := format(
            '(app.is_platform_admin() OR %I = app.current_store_id())',
            col_name
          );
        END IF;

        EXECUTE format(
          'CREATE POLICY tenant_isolation_policy ON public.%I FOR ALL USING %s WITH CHECK %s',
          tbl,
          policy_expr,
          policy_expr
        );
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- Apply immediately for any already-migrated tables
SELECT public.matjary_apply_rls_policies();

-- 4. Auto-apply RLS whenever Prisma migrations create new tables
CREATE OR REPLACE FUNCTION public.matjary_rls_ddl_trigger_fn()
RETURNS event_trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM public.matjary_apply_rls_policies();
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_event_trigger WHERE evtname = 'matjary_auto_rls_on_ddl'
  ) THEN
    CREATE EVENT TRIGGER matjary_auto_rls_on_ddl
      ON ddl_command_end
      WHEN TAG IN ('CREATE TABLE', 'ALTER TABLE')
      EXECUTE FUNCTION public.matjary_rls_ddl_trigger_fn();
  END IF;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipping DDL event trigger creation (managed PostgreSQL non-superuser); run SELECT public.matjary_apply_rls_policies(); post-migration.';
END;
$$;

