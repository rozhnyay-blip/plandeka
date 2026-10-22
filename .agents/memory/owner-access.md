---
name: Owner cabinet access
description: How the shop owner gets into /admin and how to test it without the owner's account
---
Owner access is an email allowlist (OWNER_EMAILS env var, per environment), not Clerk metadata.
**Why:** single-owner shop; dev and prod Clerk user stores are separate, an email list works in both without seeding scripts.
**How to apply:** to test admin endpoints, temporarily set OWNER_EMAILS (development) to a "+clerk_test@example.com" address, create that user + session via the Clerk backend SDK and call the API with a Bearer session token (code 424242 for UI sign-in). Delete the test user and restore OWNER_EMAILS afterwards. Order PL-RWKRBG9V (customer Іван) predates tests — never delete it.
