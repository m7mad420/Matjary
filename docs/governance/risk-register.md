# Risk Register

| Risk ID | Description | Impact | Likelihood | Mitigation Strategy | Owner |
|---|---|---|---|---|---|
| **RK-01** | High Cash-on-Delivery (COD) refusal and cancellation rate | High | High | Automated WhatsApp interactive confirmation, mobile OTP, phone blocklists, partial online shipping deposit option | PM |
| **RK-02** | WhatsApp messaging policy changes or price spikes by Meta | High | Medium | Provider abstraction layer, SMS fallback, merchant quota metering, pass-through pricing | PM / TL |
| **RK-03** | Delays in Egyptian Telco SMS sender ID registration | Medium | Medium | Use WhatsApp OTP alongside global SMS provider with generic sender | DevOps |
| **RK-04** | Third-party payment or courier API outages | High | Medium | Idempotent queues, retries with exponential backoff, COD resilience | Integrations |
| **RK-05** | Cross-tenant data leakage vulnerability | Critical | Low | PostgreSQL Row-Level Security (RLS), tenant-context middleware, automated isolation suite on every PR | Tech Lead |
| **RK-06** | Currency exchange volatility (EGP vs USD infrastructure costs) | Medium | High | Optimize cloud resources, edge caching, right-size Fargate containers, annual plans | DevOps / CEO |

