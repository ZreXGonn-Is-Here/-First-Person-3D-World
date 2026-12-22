# PhoneWatch Admin Console

The admin console is a separate page at `/admin/`. It uses Firebase Authentication and Realtime Database.

## Configure
1. In Firebase Console, create/enable Email/Password sign-in.
2. Register a Web App and copy its config into `admin/firebase-config.js` (copy from `firebase-config.example.js`). Do not commit the real config file if you prefer to keep project identifiers out of the repo; the API key is not an authorization secret.
3. Deploy `database.rules.json` as the Realtime Database rules.
4. Create each administrator account in Firebase Authentication.
5. For each administrator UID, set `admins/<UID>` to boolean `true` in Realtime Database. Do not let clients write to this path.
6. Add submitted reports at `users/<userUid>/reports/<reportId>`. A report should include `generatedAt` (ISO string), `source`, `device`, `checks`, and `findings`. Optional user profile metadata belongs under `users/<userUid>/profile`.

## Security model
- Only authenticated UIDs explicitly set to `true` under `admins` can read the full `users` tree.
- A user can read/write only their own profile and report records.
- Admin membership is managed out-of-band in Firebase Console; client writes are denied.
- Do not upload passwords, message contents, browsing histories, contact lists, photos, or covert screen captures. Reports must be created by an explicit user-initiated assessment and clearly disclosed.
- Use synthetic test accounts first. The current scanner's local JSON import is not yet wired to cloud report submission; this console will show records only after a consent-based authenticated upload flow is added.
