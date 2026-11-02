# Team Charter & Governance

## 1. Project Organization
- **Product Name:** Matjary (متجري)
- **Model:** 2-Week Sprints (Scrum)
- **Team Size:** 11 Core FTEs (Phase 0/1)
  - Product Manager (1)
  - Product Designer (1, Arabic-first UX)
  - Tech Lead / Architect (1)
  - Backend Engineers (3)
  - Frontend Engineers (2)
  - Integrations Engineer (1)
  - QA Engineer (1)
  - DevOps / SRE (1)
  - Part-time: Legal Counsel, Arabic Copywriter, Pen Testing Firm

## 2. Sprint Ceremonies
- **Daily Stand-up:** 10:00 AM Cairo Time (15 mins) on Slack/Huddle. Focus on blockers.
- **Sprint Planning:** Every alternate Sunday, 11:00 AM Cairo Time (90 mins).
- **Backlog Refinement:** Every Wednesday, 2:00 PM Cairo Time (60 mins).
- **Sprint Demo & Review:** Alternate Thursdays, 3:00 PM Cairo Time (60 mins).
- **Retrospective:** Alternate Thursdays, 4:00 PM Cairo Time (45 mins).
- **Monthly Steering Committee:** First Monday of each month with CEO, PM, Tech Lead.

## 3. Definition of Ready (DoR)
A story is ready for sprint backlog commitment when:
1. Linked to explicit SRS requirement IDs (e.g. `FR-CAT-001`).
2. Clear business value and functional acceptance criteria stated.
3. Mobile (360px) and desktop UI/UX designs (in Arabic RTL & English LTR) attached and approved.
4. Data model and API contracts defined (Zod schemas / OpenAPI).
5. Third-party dependencies or mock contracts available.

## 4. Definition of Done (DoD)
A story is completed when:
1. Code is merged to `develop`/`main` via reviewed PR (≥1 peer, 2 for security/payments/tenancy).
2. All CI checks pass: build, lint, TypeScript strict typecheck, security audit.
3. Unit and integration test coverage ≥ 70% on core business logic.
4. Tenant isolation verified: `store_id` enforcement and automated test coverage.
5. Works seamlessly in Arabic RTL and English LTR on mobile screens (≥360px width).
6. Immutable audit logging added for sensitive actions.
7. User documentation or in-app Arabic help copy reviewed.
8. Deployed to staging and formally accepted by Product Owner.

