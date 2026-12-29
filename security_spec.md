# Security Specification — Luxury Gifting and Deco Analytics

## Data Invariants
1. **Default-Deny Catch-All**: Any path outside `/analyticsEvents/{eventId}` and `/admins/{userId}` denies all reads and writes.
2. **Write-Only Anonymous Ingestion**: Public shoppers may only `create` strictly validated `analyticsEvents` documents (zero PII, exact key allowlist, bounded string sizes, numeric KES bounds `0..500000`, server timestamp `== request.time`). They can never `get`, `list`, `update`, or `delete`.
3. **Immutable Analytics Records**: Once created, `analyticsEvents` cannot be modified (`allow update: if false;`), preserving audit integrity.
4. **Verified Admin Gate**: Reading, listing, or deleting `analyticsEvents` requires a verified Firebase Auth user whose `email_verified == true` and email matches `marthawambuico@gmail.com` OR who has a trusted marker document at `/admins/$(request.auth.uid)`.
5. **No Self-Assigned Roles**: Clients can never create, update, or delete `/admins/{userId}` documents.

## Dirty Dozen Adversarial Payloads (all rejected with PERMISSION_DENIED)
1. Shadow field injection on `analyticsEvents` (`{ ...validEvent, isAdmin: true }`).
2. Unauthenticated `list` on `/analyticsEvents`.
3. Non-admin authenticated `get` or `list` on `/analyticsEvents`.
4. Email spoofing (`email == "marthawambuico@gmail.com"` with `email_verified == false`).
5. Invalid `eventType` enum (`"sql_injection"`).
6. Oversized `itemLabel` string (> 120 chars).
7. Poisoned document ID (`"../bad id!"` or > 128 chars).
8. Negative or absurd `valueKes` (`-500` or `999999999`).
9. Forged client `createdAt` timestamp (not equal to `request.time`).
10. Attempt to `update` an existing `analyticsEvents` document.
11. Self-promotion write to `/admins/{myUid}` (`{ role: "admin", ... }`).
12. Read attempt against `/otherCollection/secret` (catch-all deny).
