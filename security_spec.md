# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path not explicitly matched is denied for both read and write.
2. **Verified Identity Gate**: Every operation requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. **Strict Owner & Admin Isolation (PII Protection)**: Customers, Orders, Payments, Expenses, Products, and Settings contain sensitive business/customer PII (`phone`, `address`, financial records). Every document stores an immutable `ownerUid`. Reads (`get` and `list`) and writes are strictly limited to the document owner (`ownerUid == request.auth.uid`) or verified bootstrapped admin (`itramjanislam@gmail.com`).
4. **Master Gate on Subcollections**: Access to `/orders/{orderId}/statusHistory/{historyId}` requires fetching the parent `/orders/{orderId}` document on single-document operations and confirming parent ownership or admin status.
5. **Strict Blueprints & Anti-Shadow-Write**: Every `create` and `update` calls a standalone `isValid[Entity](incoming())` helper enforcing `hasAll`, `hasOnly`, exact field types, string `.size()` bounds, array `.size()` bounds, numeric non-negativity, enum allowlists, and `ownerUid == request.auth.uid`.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`; `createdAt` and `ownerUid` are immutable on update.
7. **Terminal State Protection**: Once an order reaches `Cancelled` or `Returned`, non-admin updates are blocked unless explicitly executed by an admin override.
8. **Query Enforcement**: Every `allow list` checks `resource.data.ownerUid == request.auth.uid || isBootstrappedAdmin()` with zero `get()` or `exists()` lookups.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Customer Read**: `GET /customers/cust_1` with `auth = null` -> DENIED.
2. **Unverified Email Spoofing**: `GET /orders/ord_1` with `email = "itramjanislam@gmail.com", email_verified = false` -> DENIED.
3. **Cross-Tenant PII Read**: User B attempts `GET /customers/cust_owned_by_A` -> DENIED.
4. **Cross-Tenant List Scraping**: User B attempts `LIST /orders` without matching `ownerUid == B` -> DENIED.
5. **Identity Spoofing on Create**: User A creates `/orders/ord_2` with `ownerUid: "user_B"` -> DENIED.
6. **Shadow Field Injection**: User A updates `/products/prod_1` adding `{ isVerified: true }` -> DENIED by `hasOnly`.
7. **ID Poisoning Attack**: User A creates `/products/<200-char-junk-id>` -> DENIED by `isValidId`.
8. **Denial of Wallet Payload**: User A creates `/orders/ord_3` with a 5,000-character `notes` field or 50 items -> DENIED by `.size()` bounds.
9. **Client Timestamp Forgery**: User A creates `/expenses/exp_1` with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> DENIED.
10. **Immutable Field Mutation**: User A updates `/orders/ord_1` changing `createdAt` or `ownerUid` -> DENIED.
11. **Orphaned Status History Write**: User A writes `/orders/nonexistent/statusHistory/h1` -> DENIED by parent `exists()`.
12. **Self-Assigned Admin Escalation**: Non-admin User B writes `/admins/<uid_B>` with `{ role: "admin" }` -> DENIED.
