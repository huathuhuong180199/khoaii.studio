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

### 2. Deploy key (lets develop's workflow push to the preview repo, and nothing else)

A key pair was generated for you (`id_ed25519` = private, `id_ed25519.pub` = public).

- **Public half** → `khoaii-preview` → Settings → Deploy keys → **Add deploy key**
  - Title: `khoaii.studio preview workflow`
  - Key: contents of `id_ed25519.pub`
  - ✅ **Allow write access**
- **Private half** → `khoaii.studio` → Settings → Secrets and variables → Actions →
  **New repository secret**
  - Name: `PREVIEW_DEPLOY_KEY`
  - Secret: the whole contents of `id_ed25519` (including the `-----BEGIN…` / `-----END…` lines)

Then delete both key files from your computer. If the key ever leaks, delete the deploy
key in `khoaii-preview` and make a new pair (`ssh-keygen -t ed25519 -N "" -f id_ed25519`).

### 3. Run the first preview

`khoaii.studio` → Actions → **Deploy preview (develop)** → Run workflow → branch `develop`.
This creates the `gh-pages` branch in `khoaii-preview`.

### 4. Turn on Pages for the preview repo

`khoaii-preview` → Settings → Pages → Source: **Deploy from a branch** →
branch `gh-pages`, folder `/ (root)` → Save. Wait a minute, then open
https://khoaiistudio.github.io/khoaii-preview/

### 5. Protect `develop` the same way as `main`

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
