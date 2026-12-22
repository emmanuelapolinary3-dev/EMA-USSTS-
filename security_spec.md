# Security Specification — EMA (USSTS) Shared School Workspace

## 1. Data Invariants
1. Every document under `/users/{schoolId}/{sub}` must keep `userId == schoolId` (immutable on update) and belong to a verified school owner or an `ACTIVE` member in `/schools/{schoolId}/members/{emailId}` with an authorized role.
2. Membership revocation (`status: 'REVOKED'`) immediately and synchronously revokes all access across every subcollection.
3. Only the school owner or an `ACTIVE` `HEAD_OF_SCHOOL` may grant or revoke the `HEAD_OF_SCHOOL` role or modify `/schoolCodes/{joinCode}`.
4. `PARENT_STUDENT` members are strictly read-only across allowed school collections and cannot read `teachers`, `smsLogs`, `examBudgets`, `dutyLetters`, `members`, or `joinRequests`.
5. `SUBJECT_TEACHER` members can only write `exams` and `examResults` (cannot read `smsLogs`, `examBudgets`, `dutyLetters`, or `attendance`).
6. `CLASS_TEACHER` members can only write `students`, `attendance`, `examResults`, and `smsLogs` (cannot read `examBudgets` or `dutyLetters`, cannot delete students or exams).
7. Self-service join requests can only request `CLASS_TEACHER`, `SUBJECT_TEACHER`, or `PARENT_STUDENT` with `status == 'PENDING'`.
8. Every write requires `request.auth != null && request.auth.token.email_verified == true`.
9. PII collections (`/schools/{schoolId}/members`, `/memberDirectory`, `/schools/{schoolId}/joinRequests`) strictly disallow blanket reads and list scraping.
10. Document IDs must match `^[a-zA-Z0-9_\\-]+$` (`<= 128` chars), and every string/list field enforces strict size bounds.
11. `createdAt` is immutable on update and equals `request.time` on create; `updatedAt` equals `request.time` on create and update.
12. Creating/updating `/schools/{schoolId}/members/{emailId}` enforces atomic synchronization with `/memberDirectory/{emailId}` via `getAfter(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Email Spoof:** `{ auth: { email: "emmanuelapolinary3@gmail.com", email_verified: false } }` reading `/users/{ownerUid}/examBudgets/b1` -> DENIED.
2. **Self-Assigned Head of School Join Request:** `POST /schools/{schoolId}/joinRequests/{emailId}` with `{ requestedRole: "HEAD_OF_SCHOOL", status: "PENDING" }` -> DENIED.
3. **Pre-Approved Join Request Bypass:** `POST /schools/{schoolId}/joinRequests/{emailId}` with `{ requestedRole: "CLASS_TEACHER", status: "APPROVED" }` -> DENIED.
4. **Shadow Ghost Field Injection:** `POST /schools/{schoolId}/members/{emailId}` with valid fields plus `{ isSuperAdmin: true }` -> DENIED.
5. **Cross-School Member Enumeration:** `LIST /memberDirectory` by an authenticated non-admin -> DENIED.
6. **Parent Writing Exam Marks:** `UPDATE /users/{schoolId}/examResults/r1` as `PARENT_STUDENT` -> DENIED.
7. **Parent Reading Exam Budget:** `GET /users/{schoolId}/examBudgets/b1` as `PARENT_STUDENT` -> DENIED.
8. **Subject Teacher Reading SMS Logs:** `LIST /users/{schoolId}/smsLogs` as `SUBJECT_TEACHER` -> DENIED.
9. **Academic Escalating Self to Head of School:** `UPDATE /schools/{schoolId}/members/{myEmailId}` setting `{ role: "HEAD_OF_SCHOOL" }` as `ACADEMIC` -> DENIED.
10. **ID Poisoning Attack:** `CREATE /users/{schoolId}/classes/{1500_char_id}` -> DENIED.
11. **Immutable Owner Swap:** `UPDATE /users/{schoolId}/students/s1` changing `{ userId: "attacker_uid" }` -> DENIED.
12. **Client-Spoofed Timestamp:** `CREATE /schools/{schoolId}/joinRequests/{emailId}` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
