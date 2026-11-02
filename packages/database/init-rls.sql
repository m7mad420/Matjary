-- Matjary Multi-Tenancy Row-Level Security (RLS) Complete Phase 1 Schema Policies

CREATE OR REPLACE FUNCTION get_current_store_id() RETURNS UUID AS $$
BEGIN
  RETURN NULLIF(current_setting('app.current_store_id', true), '')::UUID;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- Enable & Force RLS across every tenant-scoped table
DO $$
DECLARE
  tbl TEXT;
  tenant_tables TEXT[] := ARRAY[
    'store_members',
    'subscriptions',
    'subscription_invoices',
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
    EXECUTE format('ALTER TABLE IF EXISTS %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE IF EXISTS %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I_tenant_isolation ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I_tenant_isolation ON %I FOR ALL USING (store_id = get_current_store_id()) WITH CHECK (store_id = get_current_store_id());',
      tbl,
      tbl
    );
  END LOOP;
END $$;
