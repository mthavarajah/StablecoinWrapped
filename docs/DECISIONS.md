# Decisions

Deviations from AGENTS.md made during the build, with the reason for each.

1. **Next.js 16 scaffold without `cacheComponents`.** `create-next-app@latest` (Next 16.5) enables
   `cacheComponents`, which forbids the `runtime` route segment export that §5.1 requires. The app is fully
   dynamic, so the flag was removed and `export const runtime = 'nodejs'` kept.
2. **Scaffold built in a temp folder, then copied in.** `create-next-app` refuses a non-empty directory, and
   this folder already held `AGENTS.md` and the design reference. The Next.js agent-rules block that
   `next dev` writes into `AGENTS.md` is appended at the end of the file.
