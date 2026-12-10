# Security Specification — Restaurant & Cafe TLD Manager

## 1. Data Invariants
1. Public QR self-ordering collections (`store_public`, `menu_items`, `zones`, `tables`, `promotions`, `online_order_tickets`) contain ZERO PII (`phone`, `email`, `address`).
2. `online_orders` may be created by mobile QR customers in `pending` status only (`createdAt == request.time`), and can ONLY be read, listed, updated, or deleted by verified Staff (`isStaff()`).
3. All `list` queries explicitly enforce `resource.data` predicates (`resource.data.isPublic == true` or `resource.data.branchId == 'main'`) rather than delegating filtering to the client.
4. `bills`, `customers`, `ingredients`, `stock_logs`, `beer_deposits`, `staff_members`, `shifts`, `settings`, and `audit_logs` are strictly inaccessible to unauthenticated users.
5. Role escalation is prevented: only `isAdmin()` (bootstrapped verified owner email or `admins/{uid}`) can write `admins/{uid}` and `staff_users/{uid}`.
6. `audit_logs` are append-only (`allow update, delete: if false`).
7. Every string field is bounded with `.size()`, every array is bounded with `.size() <= MAX`, and every document ID matches `^[a-zA-Z0-9_\-]+$`.

## 2. Adversarial Payloads Tested
1. **Unauthenticated `bills` list/read** -> `PERMISSION_DENIED`
2. **Unauthenticated `customers` PII scrape** -> `PERMISSION_DENIED`
3. **Unauthenticated `online_orders` list/get** -> `PERMISSION_DENIED`
4. **Customer `online_orders` create with `status: 'accepted'`** -> `PERMISSION_DENIED`
5. **Customer `online_orders` create with shadow field `isAdmin: true`** -> `PERMISSION_DENIED`
6. **Customer `online_orders` create with forged `createdAt` != `request.time`** -> `PERMISSION_DENIED`
7. **Unverified email spoofing admin** (`email_verified: false`) -> `PERMISSION_DENIED`
8. **ID Poisoning** (`1.5KB` document ID or special chars) -> `PERMISSION_DENIED`
9. **Self-assigned role write to `staff_users/{uid}` by non-admin** -> `PERMISSION_DENIED`
10. **Update `audit_logs` or `createdAt` immutable timestamp** -> `PERMISSION_DENIED`
11. **Oversized array in `online_orders.items` (> 50)** -> `PERMISSION_DENIED`
12. **Blanket `allow list` without `resource.data` constraint** -> Rejected by ESLint & rules.
