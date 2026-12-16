<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Testing

Test account: log in via the "Mã học viên" tab with student code `TEST` (no password). Use it for any flow that needs a signed-in user.

# Deploy

Always deploy once a goal is done and verified: push straight to `main` — no PR, no waiting for a preview build (the owner approved this). Vercel deploys `main` to production at https://toeicdiary.com (admin: https://admin.toeicdiary.com); a failed build keeps the previous version live. Then check the change live with the `TEST` account.

Build minutes are almost the whole Vercel bill, and each push to `main` builds two projects (web and admin). So:
- Push to `main` once per finished goal, not after each small commit; never push just to retry or redeploy.
- Check locally (tests, type check) before pushing, so a failed build doesn't waste minutes.
- `ignoreCommand` in `vercel.json` skips builds for non-`main` branches and for `.md`/`docs/`-only commits. Keep it.

# Marketing

Before writing any marketing copy, Facebook post, or home-page promo, read `docs/marketing.md` (Khoá 0 subscription is the product to push). Subscription spec: `docs/khoa0-subscription.md`.
