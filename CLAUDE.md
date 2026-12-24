# Releasing changes

Every change goes to this repository and must reach Foundry's Update button.

1. Run `python3 tools/bump.py X.Y.Z` with the next version and describe the change in README.md and RELEASE.md.
2. Run `for t in tests/*.mjs; do node "$t" || break; done` and `python3 tools/build.py`.
3. Open a pull request. Merging it to `main` publishes the release that Foundry offers as an update.

Keep the system ID `adnd2e-native`: worlds depend on it. Foundry can download releases only while this repository is public.
