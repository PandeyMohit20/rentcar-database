# Database Security

## Principles
- **Least privilege** — database users get the minimum permissions needed.
- **Defense in depth** — network, authentication, application, and data layers.
- **No secrets in code** — credentials only via environment variables; never committed.

## Credential & Connection Security
- `DATABASE_URL` is read from the environment (`.env`), which is gitignored.
- Never commit `.env` or real credentials.
- Use a dedicated database user per environment (dev / staging / prod) with restricted
  grants.
- Prefer TLS for remote connections (`?ssl-mode=REQUIRED` in the connection string where
  supported).

## Sensitive Data Handling
| Data | Storage |
|------|---------|
| Passwords | `passwordHash` — hashed (bcrypt/argon2/scrypt). **Never plaintext.** |
| OTP | `codeHash` — hashed. **Never plaintext.** |
| Refresh tokens | `tokenHash` — hashed. **Never raw.** |
| Session tokens | `sessionTokenHash` — hashed. **Never raw.** |
| Payment secrets / API keys | **Never stored in the database.** Use an external secrets manager. |

The seed only creates a demo admin when `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env
vars are set, and it hashes the password. Placeholder credentials are never created.

## RBAC
- Sensitive operations (payments, refunds, wallet adjustments, audit export, settings)
  are gated by `Role`/`Permission` via `user_roles` and `role_permissions`.
- System roles are `isSystem = true` and protected from deletion.

## Audit
- All sensitive actions are recorded in `audit_logs` (append-only, `SetNull` on user
  delete so history is preserved).

## Data Protection
- `metadata` fields in logs may contain JSON but must **not** contain passwords, tokens,
  or full payment card data.
- Financial computations use `Decimal` to avoid floating-point error.

## Backup Security
- Backups must be encrypted at rest and in transit.
- Restore/test environments must never contain production credentials.
- See `backup-recovery.md` for the strategy.

## Hardening List
- [x] No plaintext secrets in schema or seed.
- [x] `.env` gitignored.
- [x] Hashed OTP / session / refresh tokens.
- [x] RBAC roles & permissions.
- [x] Append-only audit logs.
- [x] Decimal for money.
- [ ] TLS on remote connections (environment-specific).
- [ ] Secrets manager for provider keys (backend phase).
