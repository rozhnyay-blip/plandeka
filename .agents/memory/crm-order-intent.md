---
name: CRM order delivery intent
description: The owner expects individual orders in the chosen CRM, not only sales summaries.
---

The owner clarified: “Так щоб замовленя ішли і в срм”. New orders must remain on this shop and also reach the chosen custom «Моє» CRM. Aggregate statistics alone do not satisfy this request.

**Why:** The owner explicitly clarified the required outcome after the statistics integration was discussed.

**How to apply:** Treat order-level delivery as the primary integration requirement. Do not automatically backfill historical customer orders; that is a separate transfer requiring the owner's approval.

## Check supplied configuration before requesting it again

CRM setup text may contain the correct endpoint together with labels or a code example, rather than a bare URL. Distinguish a formatting problem from missing credentials or rejected authorization.

**Why:** The owner had already supplied the URL and token; a strict bare-URL parser rejected the copied setup text and led to an unnecessary repeat request.

**How to apply:** Diagnose only safe metadata, never print stored values. An embedded endpoint is acceptable only when it is unambiguous and passes the same trusted-origin and API-path checks. An HTTP 401 after parsing succeeds is a separate receiving-CRM authorization issue, not evidence that the owner omitted the URL.

Before attributing a 401 to a receiver defect, also check safe token-format metadata: a URL accidentally supplied as a Bearer token can produce the same error. A successfully parsed endpoint does not validate the credential. Request only the field that actually needs correction, and explain the difference between an endpoint address and an access token without revealing either stored value.

Setup fragments can arrive in the token field too. A valid credential embedded in an explicit Authorization header must not be sent as the whole header example.

**Why:** A real CRM credential was accepted only after extracting it from the copied header configuration; repeated token-entry requests and assumptions about a CRM-side defect were unnecessary.

**How to apply:** Normalize a single explicit Bearer credential or quoted token assignment inside the server process, without exposing it. Reject ambiguous snippets, URL-valued tokens, and placeholders; do not try arbitrary credential variations.
