# Security Specification - Attendance System

## Data Invariants
1. A record (Attendance, Overtime, Advance) must belong to a valid user (`userId`).
2. A user can only access (read/write) their own data.
3. Employee IDs used in attendance/overtime/advances must be valid strings.
4. Timestamps for activities must be managed by the server where possible or validated ISO strings.

## The Dirty Dozen Payloads (Red Team Test Cases)

1. **Identity Spoofing**: Creating an employee with `userId` of another user.
2. **PII Leak**: Authenticated User A trying to `get` an employee record belonging to User B.
3. **Ghost Field Update**: Updating an employee with an unrequested field like `isAdmin: true`.
4. **Invalid Type**: Updating `dailyWage` with a string.
5. **State Shortcut**: (Not applicable here as there are few state transitions, but maybe forcing a status not in enum).
6. **Resource Poisoning**: Creating an activity with a 1MB message string.
7. **Negative Values**: Creating an advance with a negative amount.
8. **Orphaned Record**: Creating attendance for a non-existent `userId`.
9. **Timestamp Manipulation**: Forcefully setting `joiningDate` to a future date far beyond reasonable bounds (if guarded).
10. **Unauthorized Query**: User A listing all employees without a `where('userId', '==', UserA_UID)` filter.
11. **ID Poisoning**: Using a 2KB string as a document ID.
12. **Cross-User Delete**: User A trying to delete User B's employee record.

## Test Runner (Simplified Concept)
The tests will ensure that any request where `request.auth.uid != resource.data.userId` or `request.auth.uid != request.resource.data.userId` is rejected.
Also, `isValidEmployee`, `isValidAttendance`, etc., will enforce schema.
