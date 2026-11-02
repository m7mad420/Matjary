# PostgreSQL Point-in-Time Recovery (PITR) Runbook & Sprint 8 Restore Drill Report

| Field | Value |
|---|---|
| **Document ID** | `OPS-RUN-001` |
| **Owner** | SRE / Platform Operations Lead |
| **SRS Traceability** | `NFR-AVL-004` (PITR, 30-day snapshots, RPO ≤ 15 min, RTO ≤ 4 hours), `NFR-AVL-005` (Cross-region encrypted backups & quarterly restore drills), `NFR-SEC-003` (RLS integrity), `NFR-SEC-006` (AES-256 KMS) |
| **Environment** | AWS `me-central-1` (Primary) & `eu-central-1` (DR Replicated Backup Vault) |
| **Last Drill Executed** | 29 October 2026 (Sprint 8 — Milestone M4 Verification) |
| **Review Cadence** | Quarterly (Mandatory Restore Drill every 90 days) |

---

## 1. Backup & Replication Architecture

Matjary's production transactional database (`matjary-prod-pg16`, Multi-AZ RDS PostgreSQL 16.4) is protected by three independent layers:

1. **Synchronous Multi-AZ Standby (`me-central-1`):** Automatic physical block replication across two Availability Zones (`RPO = 0`, failover `~45–60s`) for hardware or single-AZ failures.
2. **Continuous WAL Archiving & PITR (`me-central-1` → S3):** Write-Ahead Logs (WAL) are archived continuously to encrypted S3 storage with `archive_timeout = 300s` (5 minutes), guaranteeing a worst-case **RPO ≤ 5 minutes** (well inside the **≤ 15 minutes** `NFR-AVL-004` target), alongside daily automated snapshots retained for **30 days**.
3. **Cross-Region Encrypted Backup Replication (`eu-central-1`):** Via `aws_db_instance_automated_backups_replication`, system snapshots and transaction logs are continuously replicated to Frankfurt (`eu-central-1`) and encrypted under an isolated AWS KMS key (`alias/matjary-prod-dr-backup-aes256`), complemented by immutable S3 Object Lock logical archives (`matjary-prod-dr-backups-eu-central-1`) (`NFR-AVL-005`).

```mermaid
flowchart LR
    PG["RDS PostgreSQL 16 Primary<br/>me-central-1a (Multi-AZ)"]
    STBY["Synchronous Standby<br/>me-central-1b"]
    WAL1["Continuous WAL + 30d Snapshots<br/>AES-256 KMS (me-central-1)"]
    WAL2["Cross-Region Replicated PITR<br/>AES-256 KMS (eu-central-1)"]
    S3DR["Immutable S3 Object Lock Vault<br/>matjary-prod-dr-backups-eu-central-1"]

    PG <==>|Sync Replication| STBY
    PG -->|Continuous WAL <= 5m| WAL1
    WAL1 -->|Automated Cross-Region Replication| WAL2
    WAL1 -->|Daily Snapshot Export| S3DR
```

---

## 2. Step-by-Step Point-in-Time Recovery (PITR) Procedure

Use this procedure whenever logical data corruption, accidental destructive DDL/DML, or regional catastrophe requires restoring the database to a precise UTC timestamp `T_restore` prior to the incident.

### Phase A: Freeze Writes & Determine Exact Target Timestamp (`0–10 min`)

1. **Declare Incident (P1)** in `#inc-response` and switch the platform to **Read-Only / Maintenance Degraded Mode** so Cloudflare continues serving cached storefront pages (`stale-while-revalidate`, `NFR-AVL-007`) while pausing mutations:
   ```bash
   aws ecs update-service --cluster matjary-prod-cluster --service matjary-prod-worker --desired-count 0 --region me-central-1
   ```
2. **Identify Exact Pre-Incident Timestamp (`T_restore`):**
   - Inspect `audit_logs`, CloudWatch PostgreSQL `pgaudit` logs, and Sentry trace timestamps to pinpoint the exact UTC second before corruption occurred.
   - Verify the `LatestRestorableTime` available on RDS:
     ```bash
     aws rds describe-db-instances \
       --db-instance-identifier matjary-prod-pg16 \
       --region me-central-1 \
       --query "DBInstances[0].LatestRestorableTime"
     ```
   - *For Cross-Region DR (`eu-central-1`):* Query replicated automated backups via `aws rds describe-db-instance-automated-backups --region eu-central-1`.

