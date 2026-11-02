# ADR-005: Cloud Hosting Region & Egypt PDPL (Law 151/2020) Compliance

## Status
Accepted

## Context
Under Egypt's Personal Data Protection Law (Law No. 151 of 2020), personal data transfer outside Egypt requires adequacy or specific safeguards and appropriate licensing from the Personal Data Protection Center. Currently, major hyperscalers have edge nodes in Egypt, but full cloud regions in the Middle East (`me-central-1` UAE, `me-south-1` Bahrain) or Europe (`eu-central-1` Frankfurt).

## Decision
1. **Primary Cloud Region:** AWS Middle East (`me-central-1` UAE) as default, parameterized in Terraform (`aws_region`).
2. **Edge CDN & Caching:** Cloudflare Enterprise edge presence in Cairo/Alexandria for sub-50ms storefront asset delivery.
3. **Data Protection Safeguards:**
   - AES-256 encryption at rest for all database disks, backups, and S3 buckets.
   - TLS 1.3 in transit with HSTS.
   - PII minimization: Phone numbers are hashed or tokenized for analytics.
   - Merchant is contractually designated as Data Controller; Matjary as Data Processor under a standard Data Processing Agreement (DPA).
4. **Disaster Recovery:** Daily encrypted database backups stored in an isolated secondary storage bucket.

## Consequences
- **Positive:** Low latency to Egyptian consumers (~40-60ms ping), compliant with legal counsel advice.
- **Negative:** Infrastructure variable costs are billed in USD.

