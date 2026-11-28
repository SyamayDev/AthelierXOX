# Security Specification — Atelier OXO

## 1. Data Invariants

1. **Identity & Ownership**:
   - Every `/users/{userId}` document belongs exclusively to `request.auth.uid == userId`, contains zero PII (`email` is never stored in Firestore), and validates `uid == request.auth.uid`.
   - Every `/games/{gameId}` document must be created by an authenticated, email-verified user whose UID equals `playerXId` and is present in `participants`.
   - `playerXId`, `id`, `mode`, `aiDifficulty`, and `createdAt` are immutable after match creation.
2. **Share Code & Path Integrity**:
   - `gameId` must match `^[A-Z0-9]{4,16}$` and equal `incoming().id`.
   - `eventId` must match `^evt_[0-9]+$` and equal `'evt_' + string(incoming().seq)`.
3. **Bounded Participants & Access Control**:
   - `participants` is a bounded list of 1 or 2 valid UID strings (`size() >= 1 && size() <= 2`).
   - Only `playerXId` or `playerOId` (via `request.auth.uid in existing().participants`) can append events, change match outcome, or archive a match.
   - `list` queries on `/games` and `/games/{gameId}/events` strictly enforce `request.auth.uid in resource.data.participants` with zero `get()` calls.
4. **Event Sourcing & Atomic Synchronization**:
   - Events in `/games/{gameId}/events/{eventId}` are strictly **append-only and immutable** (`update` and `delete` are forbidden).
   - Appending an event MUST occur atomically in a Firestore batch alongside updating the parent `/games/{gameId}` document (`eventCount == existing().eventCount + 1`), verified bilaterally via `existsAfter(...)` on the parent update and `getAfter(...)` on the event create.
   - `MOVE` events require `cell in [0..8]`, `player in ['X', 'O']`, and `targetSeq == -1`.
   - `ROLLBACK` events require `cell == -1`, `player == 'SYSTEM'`, and `targetSeq >= 0 && targetSeq < seq`.
5. **Terminal State Locking**:
   - Once `/games/{gameId}` transitions to `status == 'archived'`, all subsequent updates to the game document and creates to its `events` subcollection are denied.
6. **Temporal Integrity**:
   - `createdAt == request.time` on create; `updatedAt == request.time` on create and update.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Match Create**: `{ id: "ABC123", playerXId: "victim-uid", ... }` by `attacker-uid` -> **PERMISSION_DENIED**.
2. **Ghost / Shadow Field Injection**: `{ ..., isAdmin: true }` on `/games/{gameId}` or `/users/{userId}` -> **PERMISSION_DENIED** (`keys().hasOnly(...)`).
3. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a game -> **PERMISSION_DENIED**.
4. **Orphaned Event Write**: Creating `/games/ABC123/events/evt_1` directly without atomically incrementing parent `eventCount` -> **PERMISSION_DENIED** (`getAfter` mismatch).
5. **Out-of-Sequence Event Poisoning**: Creating `/games/ABC123/events/evt_99` when parent `eventCount` only increments to `2` -> **PERMISSION_DENIED**.
6. **Event History Tampering**: Updating or deleting an existing `/games/ABC123/events/evt_1` -> **PERMISSION_DENIED** (`allow update, delete: if false`).
7. **Hostile Takeover of Active Match**: Third-party `attacker-uid` calling join on a match where `status == 'active'` or `playerOId != ''` -> **PERMISSION_DENIED**.
8. **Invalid Board Cell Poisoning**: Creating `MOVE` event with `cell: 99` or `cell: -5` -> **PERMISSION_DENIED**.
9. **Rollback to Future Sequence**: Creating `ROLLBACK` event with `targetSeq: 10` when `seq: 3` -> **PERMISSION_DENIED**.
10. **Terminal State Resurrection**: Updating or appending events to a `/games/{gameId}` whose `status == 'archived'` -> **PERMISSION_DENIED**.
11. **Client Timestamp Forgery**: Creating a game or event with a backdated `createdAt` instead of `request.time` -> **PERMISSION_DENIED**.
12. **Blanket Query Scraping**: Calling `getDocs(collection(db, 'games'))` or `getDocs(collection(db, 'games/ABC123/events'))` without `where('participants', 'array-contains', uid)` -> **PERMISSION_DENIED**.
