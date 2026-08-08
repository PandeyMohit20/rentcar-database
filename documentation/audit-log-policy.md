# Audit Log Policy

## Purpose
`audit_logs` is the authoritative, **append-only** record of sensitive or compliance-
relevant actions on the platform. It exists to support security, compliance, and
forensic investigations.

## Rules
- **Append-only:** `audit_logs` rows are never updated or deleted in normal operation.
  Only an explicit, privileged and logged maintenance operation may purge them under a
  documented retention policy.
- **No cascade delete:** `audit_logs.user_id` uses `onDelete: SetNull`. Deleting a user
  does **not** delete their audit history; the user reference becomes `NULL`.
- **Immutable actor context:** If the actor is later removed, the audit row retains the
  action, module, entity, entityId, result, metadata, requestId, ipAddress, and userAgent.

## Required fields per audit event
| Field | Description |
|-------|-------------|
| `userId` | Acting user (nullable after user deletion). |
| `action` | e.g. `create`, `update`, `delete`, `login`, `refund`, `approve`. |
| `module` | e.g. `bookings`, `payments`, `refunds`, `rbac`. |
| `entity` | Entity type (e.g. `Booking`). |
| `entityId` | Entity identifier. |
| `result` | e.g. `success`, `failure`, `denied`. |
| `metadata` | JSON string with additional context (optional). |
| `requestId` | Correlates a single request across services/logs. |
| `ipAddress` / `userAgent` | Actor context. |
| `createdAt` | UTC timestamp. |

## Examples of audited events
- RBAC changes (role/permission assignment)
- Money moves (payment, refund, wallet adjustment, commission)
- Booking status changes (confirm, cancel, reject)
- Vendor verification status changes
- Coupon creation / deactivation
- Password / credential changes
- Support ticket escalation or sensitive data access

## What is NOT audited here
User-level activity that is not sensitive (page views, routine reads) belongs in
`activity_logs`. `audit_logs` is reserved for compliance-relevant operations.

## Indexes
- `audit_logs_user_id_idx`
- `audit_logs_action_idx`
- `audit_logs_module_idx`
- `audit_logs_created_at_idx`
- `audit_logs_entity_entity_id_idx`
- `audit_logs_request_id_idx`

## Retention
Retention is governed by the data retention policy (see `data-retention.md`). Audit logs
are typically retained longer than activity logs.
