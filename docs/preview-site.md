# Preview site & release flow

```
feature branch ──PR──▶ develop ──(auto)──▶ PREVIEW  https://khoaiistudio.github.io/khoaii-preview/
                          │
                          └──PR──▶ main ──(auto)──▶ PRODUCTION  https://khoaiistudio.github.io/khoaii.studio/
```

| Workflow                        | Runs on                                     | Does                                                |
| ------------------------------- | ------------------------------------------- | --------------------------------------------------- |
| `.github/workflows/ci.yml`      | every pull request into `main` or `develop` | tests + build (check name: **Test & build**)        |
| `.github/workflows/preview.yml` | push to `develop` (= a merged PR)           | tests + build, publishes to the **preview** repo    |
| `.github/workflows/deploy.yml`  | push to `main`                              | tests + build, publishes **production** (unchanged) |

The preview lives in a separate repo (`khoaiistudio/khoaii-preview`), because one
repo can only have one GitHub Pages site. The preview can never overwrite production.
It has "[Preview]" in the browser tab title and is hidden from Google (noindex + robots.txt).

## Day-to-day

1. Work on a branch from `develop`, open a PR into **develop**. CI must pass to merge.
2. Merge → the preview site updates in ~2 minutes. Test it there (phone too).
3. Happy? Open a PR **develop → main**. Merge → production updates.

## One-time setup

### 1. Create the preview repo

GitHub → **New repository** → owner `khoaiistudio`, name `khoaii-preview`, **Public**
(free GitHub Pages needs public), no README. Leave it empty.

### 2. Token (lets develop's workflow push to the preview repo, and nothing else)

The `khoaiistudio` org disables deploy keys, so the workflow uses a fine-grained token.

1. GitHub → your avatar → Settings → Developer settings → Personal access tokens →
   **Fine-grained tokens** → **Generate new token**
   (https://github.com/settings/personal-access-tokens/new)
   - Token name: `khoaii-preview deploy`
   - Expiration: 1 year (put a reminder in your calendar to renew it)
   - Resource owner: **khoaiistudio**
   - Repository access: **Only select repositories** → `khoaii-preview` (only this one!)
   - Permissions → Repository permissions → **Contents: Read and write**
     (Metadata: Read-only is added automatically). Nothing else.
   - Generate, and copy the token (`github_pat_…`). It's shown only once.
2. `khoaii.studio` → Settings → Secrets and variables → Actions → **New repository secret**
   - Name: `PREVIEW_TOKEN`
   - Secret: paste the token

**Renewing:** when it expires the preview workflow fails at "Publish". Generate a new
token the same way and update the `PREVIEW_TOKEN` secret. If it ever leaks, delete it on
the Fine-grained tokens page; it can only touch `khoaii-preview`, never production.

### 3. Run the first preview

`khoaii.studio` → Actions → **Deploy preview (develop)** → Run workflow → branch `develop`.
This creates the `gh-pages` branch in `khoaii-preview`.

### 4. Turn on Pages for the preview repo

`khoaii-preview` → Settings → Pages → Source: **Deploy from a branch** →
branch `gh-pages`, folder `/ (root)` → Save. Wait a minute, then open
https://khoaiistudio.github.io/khoaii-preview/

### 5. Protect `develop` the same way as `main`

Done: the `protect-main` ruleset targets both the default branch (`main`) and `develop`.
For reference, how it was set up:

`khoaii.studio` → Settings → **Rules → Rulesets** (or **Branches** for classic rules).

- **If `main` is protected by a ruleset:** open it → Target branches → **Add target** →
  Include by pattern → `develop` → Save. Both branches now share the exact same rules.
- **If `main` uses a classic branch protection rule:** Branches → **Add classic branch
  protection rule** → pattern `develop` → tick the same boxes as `main`'s rule.

Recommended for both branches:

- ✅ Require a pull request before merging
- ✅ Require status checks to pass → add **Test & build** (it shows up after the first PR)
- ✅ Block force pushes · ✅ Restrict deletions

### 6. (Optional) Make `develop` the default branch

Settings → General → Default branch → `develop`, so new PRs target develop automatically.
