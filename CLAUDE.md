# Storyble

Read `.claude/app-profile.md` first. It covers what the app does, how to run and
test it, how turns work, and the fragile areas.

## Working rules

- Work on a branch and open a pull request. Never push to `main`: it deploys to
  production.
- Before pushing, run the type check and the fast tests:
  `npx tsc --noEmit && npx vitest run --project unit --project api`.
- Every bug fix comes with a test that fails without the fix.
- Don't skip, delete or weaken existing tests.
- Use test data only. Never read `.env` files or touch production data.
- Bugs are tracked in GitHub Issues. Only the owner (`rochaib`) adds the
  `agent:fix` label.
