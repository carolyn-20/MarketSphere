# Security controls and review checklist

Included controls:
- Password hashing with bcrypt.
- Short-lived JWT access tokens; server-side role guards.
- Seller ownership checks before product updates.
- Customer order reads are limited to their own records; support/admin roles have elevated access.
- Zod validation on key write endpoints.
- Helmet headers, bounded JSON body size, CORS allow-list default, and API rate limit.
- HMAC-SHA256 webhook verification with timing-safe comparison and unique event IDs.
- Idempotency keys for checkout and warehouse stock adjustments.
- Synthetic demo data and local-only secrets.

Known hardening work before any internet-facing deployment:
- Add refresh-token rotation, session revocation and key rotation.
- Replace permissive local CORS origin with exact production origins.
- Use managed secrets, TLS, private database networking and least-privilege DB credentials.
- Add upload MIME/size scanning and malware checks before enabling user uploads.
- Add CSRF strategy if moving to cookie-based sessions.
- Add audit review/retention policy, dependency scanning, SAST/DAST and penetration testing.
- Ensure raw webhook bytes are signed exactly as provider specifies; the local JSON-stringified body adapter is a demo contract, not universal provider compatibility.
