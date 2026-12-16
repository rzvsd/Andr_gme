# T-56 Launch readiness
- compileSdk and targetSdk 36 (`android/variables.gradle`), `android.suppressUnsupportedCompileSdk=36` for AGP 8.7.2; CI installs platform 36.
- Name Blind Duel (`capacitor.config.json`, `strings.xml`, `index.html`), versionName 1.0.0.
- `docs/STORE.md` (listing text, rating and data-safety answers, build steps, steps for a person), `docs/PRIVACY.md`, 5 screenshots in `docs/store/` (1920x1080 JPEG).
- `npm run build` passes (`build.txt`). The Gradle build was not run here (no Android SDK in this container): CI and the owner PC must run it.
- Result: open until the Android build passes (A-54).
