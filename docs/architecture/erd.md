# Comprehensive Logical & Physical Entity Relationship Model (ERD)

This document formalizes the complete PostgreSQL database schema matching SRS Section 6.

```mermaid
erDiagram
    STORES ||--o{ STORE_MEMBERS : "has"
    USERS ||--o{ STORE_MEMBERS : "belongs to"
    STORES ||--|| SUBSCRIPTIONS : "subscribes"
    PLANS ||--o{ SUBSCRIPTIONS : "defines"
    STORES ||--o{ DOMAINS : "owns"
    STORES ||--o{ THEMES : "customizes"
    STORES ||--o{ CATEGORIES : "organizes"
    STORES ||--o{ PRODUCTS : "lists"
    PRODUCTS ||--o{ PRODUCT_VARIANTS : "has"
    PRODUCTS ||--o{ PRODUCT_MEDIA : "displays"
    PRODUCT_VARIANTS ||--o{ STOCK_MOVEMENTS : "tracks"
    STORES ||--o{ CUSTOMERS : "records"
    CUSTOMERS ||--o{ ADDRESSES : "maintains"
    STORES ||--o{ ORDERS : "receives"
    CUSTOMERS ||--o{ ORDERS : "places"
    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ PAYMENTS : "paid via"
    ORDERS ||--o{ SHIPMENTS : "shipped by"
    ORDERS ||--o{ ORDER_EVENTS : "logs"
    STORES ||--o{ SHIPPING_ZONES : "configures"
    STORES ||--o{ WA_MESSAGES : "sends"
    STORES ||--o{ AUDIT_LOGS : "records"
    STORES ||--o{ OUTBOX_EVENTS : "emits"
```

## Schema Entities Specification

### 1. Tenancy & Auth
- **`stores`**: `id UUID PRIMARY KEY`, `name VARCHAR(100)`, `subdomain VARCHAR(50) UNIQUE`, `status VARCHAR(20)` (trial/active/suspended/closed), `default_language VARCHAR(5)`, `currency VARCHAR(3) DEFAULT 'EGP'`, `settings JSONB`, `created_at TIMESTAMPTZ`.
- **`users`**: `id UUID PRIMARY KEY`, `phone VARCHAR(20) UNIQUE`, `email VARCHAR(255) UNIQUE`, `password_hash VARCHAR(255)`, `name VARCHAR(100)`, `is_email_verified BOOLEAN`, `is_phone_verified BOOLEAN`, `created_at TIMESTAMPTZ`.
- **`store_members`**: `id UUID PRIMARY KEY`, `store_id UUID REFERENCES stores(id)`, `user_id UUID REFERENCES users(id)`, `role VARCHAR(50)`, `permissions JSONB`, `status VARCHAR(20)`.

### 2. Catalog & Inventory
- **`products`**: `id UUID PRIMARY KEY`, `store_id UUID REFERENCES stores(id)`, `title_ar TEXT`, `title_en TEXT`, `description_ar TEXT`, `description_en TEXT`, `slug VARCHAR(120)`, `status VARCHAR(20)`, `tags TEXT[]`, `options JSONB`, `created_at TIMESTAMPTZ`.
- **`product_variants`**: `id UUID PRIMARY KEY`, `store_id UUID`, `product_id UUID REFERENCES products(id)`, `sku VARCHAR(50)`, `barcode VARCHAR(50)`, `price_piasters BIGINT`, `compare_at_price_piasters BIGINT`, `cost_price_piasters BIGINT`, `stock_qty INT`, `track_inventory BOOLEAN`, `allow_backorder BOOLEAN`, `weight_grams INT`.
- **`stock_movements`**: `id UUID PRIMARY KEY`, `store_id UUID`, `variant_id UUID REFERENCES product_variants(id)`, `delta INT`, `balance_after INT`, `reason VARCHAR(50)`, `reference_id VARCHAR(100)`, `created_at TIMESTAMPTZ`.

### 3. Orders, Payments & Shipping
- **`orders`**: `id UUID PRIMARY KEY`, `store_id UUID`, `order_number INT`, `customer_id UUID`, `status VARCHAR(50)`, `payment_status VARCHAR(50)`, `fulfilment_status VARCHAR(50)`, `subtotal_piasters BIGINT`, `discount_piasters BIGINT`, `shipping_piasters BIGINT`, `cod_fee_piasters BIGINT`, `tax_piasters BIGINT`, `total_piasters BIGINT`, `shipping_address JSONB`, `created_at TIMESTAMPTZ`.
- **`order_items`**: `id UUID PRIMARY KEY`, `order_id UUID REFERENCES orders(id)`, `variant_id UUID`, `title_snapshot TEXT`, `sku_snapshot VARCHAR(50)`, `unit_price_piasters BIGINT`, `quantity INT`, `total_piasters BIGINT`.
- **`order_events`**: `id UUID PRIMARY KEY`, `order_id UUID REFERENCES orders(id)`, `from_status VARCHAR(50)`, `to_status VARCHAR(50)`, `actor_type VARCHAR(20)`, `actor_id UUID`, `notes TEXT`, `created_at TIMESTAMPTZ`.
- **`payments`**: `id UUID PRIMARY KEY`, `store_id UUID`, `order_id UUID REFERENCES orders(id)`, `method VARCHAR(30)`, `provider VARCHAR(30)`, `amount_piasters BIGINT`, `status VARCHAR(30)`, `provider_reference VARCHAR(150)`, `raw_payload JSONB`.
- **`shipments`**: `id UUID PRIMARY KEY`, `store_id UUID`, `order_id UUID REFERENCES orders(id)`, `courier VARCHAR(30)`, `awb_number VARCHAR(100)`, `status VARCHAR(50)`, `cod_amount_piasters BIGINT`, `label_url TEXT`, `created_at TIMESTAMPTZ`.

### 4. Background & Messaging
- **`outbox_events`**: `id UUID PRIMARY KEY`, `store_id UUID`, `aggregate_type VARCHAR(50)`, `aggregate_id UUID`, `event_type VARCHAR(100)`, `payload JSONB`, `status VARCHAR(20) DEFAULT 'pending'`, `created_at TIMESTAMPTZ`.
- **`wa_messages`**: `id UUID PRIMARY KEY`, `store_id UUID`, `order_id UUID`, `recipient_phone VARCHAR(20)`, `direction VARCHAR(10)`, `template_name VARCHAR(100)`, `status VARCHAR(30)`, `message_id VARCHAR(100)`, `created_at TIMESTAMPTZ`.

