# AP Gov study app

Study guide, quiz, flashcards, sorting drills, and practice FRQs for the current AP Gov test.
Live site: https://abcghfyre.github.io/ap-gov/

## Files
- `index.html` – the whole app (rewritten for each new test).
- `config.js` – AI grading setup for the FRQ tab. Stays the same between tests.

## Turning on AI FRQ grading (Gemini via Firebase AI Logic)
1. In the Firebase console, create a project → **AI Logic** → Get started → **Gemini Developer API**.
2. Register a **web app** and copy its `firebaseConfig` into `config.js`.
3. **App Check** → register the web app with **reCAPTCHA Enterprise**, add `abcghfyre.github.io` as an allowed domain, and paste the site key into `recaptchaEnterpriseKey`. Firebase enforces App Check for AI Logic, so grading is blocked without it.

With `firebase: null`, the FRQ tab still works using the rubric self-check.
