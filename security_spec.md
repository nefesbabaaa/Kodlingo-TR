# KodLingo Firestore Security Specification

## 1. Data Invariants
1. A `/users/{userId}` document can only be read, created, updated, or deleted by the verified account owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. `uid` and `createdAt` on `/users/{userId}` are immutable after creation; `createdAt == request.time` on create, `updatedAt == request.time` on create and update.
3. No PII (`email`, `phone`, `address`) is stored in Firestore.
4. `completedIds` is strictly bounded to `<= 810` items and checked for element type (`size() == 0 || completedIds[0] is string`).
5. `xp` is bounded to `0..1000000`, `streak` and `bestStreak` to `0..36500`, `lastCourseId` is constrained to the 9 known course IDs, and `lastLessonId` matches `^[a-zA-Z0-9_\-]+$`.
6. A `/users/{userId}/drafts/{lessonId}` document cannot exist without a parent `/users/{userId}` document (`exists(...)` Master Gate) and requires `incoming().uid == userId` and `incoming().lessonId == lessonId`.
7. `list` access is denied on `/users` (prevents scraping user IDs) and allowed on `/users/{userId}/drafts` strictly for the owner with `resource.data.uid == request.auth.uid`.
8. All unknown/shadow fields are rejected on create (`hasAll` + `hasOnly`) and on update (`affectedKeys().hasOnly(...)`).

## 2. The "Dirty Dozen" Attack Payloads (All MUST return PERMISSION_DENIED)
1. **Unauthenticated read of `/users/u1`** — `auth = null`.
2. **Cross-user read of `/users/u2` by `u1`** — `auth.uid = 'u1'`.
3. **Unverified email write to `/users/u1`** — `auth.token.email_verified = false`.
4. **Shadow/ghost field on create (`/users/u1`)** — includes `isAdmin: true`.
5. **Identity spoofing on create (`/users/u1`)** — `uid: "u2"`.
6. **Negative or overflow XP on update (`/users/u1`)** — `xp: -50` or `xp: 99999999`.
7. **Forged client timestamp on create/update (`/users/u1`)** — `updatedAt: "2020-01-01"`.
8. **Mutating immutable `createdAt` or `uid` on update (`/users/u1`)**.
9. **Invalid `lastCourseId` enum injection (`/users/u1`)** — `lastCourseId: "hacked"`.
10. **Unbounded `completedIds` array (>810 items) or invalid first element (`[123]`)**.
11. **Oversized `lessonId` / path poisoning on `/users/u1/drafts/a*200` or oversized `code` (>20000 chars)**.
12. **Orphaned draft creation (`/users/u1/drafts/py-1`)** when parent `/users/u1` does not exist, or `list` scraping on `/users`.
