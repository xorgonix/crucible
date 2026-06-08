
# Feature 9: Avoid surprising `<base target="_blank">`

Remove this line unless required:

```
<base target="_blank">
```

Reason: this is a single-page app and future links/downloads/internal navigation may behave unexpectedly.

---
# Feature 10: Keep the PWA/service worker minimal

The current Blob-based service worker is acceptable for a rough prototype, but do not expand it.

Either:

Option A: leave it alone.

Or:

Option B: remove service worker registration entirely for now.

Do **not** spend time building a full offline PWA system yet.

---


