# Publication and recovery after the attribution rewrite

The publishable checkout is the isolated `corrected` directory on `feature/issue-9-final-submission`. The original working repository remains available for comparison. The `audit.git` directory and `original-history.bundle` are private verification and recovery artifacts. Never publish them or mirror their refs.

## Review the candidate

From the corrected checkout:

```powershell
git status --short --branch
git for-each-ref --format='%(objectname) %(refname)'
git fsck --full --no-reflogs
git log -1 --format='%B'
git log -1 --format='%(trailers:key=Co-authored-by,valueonly)'
git diff --check HEAD^ HEAD
git diff --stat HEAD^ HEAD
```

Compare `docs/attribution-commit-map.csv` with the private bundle and source-ref inventory. The `corrected` checkout has one local branch. The five historical attribution classifications are recorded as confirmed in `docs/attribution-addendum.md`. Confirm the assessment receipt date, finish the conversation records and personal reflection, and prepare the submitted revision.

## Publish after Varun authorizes it following independent review

A new empty public repository keeps the corrected history separate and avoids replacing existing branches. After Varun creates it and supplies the URL, run these from the corrected checkout. Replace the URL parameter with the approved new repository.

```powershell
$publishUrl = 'https://github.com/<owner>/<new-empty-repository>.git'
$branch = 'feature/issue-9-final-submission'
$release = git rev-parse "refs/heads/$branch"
$advertised = git ls-remote --heads --tags $publishUrl
if ($LASTEXITCODE -ne 0 -or $advertised) { throw 'Expected an accessible, empty publication repository.' }
git push --dry-run $publishUrl "refs/heads/${branch}:refs/heads/main"
if ($LASTEXITCODE -ne 0) { throw 'Dry run failed.' }
git push $publishUrl "refs/heads/${branch}:refs/heads/main"
if ($LASTEXITCODE -ne 0) { throw 'Publication failed.' }
$remoteMain = git ls-remote $publishUrl refs/heads/main
if ($LASTEXITCODE -ne 0 -or ($remoteMain -split '\s+')[0] -ne $release) { throw 'Published hash differs.' }
git clone --single-branch --branch main $publishUrl event-ticket-published-review
git -C event-ticket-published-review rev-parse HEAD
```

Verify the public repository and final CI from the published hash before submitting its URL. A replacement of an existing remote requires separate authorization after review, maintenance coordination, an inventory of all refs and open pull requests, and a fresh exact expected tip for every authorized update. A force-push can disrupt checkouts and integrations. Previous commit URLs, signatures, PR comparisons and Actions remain tied to the original hashes. Avoid broad mirror pushes, automatic ref deletion, or publishing the original recovery bundle.

## Create and verify a submission bundle

Run after all submission files have been committed on the corrected branch. Create the bundle in its parent directory. Replace the filename with Varun's full name. The explicit ref captures full ancestry, while excluding any backup or unrelated refs.

```powershell
$submission = Join-Path (Split-Path (Get-Location) -Parent) '<your-full-name>.bundle'
$branch = 'feature/issue-9-final-submission'
if (git status --porcelain) { throw 'Commit and review submission files first.' }
$expected = git rev-parse "refs/heads/$branch"
git bundle create $submission "refs/heads/$branch"
if ($LASTEXITCODE -ne 0) { throw 'Bundle creation failed.' }
git bundle verify $submission
if ($LASTEXITCODE -ne 0) { throw 'Bundle verification failed.' }
git bundle list-heads $submission
git clone --single-branch --branch $branch $submission bundle-submission-review
if ($LASTEXITCODE -ne 0) { throw 'Bundle clone failed.' }
if ((git -C bundle-submission-review rev-parse HEAD) -ne $expected) { throw 'Bundle tip differs.' }
git -C bundle-submission-review fsck --full
```

Use only the release bundle for the official upload. The explicit branch selects the entire corrected ancestry. In this one-ref checkout it contains the same release history as the assessment's `--all` command, which can also be used after checking the ref inventory.

## Recover the original history privately

From the directory that contains the private bundle, choose a new empty recovery path:

```powershell
$backup = (Resolve-Path -LiteralPath '.\original-history.bundle').Path
$recovery = Join-Path (Get-Location) 'original-recovery.git'
if (Test-Path -LiteralPath $recovery) { throw 'Choose a new path.' }
git init --bare $recovery
git -C $recovery bundle verify $backup
if ($LASTEXITCODE -ne 0) { throw 'Verification failed.' }
git -C $recovery fetch --no-tags $backup '+refs/*:refs/*'
if ($LASTEXITCODE -ne 0) { throw 'Recovery failed.' }
git -C $recovery symbolic-ref HEAD refs/heads/feature/issue-9-final-submission
git -C $recovery fsck --full
git -C $recovery rev-parse HEAD
```

Expected original tip is `03ab39cab05b9755101fc55630a1ef53dc0977b8`. Keep this recovery repository offline. Restoring refs here leaves the corrected candidate intact.
