<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Security-critical logic (QR verification, credentials, visitor passes, unlock commands) lives in SECURITY DEFINER Postgres functions with explicit role checks; the UI never decides access.
- Property-level roles live in property_memberships; only super_admin lives in user_roles.
- Only token hashes are stored; resident QR tokens are short-lived scan tokens issued per credential.
- AuthProvider versions account lookups and clears query caches on identity changes so stale responses cannot restore another account's state.
- Content routes define their own metadata, using pageHead for console pages to keep share metadata consistent.
- Camera start and teardown are serialized; stop checks the decoder state and releases late streams after navigation to avoid permission-prompt races.
- Group passes (group_passes + group_pass_members) are created by admins and checked in per member through SECURITY DEFINER functions; status is derived (group_pass_state / groupPassStatus) rather than stored, so expiry and full use can't drift.
- The public showcase is a standalone, printable project overview; keep technical claims tied to implemented capabilities and distinguish simulation from real hardware.
- The public role-workflows route combines printable sequential flows with isolated illustrative screen walkthroughs for all four roles; demos never call auth, data, or hardware services and reflect existing permissions.
