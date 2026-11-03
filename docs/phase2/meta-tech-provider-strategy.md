# Phase 2 — Meta WhatsApp Integration Strategy: BSP vs. Direct Tech Provider

| Field | Value |
|---|---|
| **Phase** | Phase 2 — Growth Release |
| **Document** | Meta Business Solution Provider (BSP) vs. Direct Tech Provider Analysis |
| **Recommendation** | Hybrid Path (BSP for Production SLA + Tech Provider Direct Certification in Parallel) |

---

## 1. Context & Trade-Off Analysis

In Phase 1 MVP, Matjary partnered with an authorized WhatsApp Business Solution Provider (BSP) to enable **Embedded Signup**, message sending, and template synchronization without waiting for Meta's multi-month Tech Provider vetting.

| Criteria | Option 1: Continue with Partner BSP | Option 2: Direct Meta Tech Provider | Hybrid Recommendation (Phase 2) |
|---|---|---|---|
| **Setup & Maintenance Overhead** | Minimal (BSP manages infrastructure, webhook fanout, and phone number porting) | Significant (Requires dedicated team to maintain Graph API changes, tier upgrades) | **BSP handles production delivery; Matjary builds direct adapter contract.** |
| **Cost per Message** | Meta conversation fee + small BSP markup (~0.05 EGP) | Meta wholesale conversation fee only (no markup) | **Use BSP during Phase 2; transition to direct when scale reaches 500k msg/month.** |
| **SLA & Support** | 24/7 dedicated enterprise support from local Egyptian BSP rep | Direct Meta developer ticketing (often slow response) | **BSP guarantees < 1hr critical ticket resolution for merchant delivery failures.** |
| **Approval Timeline** | Instant (already active) | 8–12 weeks for enterprise identity and compliance verification | **Run direct application in parallel to secure certification by Month 9.** |

---

## 2. Decision & Architecture Strategy

1. **Immediate Execution:** Continue using the BSP-backed adapter for all Phase 2 WhatsApp features (Shared Team Inbox `FR-WAP-009`, Marketing Broadcasts `FR-WAP-011`, and Merchant Alerts `FR-WAP-017`).
2. **Provider-Agnostic Adapter Pattern:** Keep all WhatsApp interactions strictly decoupled behind the `IWhatsAppAdapter` interface in `integrations/contracts`.
3. **Transition Milestone (Month 9):** When total monthly platform WhatsApp messages exceed 500,000, trigger automated multi-provider failover routing directly to Meta Cloud API.
