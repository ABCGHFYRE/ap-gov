/* AI grading setup for the FRQ tab.
   Paste your Firebase web app config below (Firebase console → Project settings → Your apps → SDK setup → Config).
   These values are meant to be public; App Check (reCAPTCHA Enterprise) is what stops other sites from using them.
   Leave firebase as null to turn AI grading off: the FRQ tab still works with rubric self-checking. */
window.APGOV_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCfLA_J-gqOK18RZAkpdQkmwdMHjQu07Gg",
    authDomain: "ap-gov-48ab1.firebaseapp.com",
    projectId: "ap-gov-48ab1",
    storageBucket: "ap-gov-48ab1.firebasestorage.app",
    messagingSenderId: "1094284242299",
    appId: "1:1094284242299:web:899e10a6a96d9f75b221de"
  },
  recaptchaEnterpriseKey: "6LcX4EYuAAAAAJOT_8pSej-IRtia6XyFBfTJXNo0",   // reCAPTCHA Enterprise site key used for App Check
  proxyUrl: "https://ap-gov-grader.ykidsy666.workers.dev/",               // Cloudflare grading server (grader-worker.js); used when Firebase is blocked
  model: "gemini-3.5-flash-lite" // Flash-Lite: highest free daily quota (no billing required)
};
