# Known limitations — read before submission

This repository is an educational local-first implementation. It is not truthful to claim every cloud/provider requirement is complete.

1. Cloud VM/managed hosting, DNS, HTTPS, CDN, private production DB, managed backups, monitoring dashboards and public live URLs are not provisioned.
2. Payment and shipping are local sandbox contracts. No real money, shipment label, tracking provider, refund provider or financial settlement is executed.
3. Email delivery and object storage are not connected to external providers. Add adapters and contract tests when credentials are available.
4. The sample webhook signature is an HMAC over the serialized JSON request body. Production providers may require signing exact raw bytes, timestamp tolerance, key rotation and provider-specific event verification.
5. JWT access tokens are short-lived, but refresh-token rotation and server-side revocation are not implemented.
6. Product images/uploads are not implemented; no upload route should be exposed without file validation and scanning.
7. Automated tests are a baseline, not full coverage of every failure mode listed in the project brief. Run the two-customer concurrency and duplicate event simulations and add regression tests.
8. CI validates core builds/tests but does not publish images or deploy to staging/production.
9. The web UI is a functional demo surface, not a fully polished production seller/warehouse/support portal. Some operations are available through API rather than dedicated UI screens.
10. `prisma db push` is used for frictionless local setup. Generate and review versioned Prisma migrations before shared/staging/production use.

Document these boundaries during the live technical review rather than describing a mock as a completed integration.