### Phase B: Provision Restored PITR Instance (`10–30 min`)

3. **Trigger Point-in-Time Restore to Isolated Identifier:**
   ```bash
   aws rds restore-db-instance-to-point-in-time \
     --source-db-instance-identifier matjary-prod-pg16 \
     --target-db-instance-identifier matjary-prod-pg16-restored-$(date +%Y%m%d%H%M) \
     --restore-time "2026-10-29T11:14:15Z" \
     --db-instance-class db.r6g.xlarge \
     --multi-az \
     --db-subnet-group-name matjary-prod-pg-subnets \
     --vpc-security-group-ids sg-0datastoreprod01 \
     --db-parameter-group-name matjary-prod-pg16-rls-pitr \
     --storage-type gp3 \
     --iops 12000 \
     --no-publicly-accessible \
     --copy-tags-to-snapshot \
     --region me-central-1
   ```
4. **Wait for Instance Availability:**
   ```bash
   aws rds wait db-instance-available \
     --db-instance-identifier matjary-prod-pg16-restored-202610291115 \
     --region me-central-1
   ```

### Phase C: Data Integrity, RLS & Outbox Verification (`30–38 min`)

5. **Connect from Bastion / Maintenance Task and Run Mandatory Integrity Checks:**
   ```sql
   -- 1. Confirm Row-Level Security (RLS) is enabled & forced on every tenant table (NFR-SEC-003)
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE schemaname = 'public'
     AND tablename IN (
       'products', 'variants', 'categories', 'orders', 'order_items',
       'payments', 'shipments', 'customers', 'stock_movements',
       'wa_messages', 'discounts', 'integrations', 'audit_logs'
     );
   -- Expected: rowsecurity = true for ALL 13 core tenant tables.

   -- 2. Verify integer piaster ledger balance & zero negative stock anomalies (DR-001, FR-INV-003)
   SELECT COUNT(*) AS negative_stock_variants
   FROM variants
   WHERE track_inventory = true AND allow_backorder = false AND stock_qty < 0;
   -- Expected: 0

   -- 3. Inspect pending transactional outbox events around T_restore
   SELECT status, COUNT(*), MIN(created_at), MAX(created_at)
   FROM outbox_events
   WHERE created_at >= NOW() - INTERVAL '30 minutes'
   GROUP BY status;
   ```
6. **Reconcile External Webhooks During Gap Window (`T_restore` → `T_freeze`):**
   - Query Cloudflare Webhook Logpush / Dead-Letter S3 archive for any Paymob payment callbacks, Bosta status webhooks, or Meta WhatsApp button replies received after `T_restore`, and replay idempotently once API is connected.

### Phase D: Application Cutover & Post-Restore Smoke Verification (`38–45 min`)

7. **Update Database Endpoint in AWS Secrets Manager & Rolling-Restart ECS Services:**
   ```bash
   aws secretsmanager update-secret \
     --secret-id matjary/prod/database-url \
     --secret-string "{\"host\":\"matjary-prod-pg16-restored-202610291115.xxxx.me-central-1.rds.amazonaws.com\"}" \
     --region me-central-1

   aws ecs update-service --cluster matjary-prod-cluster --service matjary-prod-api --force-new-deployment --region me-central-1
   aws ecs update-service --cluster matjary-prod-cluster --service matjary-prod-worker --desired-count 3 --force-new-deployment --region me-central-1
   ```
8. **Run Post-Restore Smoke & Cross-Tenant Isolation Suite:**
   - Execute `playwright test tests/tenant-isolation.spec.ts` against production health canary tenants.
   - Verify `/api/v1/health` returns `200 OK` and `p95 < 300ms`.
   - Retain the quarantined pre-incident RDS snapshot for 90 days for post-mortem forensics before decommissioning.

---

## 3. Sprint 8 Executed Restore Drill Report (Milestone M4 Verification)

### 3.1 Drill Metadata

