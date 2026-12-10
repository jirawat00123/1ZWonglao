# 1ZWonglao — Phase 1 Revision 5

This branch contains the **tested Phase 1 Responsive App Shell Revision 5** package.

## Branch

`feature/phase-1-responsive-app-shell-rev1`

The app source is stored as a verified TAR.XZ package split into small text parts so it can be retrieved through Git. Run the bootstrap script once from the repository root to expand the source files into the working tree.

## Fresh clone

```powershell
git clone --branch feature/phase-1-responsive-app-shell-rev1 https://github.com/jirawat00123/1ZWonglao.git
cd 1ZWonglao
powershell -ExecutionPolicy Bypass -File .\INSTALL-PHASE-1-REV5.ps1
npm install
npm run dev
```

## Existing local clone

First check that you have no uncommitted work:

```powershell
git status
git fetch origin
git switch --track origin/feature/phase-1-responsive-app-shell-rev1
powershell -ExecutionPolicy Bypass -File .\INSTALL-PHASE-1-REV5.ps1
npm install
npm run dev
```

The installer checks the package SHA-256 before extraction and preserves the existing `.git` directory. It refuses to run when the Git working tree is not clean.

After extraction, the application source files appear as untracked files in your local checkout. Review them, then use `git add` and `git commit` when you are ready to record them locally.

## Phase 1 Revision 5 acceptance

Product-owner local testing on Node.js v26.15.0 reported:

- `npm run lint` — passed; 22 files checked, no diagnostics.
- `npm run validate:content` — passed, including the Adult two-player restriction.
- `npm run typecheck` — passed.
- `npm run test` — passed; 2 test files, 10 tests.
- `npm run build` — passed; Vite production build and PWA generation completed.
- Manual desktop/mobile responsive, General/18+, Settings/SFX, Developer Tools and PWA Offline tests — passed.

## Deferred known issue

Haptics did not produce physical vibration on the tested desktop and mobile devices/browsers. This is recorded for a later fix and does not block the accepted Phase 1 Revision 5 test result.

## Git safety

This is a feature branch only. **No merge into `main` has been performed or authorized.**
