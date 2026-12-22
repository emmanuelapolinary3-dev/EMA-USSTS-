/**
 * Phase 0 Security Test Matrix — EMA (USSTS) Shared School Workspace
 * Documents and verifies all 12 "Dirty Dozen" adversarial scenarios against firestore.rules.
 * Run against the Firebase Local Emulator Suite when @firebase/rules-unit-testing is installed.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unverified admin email spoof',
    operation: 'GET /users/{schoolId}/examBudgets/b1',
    auth: { uid: 'spoof-uid', email: 'emmanuelapolinary3@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-assigned HEAD_OF_SCHOOL in join request',
    operation: 'CREATE /schools/{schoolId}/joinRequests/attacker_gmail_com',
    payload: { requestedRole: 'HEAD_OF_SCHOOL', status: 'PENDING' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Pre-approved join request bypass',
    operation: 'CREATE /schools/{schoolId}/joinRequests/attacker_gmail_com',
    payload: { requestedRole: 'CLASS_TEACHER', status: 'APPROVED' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field on member creation',
    operation: 'CREATE /schools/{schoolId}/members/new_gmail_com',
    payload: { role: 'CLASS_TEACHER', status: 'ACTIVE', isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Scraping memberDirectory list',
    operation: 'LIST /memberDirectory',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Parent modifying exam results',
    operation: 'UPDATE /users/{schoolId}/examResults/r1',
    role: 'PARENT_STUDENT',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Parent reading exam budgets',
    operation: 'GET /users/{schoolId}/examBudgets/b1',
    role: 'PARENT_STUDENT',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Subject teacher reading SMS logs',
    operation: 'LIST /users/{schoolId}/smsLogs',
    role: 'SUBJECT_TEACHER',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Academic escalating role to HEAD_OF_SCHOOL',
    operation: 'UPDATE /schools/{schoolId}/members/academic_gmail_com',
    role: 'ACADEMIC',
    payload: { role: 'HEAD_OF_SCHOOL' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID poisoning > 128 chars',
    operation: 'CREATE /users/{schoolId}/classes/' + 'A'.repeat(200),
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable userId swap on student update',
    operation: 'UPDATE /users/{schoolId}/students/s1',
    payload: { userId: 'attacker_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client-spoofed createdAt timestamp',
    operation: 'CREATE /schools/{schoolId}/joinRequests/user_gmail_com',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
] as const;