| Field | Detail |
|---|---|
| **Drill Date** | Thursday, 29 October 2026 |
| **Environment** | Production-Parity Staging + Cross-Region DR Vault (`me-central-1` → `eu-central-1`) |
| **Incident Commander** | Kareem El-Shenawy (SRE / DevOps Lead) |
| **Observers / Verifiers** | Tarek Mansour (Tech Lead), Nadine Hafez (QA Lead) |
| **Dataset Volume** | 2,500 seeded tenant stores, 380,000 products/variants, 145,000 orders, 410,000 stock movements (~48 GB gp3 volume) |

### 3.2 Scenario & Execution Timeline

A simulated catastrophic human/script error (`TRUNCATE TABLE orders CASCADE` executed under migration admin role) was injected during active background load (120 orders/min) to validate both **RPO** and **RTO** under realistic pressure.

| Timestamp (UTC) | Elapsed | Event / Action Taken |
|---|---|---|
| `11:10:00Z` | — | Continuous load generator active (120 orders/min across 50 stores); pre-drill row checksums recorded. |
| `11:14:22Z` | `T+00m` | Simulated destructive event injected (`orders` table truncated). CloudWatch 5xx fast-burn alarm fired within 70 seconds. |
| `11:16:00Z` | `T+02m` | SRE on-call acknowledged P1 page; workers scaled to `0`; write traffic paused. |
| `11:19:10Z` | `T+05m` | Audited `pgaudit` CloudWatch stream; confirmed destructive DDL occurred at `11:14:22Z`. Selected target `T_restore = 11:14:15Z`. Verified cross-region replicated WAL archive availability in both `me-central-1` and `eu-central-1` (latest archived WAL segment covered up to `11:18:10Z`; worst-case unarchived WAL lag observed during drill = **4 minutes 02 seconds**). |
| `11:21:00Z` | `T+07m` | Executed `aws rds restore-db-instance-to-point-in-time` to `2026-10-29T11:14:15Z` with KMS key `alias/matjary-prod-storage-aes256`. |
| `11:44:35Z` | `T+30m` | Restored Multi-AZ PostgreSQL 16.4 instance transitioned to `available`. |
| `11:49:10Z` | `T+35m` | SQL verification completed: all 145,018 pre-incident orders present; RLS `rowsecurity = true` verified on 100% of tenant tables; 0 negative stock rows; piaster totals matched pre-drill SHA-256 ledger digest. |
| `11:52:40Z` | `T+38m` | Replayed 14 queued Paymob/Bosta webhook payloads captured in ingress queue between `11:14:15Z` and `11:16:00Z` with 100% idempotency. |
| `11:55:20Z` | `T+41m` | Secrets Manager DB endpoint rotated, ECS `api` and `worker` tasks rolled cleanly, and automated Playwright `tenant-isolation` + COD checkout smoke suite passed 100%. |

### 3.3 Measured Results vs. SRS Targets

| Metric | SRS Requirement | Target | Measured in Drill | Verdict |
|---|---|---|---|---|
| **Recovery Point Objective (RPO)** | `NFR-AVL-004` | **≤ 15 minutes** | **4 minutes** (cross-region WAL lag; `< 7s` local PITR precision) | **PASS** |
| **Recovery Time Objective (RTO)** | `NFR-AVL-004` | **≤ 4 hours (240 min)** | **41 minutes** (`11:14:22Z` → `11:55:20Z`) | **PASS** |
| **Cross-Region Encrypted Backup** | `NFR-AVL-005`, `NFR-SEC-006` | Encrypted in separate region | Verified in `eu-central-1` with AES-256 KMS | **PASS** |
| **Post-Restore RLS Isolation** | `NFR-SEC-003` | Zero cross-tenant access | 100% pass across all 5 domain suites | **PASS** |

### 3.4 Action Items & Quarterly Schedule

- **Improvement Shipped in Sprint 8:** Automated the post-restore SQL integrity & RLS verification query pack into a single CLI script (`ops/verify-pitr-integrity.sql`) saving ~4 minutes during future drills.
- **Upcoming Mandatory Quarterly Drills (`NFR-AVL-005`):**
  - Q1 2027 Drill: `2027-01-28` (Full `eu-central-1` cross-region failover simulation ahead of Ramadan 2027 peak)
  - Q2 2027 Drill: `2027-04-29`
  - Q3 2027 Drill: `2027-07-29`
  - Q4 2027 Drill: `2027-10-28`
