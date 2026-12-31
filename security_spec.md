# Security Spec — Verdant GP Firestore

## Collections & Access Matrix
| Path | `get` | `list` | `create` | `update` | `delete` |
|---|---|---|---|---|---|
| `/{document=**}` | Deny | Deny | Deny | Deny | Deny |
| `/users/{userId}/private/profile` | Owner only | Deny | Owner + strict schema + `request.time` | Owner + immutable `uid`/`createdAt` + `affectedKeys().hasOnly(...)` | Owner only |
| `/users/{userId}/private/progress` | Owner only | Deny | Owner + strict schema + bounds + `request.time` | Owner + immutable `uid` + strict bounds + `affectedKeys().hasOnly(...)` | Owner only |
| `/leaderboard/{userId}` | Public (non-PII) | Public (`limit <= 100`) | Owner + strict non-PII schema + bounds + `request.time` | Owner + immutable `uid` + strict bounds + `affectedKeys().hasOnly(...)` | Owner only |

## Security Invariants (Eight Pillars)
1. **Default-Deny Catch-All**: `match /{document=**} { allow read, write: if false; }` placed at the top of `match /databases/{database}/documents`.
2. **Ownership Binding**: Every write requires `request.auth != null && request.auth.uid == userId && request.resource.data.uid == userId`.
3. **PII Isolation**: `email`, `provider`, and `username` live solely inside `/users/{userId}/private/profile`. `/leaderboard/{userId}` explicitly forbids unknown keys (`hasOnly`), so PII can never leak publicly.
4. **No Collection Enumeration**: `/users/{userId}` and `/users/{userId}/private/*` set `allow list: if false;`. `/leaderboard` restricts `allow list` to `request.query.limit <= 100`.
5. **Immutable Keys**: `uid` is immutable across all collections; `createdAt` is immutable on `/users/{userId}/private/profile`.
6. **Server Timestamps**: All `createdAt` and `updatedAt` fields must equal `request.time`.
7. **Strict Type & Range Validation**:
   - `coins`: `0..50000000`
   - `unlockedJetIds`: list length `<= 500`
   - `claimedMissions`: list length `<= 200`
   - `adProgress`: map size `<= 200`
   - `dailyStreakDay`: `0..7`
   - `jetsOwned`: `0..500`
   - `missionsDone`: `0..200`
   - `wins`, `adsWatched`: `0..100000`
   - `playTimeSec`: `0..100000000`
   - `dailyStreak`: `0..36500`
   - `stats`: exact 12 allowed keys checked with type & range bounds.
8. **Path ID Hygiene**: `isValidId(userId)` ensures safe path segments (`1..128` chars, alphanumeric + `_-`).

## Dirty Dozen Adversarial Checks
1. Unauthenticated write to `/leaderboard/fake` -> DENIED.
2. Signed-in user A writing to `/leaderboard/userB` -> DENIED.
3. Signed-in user A reading `/users/userB/private/profile` -> DENIED.
4. Signed-in user A listing `/users` or `/users/userA/private` -> DENIED.
5. Injecting `email` or `isAdmin: true` into `/leaderboard/{uid}` -> DENIED (`hasOnly`).
6. Spoofing `uid` field in payload to mismatch path `{userId}` -> DENIED.
7. Mutating `createdAt` on profile update -> DENIED.
8. Passing client-forged `updatedAt` instead of `serverTimestamp()` -> DENIED (`== request.time`).
9. Setting `coins: -50` or `coins: 999999999` -> DENIED.
10. Setting `jetsOwned: 9999` or `missionsDone: 999` -> DENIED.
11. Unbounded `list` query on `/leaderboard` without `limit <= 100` -> DENIED.
12. Passing oversized `unlockedJetIds` list (`> 500`) or `photoUrl` not starting with `https://` -> DENIED.
