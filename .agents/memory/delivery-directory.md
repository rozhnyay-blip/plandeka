---
name: Nova Poshta delivery lookup
description: Scope and rationale for the checkout address directory integration
---
Use Nova Poshta's own public address-directory methods for checkout selection; no shipping-label creation or account access is part of this feature.

**Why:** customers only need to choose a real settlement and delivery address. The directory methods were verified to work without account credentials, so introducing a merchant key solely for search would add unnecessary setup and permissions.

**How to apply:** keep directory lookup server-side. If Nova Poshta changes its authentication requirements, explicitly report the unavailable lookup and use the secure secrets flow rather than embedding a key or silently replacing live results with invented entries.
