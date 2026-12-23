# TrustLink Android release checklist

Keep production closed until the following checks pass. This branch changes both the API and the app. Deploy the API first. A successful GET /api/health checks reachability only.

## 1. Prepare the services

- Reconcile local-only work with GitHub before merging. In particular, check worker profile edits, native configuration and any real-data training scripts. Never commit signing keys, Firebase Admin credentials, production tokens, APKs or personal training data.
- Use Node 22 or 24. In server run `npm ci`, `npm test` and `npm start`. Set NODE_ENV=production, MONGO_URI and distinct JWT_ACCESS_SECRET and JWT_REFRESH_SECRET values. Mount the Firebase Admin credential at /etc/secrets/firebase-service-account.json. The file path in config/firebase.js takes precedence over old setup examples.
- Restrict historic log access and check retention. Old builds logged credentials and coordinates. Invalidate affected sessions if deployed logs contain tokens. Review existing worker verification and reputation records before relying on them.
- Verify rate limiting behind the actual reverse proxy with multiple devices. Configure proxy trust for the real topology before launch. Confirm database indexes and test duplicate simultaneous booking submissions. Status changes are conditional but duplicate creation is still a separate read and insert.
- For ranking, run the Python service on a private network and set ML_PREDICT_URL to its full /ml/predict URL. The default is loopback. Test fallback without the service. The model file records scikit-learn 1.6.0. Use trusted artifacts only. Validate predictions against real outcomes before making accuracy claims. Measure nearby search latency under load. Each candidate currently triggers multiple database counts and potentially one prediction request.
- Use an isolated staging database and test accounts. Test inactive accounts, expired tokens, new and returning users and permission denial. Never put production credentials in EXPO_PUBLIC variables.

## 2. Publish policies and operate the queues

Configure these public values in the EAS production environment before building.

| Name | Value |
| --- | --- |
| EXPO_PUBLIC_API_URL | Optional override. Default https://trustlink-ppvb.onrender.com/api |
| EXPO_PUBLIC_PRIVACY_URL | Accessible HTTPS privacy policy naming TrustLink and the operator, support contact, data uses, recipients, retention, security and deletion |
| EXPO_PUBLIC_DELETION_URL | Public page where people can initiate deletion without reinstalling the app |
| EXPO_PUBLIC_TERMS_URL | Published terms and community rules defining prohibited content and enforcement |

The build checks URL syntax only. Check each link in a signed-out browser. Use the actual production URLs for release testing. Preview builds may omit policy links.

- A signed-in user can send POST /api/users/deletion-request. A 202 response only queues a request. Assign an operator to monitor GET /api/admin/deletion-requests. Verify ownership for external requests. Resolve outstanding bookings, revoke sessions, remove the Firebase identity, delete or anonymize linked MongoDB records including worker location, jobs, reviews, blocks and reports, and recalculate affected ratings. Check backups and logs against published retention terms. Confirm completion. Rehearse with disposable accounts before opening registration.
- Review GET /api/admin/reports with an admin session. Use kind and contentId to review the relevant worker, review or job. Restrict access, remove prohibited content, suspend abusive accounts, hide suspended worker listings and mark Report.resolvedAt after handling. This requires a manual process. There is no moderation dashboard or automatic erasure job. Blocks prevent new bookings and hide relevant listings or content. Existing bookings remain on record. Test how support handles active work and unblock requests.
- Complete Play Data safety from the actual release build, network traffic, SDK behaviour and backend retention. Check phone numbers, identifiers, precise and approximate locations, service addresses, names, job details, profile text, reviews, reports, diagnostics and any enabled third-party services. Do not claim data stays entirely on device.

## 3. Verify the Android release

Run from mobile on a clean checkout with the real environment configured.

```sh
npm ci
npx expo install --check
npx tsc --noEmit
npx eslint app src --max-warnings 0
npx expo export --platform android
eas build --platform android --profile production
```

- Confirm com.trustlink.app, actual bundle target API 36 or later, increasing version code, Play App Signing, 16 KB page compatibility and final merged permissions. Check all branding, store screenshots, support email, content rating, audience and ads declarations. Never submit the preview APK.
- Register the Play signing certificate SHA-1 and SHA-256 in Firebase for the Android app. Verify phone authentication with the Play-installed build. Provide reusable Firebase fictional test phone numbers and codes for customer and worker reviewers privately in App access. Test from a different location. Seed appropriate demo data without exposing real addresses.
- Use two physical devices. Register a worker, capture location, choose availability, verify through admin, search nearby, open details, go back, create a future booking, reject and retry, accept, complete and review. Test cancellation racing acceptance, offline startup, slow startup, session expiry, logout and account switching. Check privacy before and after acceptance. Test reports, blocks and both deletion paths.
- Inspect pre-launch reports and Android vitals. For personal developer accounts created after 13 November 2023, keep at least 12 testers opted in to closed testing continuously for 14 days before applying for production access.
- The current version has no working push notifications, chat or shared profile-photo upload. Keep those features out of the listing. A verification label reflects manual admin approval. Document what is checked before using it as a trust claim.

## Official references

- [Account deletion](https://support.google.com/googleplay/android-developer/answer/13327111)
- [User-generated content](https://support.google.com/googleplay/android-developer/answer/9876937)
- [Testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Android page sizes](https://developer.android.com/guide/practices/page-sizes)
