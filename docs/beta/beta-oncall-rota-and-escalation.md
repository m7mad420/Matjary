# Matjary Beta On-Call Rota & Incident Escalation Policy (Phase 1b)

**Document Reference:** `MATJARY-OPS-ONCALL-2026-v1.0`  
**Coverage:** 24/7 Production Monitoring during Beta & Public Launch.  
**Primary On-Call Window:** 09:00–23:00 Africa/Cairo (15-minute response SLA for P1).  
**Secondary Window:** 23:00–09:00 Africa/Cairo (Automated PagerDuty escalation for outage/security events).

---

## 1. Weekly On-Call Engineering Rotation Schedule

| Week | Cycle | Primary On-Call (SRE / BE) | Secondary On-Call (Tech Lead / FE) | Escalation Incident Commander |
|---|---|---|---|---|
| **Week 19** | Beta Wave 1 Onboarding | SRE Lead (Omar Hassan) | Tech Lead (Antigravity TL) | VP Engineering / CEO |
| **Week 20** | Beta Wave 2 & Scaling | Senior BE 1 (Ahmed Samir) | Frontend Lead (Sarah Nour) | SRE Lead |
| **Week 21** | Beta M5 Exit Review | Senior BE 2 (Mahmoud Reda) | SRE Lead (Omar Hassan) | Tech Lead |
| **Week 22** | Public Launch (M6 GA) | SRE Lead + Senior BE 1 (Dual Primary) | Tech Lead + Frontend Lead | VP Engineering |
| **Week 23** | Hyper-care Week 1 | Senior BE 3 (Karim Zaher) | Frontend Lead (Sarah Nour) | SRE Lead |
| **Week 24** | Hyper-care Week 2 | SRE Lead (Omar Hassan) | Senior BE 1 (Ahmed Samir) | Tech Lead |

---

## 2. Escalation Paths & Notification Channels

```mermaid
flowchart TD
    Alert["Automated Alert / Merchant P1 Ticket"] --> PagerDuty["PagerDuty / Slack #ops-alerts"]
    PagerDuty --> Primary["Primary On-Call (SLA: 15 min)"]
    Primary -->|Ack & Mitigated| Resolved["Incident Resolved & Post-Mortem Logged"]
    Primary -->|No Ack in 15 min| Secondary["Secondary On-Call (Tech Lead)"]
    Secondary -->|No Ack in 15 min| IncidentCommander["Incident Commander (VP Eng / CEO)"]
```

- **Slack Channels:**
  - `#ops-alerts` — Automated alerts from Prometheus, Sentry, AWS CloudWatch, and Bosta/Paymob webhooks.
  - `#incident-room` — Dedicated war-room channel spawned during active P1 incidents.
  - `#support-escalations` — Direct triage bridge from Customer Support agents to Engineering On-Call.
- **PagerDuty Service:** `Matjary-Production-Cluster` (Integrated with phone call, SMS, and push notification for P1 triggers).

---

## 3. Incident Severity Levels & Response Targets

1. **P1 (Critical Outage / Data Hazard):**
   - *Examples:* Multi-store outage, database connection exhaustion, payment webhooks failing, security breach.
   - *Target Ack:* ≤ 15 min • *Target Mitigation:* ≤ 2 hours • *Communication:* Status page update every 30 min.
2. **P2 (Degraded Performance / Provider Outage):**
   - *Examples:* Bosta API timeout retry queue filling, delayed SMS OTPs, CSV import slow.
   - *Target Ack:* ≤ 30 min • *Target Mitigation:* ≤ 6 hours • *Communication:* Dashboard alert banner.
3. **P3 (Minor Issue / UI Glitch):**
   - *Examples:* Minor alignment bug in mobile drawer, font loading delay.
   - *Target Ack:* ≤ 2 hours • *Target Mitigation:* Next scheduled bi-weekly hotfix deployment.

