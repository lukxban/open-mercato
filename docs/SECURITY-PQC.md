# Post-quantum cryptography (PQC) readiness

Status of public-key cryptography in this repository relative to the
project allowlist. **Documentation only** — no crypto migrations are
implied by this file.

## Allowlist

Only these algorithms are treated as acceptable for new or migrated
public-key use:

| Algorithm | Notes |
|-----------|--------|
| **NIST P-384** | Classical elliptic curve (stopgap where peers allow) |
| **RSA-3072** | Classical RSA at ≥3072-bit modulus (stopgap) |
| **ML-KEM\*** | NIST post-quantum key encapsulation (any approved ML-KEM parameter set) |
| **ML-DSA\*** | NIST post-quantum signatures (any approved ML-DSA parameter set) |

Everything else with in-repo evidence (including **P-256**, **Ed25519**,
**RS256** / RSA-SHA256 below 3072-bit pinning, and classical-only TLS) is
a finding until replaced or explicitly constrained by an external peer.

**Not** in scope as PK findings: HMAC / SHA-256 session tokens, Stripe
webhook HMAC, and similar symmetric or hash-only constructions.

## Findings in this repository

| Category | Algorithm | Location | Severity | Notes |
|----------|-----------|----------|----------|-------|
| Signature | **RS256** / RSA-SHA256 | `packages/core/src/modules/communication_channels/lib/gmail-pubsub-jwt.ts` (+ tests) | high | Google Pub/Sub push JWT verification; alg floor set by Google |
| Signature | **ES256** / **P-256** | `packages/channel-apns/.../apnsTestKey.ts`; APNs `.p8` path; related test fixtures | high | Apple APNs signing uses P-256 by protocol constraint |
| Signature | WebAuthn / passkeys (**ES256** / **P-256** typical) | `packages/enterprise/.../PasskeyProvider.ts` (+ P-256 tests under enterprise security) | high | MFA passkeys; not ML-DSA |
| Dep / type union | `ed25519` \| `rsa` | `packages/shared/src/modules/integrations/types.ts` | medium | Classical-only option set for integration algorithms |
| TLS | Platform / Dockerfile classical TLS | `Dockerfile` (`ca-certificates`) and deployment edge | medium | No hybrid KEX (e.g. X25519MLKEM768) configured in-repo |

### Allowlisted algorithms present

| Algorithm | Present in-repo? |
|-----------|------------------|
| P-384 | **No** |
| RSA-3072 (explicit pin) | **No** |
| ML-KEM\* | **No** |
| ML-DSA\* | **No** |

## Next steps

Do **not** change production crypto until an explicit migration go-ahead.
Prefer library and config upgrades; never hand-roll crypto.

1. **TLS 1.3 hybrid (X25519MLKEM768)** — When the deployment runtime /
   reverse proxy supports hybrid key exchange, enable it for Open Mercato
   HTTPS termination and document any platform gap if hybrid groups are
   unavailable.
2. **External-alg constrained signatures** — Gmail Pub/Sub (RS256), Apple
   APNs (ES256/P-256), and WebAuthn/passkeys remain peer-constrained.
   Track vendor PQ JWT / APNs / passkey support; pin allowlisted
   algorithms when offered. Do not break interoperability with unilateral
   ML-DSA switches.
3. **Integration type union** — Extend
   `packages/shared/src/modules/integrations/types.ts` beyond
   `ed25519 | rsa` when PQ (or allowlisted classical) options exist.
4. **Stopgaps only if required** — Prefer **P-384** or **RSA-3072** over
   weaker classical choices when a peer still cannot negotiate ML-\*.

## Related

- Root vulnerability reporting process: [`SECURITY.md`](../SECURITY.md)
