# Security Specification — EMA (USSTS) Shared School Workspace

## 1. Data Invariants
1. Every document under `/users/{schoolId}/{sub}` must keep `userId == schoolId` (immutable on update) and belong to a verified school owner or an `ACTIVE` member in `/schools/{schoolId}/members/{emailId}` with an authorized role (`role` or `roles` array).
2. Membership revocation (`status: 'REVOKED'`) or deletion immediately and synchronously revokes all access across every subcollection.
3. Only the school owner or an `ACTIVE` `HEAD_OF_SCHOOL` may grant, alter, or delete a `HEAD_OF_SCHOOL` member (checked across both `role` and `roles`), or modify `/schoolCodes/{joinCode}`.
4. `ACADEMIC` admins may manage non-`HEAD_OF_SCHOOL` teachers (assign/edit multi-role scopes, revoke, restore, and delete atomically with `/memberDirectory/{emailId}`). Neither `ACADEMIC` nor `HEAD_OF_SCHOOL` may delete their own active record.
5. `HEAD_OF_SCHOOL` can never be placed inside a shareable direct invite link (`/schools/{schoolId}/invites/{token}`).
6. Direct invite tokens must be high-entropy alphanumeric strings (`20–64` chars), cannot be listed by non-admins, and self-redemption is atomic across `members`, `memberDirectory`, and `invites` (exact role/scope match, single `+1` increment to `usedCount`, automatic deactivation when `usedCount == maxUses`).
7. `PARENT_STUDENT` members are strictly read-only across allowed school collections and cannot read `teachers`, `smsLogs`, `examBudgets`, `dutyLetters`, `members`, `invites`, or `joinRequests`.
8. `SUBJECT_TEACHER` members can only write `examResults` (cannot create/edit/publish/delete `exams` or `students`, cannot read `smsLogs`, `examBudgets`, `dutyLetters`, or `attendance`).
9. `CLASS_TEACHER` members can only write `attendance` (strictly scoped server-side to their `assignedClassId` and `assignedStream` when configured) and `smsLogs` (cannot write `students` or `exams`, cannot read `examBudgets` or `dutyLetters`).
10. Combined-role members (`CLASS_TEACHER` + `SUBJECT_TEACHER`) receive the exact union of those two role permissions and nothing else.
11. Announcement images reject SVG data URIs (`data:image/svg+...`) and enforce an 800KB upper bound to block script injection and storage abuse.
12. CSV result exports neutralize spreadsheet formula injection by prefixing cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading apostrophe (`'`).
13. Every write requires `request.auth != null && request.auth.token.email_verified == true`.
14. PII collections (`/schools/{schoolId}/members`, `/memberDirectory`, `/schools/{schoolId}/joinRequests`) strictly disallow blanket reads and list scraping.
15. Document IDs must match `^[a-zA-Z0-9_\\-]+$` (`<= 128` chars), and every string/list field enforces strict size bounds.
16. `createdAt` is immutable on update and equals `request.time` on create; `updatedAt` equals `request.time` on create and update.

## 2. Adversarial Attack Scenarios
1. **Unverified Admin Email Spoof:** `{ auth: { email: "emmanuelapolinary3@gmail.com", email_verified: false } }` reading `/users/{ownerUid}/examBudgets/b1` -> DENIED.
2. **Self-Assigned Head of School Join Request:** `POST /schools/{schoolId}/joinRequests/{emailId}` with `{ requestedRole: "HEAD_OF_SCHOOL", status: "PENDING" }` -> DENIED.
3. **Pre-Approved Join Request Bypass:** `POST /schools/{schoolId}/joinRequests/{emailId}` with `{ requestedRole: "CLASS_TEACHER", status: "APPROVED" }` -> DENIED.
4. **Shadow Ghost Field Injection:** `POST /schools/{schoolId}/members/{emailId}` with valid fields plus `{ isSuperAdmin: true }` -> DENIED.
5. **Cross-School Member Enumeration:** `LIST /memberDirectory` by an authenticated non-admin -> DENIED.
6. **Parent Writing Exam Marks:** `UPDATE /users/{schoolId}/examResults/r1` as `PARENT_STUDENT` -> DENIED.
7. **Parent Reading Exam Budget:** `GET /users/{schoolId}/examBudgets/b1` as `PARENT_STUDENT` -> DENIED.
8. **Subject Teacher Reading SMS Logs:** `LIST /users/{schoolId}/smsLogs` as `SUBJECT_TEACHER` -> DENIED.
9. **Academic Escalating Self via `roles` Array:** `UPDATE /schools/{schoolId}/members/{myEmailId}` setting `{ role: "ACADEMIC", roles: ["ACADEMIC", "HEAD_OF_SCHOOL"] }` as `ACADEMIC` -> DENIED.
10. **ID Poisoning Attack:** `CREATE /users/{schoolId}/classes/{200_char_id}` -> DENIED.
11. **Immutable Owner Swap:** `UPDATE /users/{schoolId}/students/s1` changing `{ userId: "attacker_uid" }` -> DENIED.
12. **Client-Spoofed Timestamp:** `CREATE /schools/{schoolId}/joinRequests/{emailId}` with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED.
13. **Invite Role Tampering:** Redeeming a `SUBJECT_TEACHER` invite while writing `role: "ACADEMIC"` to `/schools/{schoolId}/members/{emailId}` -> DENIED.
14. **Invite Replay After Exhaustion:** Redeeming an invite where `usedCount >= maxUses` or `active == false` -> DENIED.
15. **Head-of-School Invite Link:** Creating `/schools/{schoolId}/invites/{token}` with `role: "HEAD_OF_SCHOOL"` or `"HEAD_OF_SCHOOL"` inside `roles` -> DENIED.
16. **Academic Deleting Head of School:** `DELETE /schools/{schoolId}/members/{headEmailId}` as `ACADEMIC` -> DENIED.
17. **Cross-Class Attendance Tampering:** `CREATE /users/{schoolId}/attendance/a1` for `classId: "class_B"` by a `CLASS_TEACHER` assigned to `class_A` -> DENIED.
18. **Subject Teacher Publishing Exam:** `UPDATE /users/{schoolId}/exams/e1` setting `{ status: "PUBLISHED" }` as `SUBJECT_TEACHER` -> DENIED.
19. **SVG XSS Announcement Image:** `UPDATE /users/{schoolId}/announcements/active` with `imageDataUrl: "data:image/svg+xml;base64,..."` -> DENIED.
20. **Revoked Member Re-Entry via Old Invite:** Re-redeeming a valid invite while `/memberDirectory/{emailId}` already exists with `status: "REVOKED"` -> DENIED.
