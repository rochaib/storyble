# Medicode automation: one-time setup

Two workflows run medicode on its own:

| Workflow | When | What |
|---|---|---|
| `medicode-fix.yml` | You add `agent:fix` to an issue | medicode fixes it and opens a pull request, then fix-verifier checks it and posts its verdict. One at a time: each waits for the one before it. No daily limit |
| `medicode-daily.yml` | Every day at 07:17 UTC (or by hand) | Triage of new reports, then the bug dashboard (#3) is rebuilt |

They run on your Claude plan, and act on GitHub as a **medicode GitHub App**, so
their comments, commits and pull requests show as the app, not as you. Nothing
is merged or deployed: that stays with you.

## 1. Protect `main` (do this first)

The app can push branches, so `main` needs a rule that only pull requests can
change it. Settings → Rules → Rulesets → **New branch ruleset**:

- Name: `main`, Enforcement: **Active**
- Bypass list: **Repository admin** (you)
- Target branches: **Include default branch**
- Rules: **Restrict deletions**, **Require a pull request before merging**,
  **Block force pushes**

## 2. Create the medicode GitHub App

github.com → Settings → Developer settings → GitHub Apps → **New GitHub App**:

- Name: something like `rochaib-medicode` (it shows on comments as
  `rochaib-medicode[bot]`)
- Homepage URL: `https://github.com/rochaib/more-ai`
- Webhook: **untick Active**
- Repository permissions: **Contents: Read and write**, **Issues: Read and
  write**, **Pull requests: Read and write** (Metadata: Read-only is automatic)
- Where can it be installed: **Only on this account**

Then on the app's page:

1. Note the **App ID**.
2. **Generate a private key** (a `.pem` file downloads).
3. **Install App** → only select repositories → `storyble` and `more-ai`.

## 3. Create a Claude token

On your computer, with Claude Code installed:

```bash
claude setup-token
```

It prints a long-lived token for your Claude subscription.

## 4. Add three repository secrets

Storyble → Settings → Secrets and variables → Actions → **New repository
secret**:

| Name | Value |
|---|---|
| `CLAUDE_CODE_OAUTH_TOKEN` | the token from step 3 |
| `MEDICODE_APP_ID` | the App ID from step 2 |
| `MEDICODE_APP_PRIVATE_KEY` | the whole contents of the `.pem` file |

Then delete the `.pem` file from your computer.

## 5. Try it

Actions → **Medicode — daily triage** → **Run workflow**. It should rebuild the
dashboard (#3). Then add `agent:fix` to a bug: the **Medicode — fix** run's
transcripts are kept as an artifact for 14 days.

## Turning it off

Actions → pick the workflow → **⋯ → Disable workflow**. Or delete the
`CLAUDE_CODE_OAUTH_TOKEN` secret, which stops both.
