> Activation update — October 17, 2026: the original disabled/not-deployed statements below describe the implementation stage. DEV now uses Gateway deployment `k3bahn`; PROD uses `es4b59`. Both `gany_dev` and `gany_prod` aliases of `scanpay_add_donor_contact` use version `53`. The mailing-list POST maps tenant identity from the URL and rejects unmatched content types. PROD also includes the three explicitly approved raffle mappings (create/update bundle fields and order sponsorship_checkout); snapshot comparison confirmed only these four routes differ from the prior PROD deployment.
>
> Live DEV/PROD rejected false and string-valued consent with HTTP 400. Gateway integration testing verified body tenant fields are replaced by the path tenant. All 26 offline subscription checks passed. No real contacts, emails or SMS were created. Live successful DynamoDB persistence was not exercised. `PUBLIC_SUBSCRIPTION_READY` is now true in the frontend source; publishing this frontend build is a separate release step.
# Public Contact List subscription UX — October 17, 2026

## Branches and scope

Frontend: `codex/raffle-auction-makeover`, verified before edits. Existing uncommitted Campaign/Event/Raffle/Auction/Class/Store/Community work was preserved. With the user's explicit follow-up authorization, the necessary backend fix was also applied to the existing `main` checkouts of PlatformLibrary and PlatformCRMAPI without switching branches. PlatformLibrary's prior Class/Organization changes remain intact; PlatformCRMAPI was clean before this work. No commits, push, merge, deployment, or release occurred.

## Result

The existing `/contact` page now communicates subscription intent with “Stay Connected With Us,” “Join Our Community,” and “Subscribe to Updates.” Its responsive two-column design retains the organization/campaign image without distortion, organization branding, public header and dark-purple shared footer. The form orders first and last name together, email full-width, then optional phone/postal code. Mobile stacks the columns and small screens stack fields.

Names are optional because the inspected public contact creation path has no required-name contract. Email is required, trimmed and validated. Phone is optional, accepts the existing ten-digit format with ordinary punctuation and sends normalized digits. Postal code remains optional free text; no unsupported ZIP-only restriction was introduced. Labels, autocomplete, focus outlines, field-level error announcements and keyboard order are present.

Email consent is unchecked by default and required. Phone collection explicitly does not enroll the visitor in SMS. The existing website privacy-policy destination is used. Submission guards rapid repeats, has a busy state and a 20-second timeout, retains inputs on failure, and displays generic errors without CRM exceptions. Success requires the new backend's neutral `accepted: true` acknowledgment. It never shows contact IDs, contact-existence state, an unconfirmed active subscription, or a claim that an email was sent.

The current page's social icons were share actions, not nonprofit follow-account URLs. No configured nonprofit social profile destinations were found in the inspected public dashboard contract. These are retained through the existing social-share component, accurately labeled “Share this page.” No invented Follow Us accounts or authenticated social-connections API calls were added. A Follow Us section requires a real public-safe destination source; it is intentionally absent when none is configured.

## Important activation limitation

The page is implemented and reviewable, but live subscription submission remains disabled (`PUBLIC_SUBSCRIPTION_READY = false`) until the backend Lambda and gateway mapping are deployed together and verified. The old API could override opt-outs/default SMS flags and trusted body-supplied organization ownership. Enabling only the checkbox would not satisfy the requested protections. Backend source and the required mapping are prepared locally; no cloud deployment was performed.

See `E:/GiveAnywhere/Platform/PlatformCRMAPI/docs/public-contact-subscription.md` for the exact contract, narrow backend behavior, activation sequence and limitations. Existing opted-out contacts receive the same neutral acknowledgment and are never silently resubscribed. New-contact consent uses existing EmailOptIn/IsSubscribed/timestamp fields. Existing contact/profile/history/groups/preferences are preserved through a whitelist patch. Duplicate prevention uses the existing organization/email matching and conditional-create identity, not just button disabling.

## Files changed for this request

Frontend:
- `src/app/pages/newui-components/mail/mail-home/mail-home.component.ts`, `.html`, `.css`
- `src/app/pages/newui-components/mail/mail-home/subscription-presentation.ts` (validators, safe payload and deployment gate)
- `src/app/pages/newui-components/mail/mail-main/mail-main.component.html` (subscription banner wording)
- `src/app/pages/newui-components/mail/mail.module.ts` (reuse standalone sharing component)
- `src/app/shared/channel-showcase/channel-share.component.ts`, `.html` (additive Contact List route/label)
- `src/app/pages/newui-components/new-ui-events/event-share.component.ts` (optional share label; default Event behavior unchanged)
- `tools/test-contact-subscription.cjs`, `tools/verify-contact-subscription.cjs`
- This report.

Backend:
- PlatformLibrary: `CRMModel/CRMOperation.PublicSubscription.cs` (new isolated public path using existing CRM persistence helpers)
- PlatformCRMAPI: `CRMAPIAddContact/Function.cs` (dispatch trusted public envelope, otherwise existing authenticated path)
- PlatformCRMAPI: `CRMAPIAddContact/PublicSubscription.cs` (tenant/account validation, raw consent, neutral response, sanitized entry logging)
- PlatformCRMAPI: `docs/public-subscription-request.vtl`, `docs/public-contact-subscription.md`
- PlatformCRMAPI: `tests/PublicSubscriptionChecks/Program.cs`, `PublicSubscriptionChecks.csproj`.

No new Angular components, contact database, API route, package, schema migration, or marketing integration were introduced. Reused MailHome/MailMain, reactive forms, CrmService, CampaignService, CommonService, public header/footer, channel styling and ChannelShare/EventShare. Web2.0 Contact was inspected and is an inquiry workflow, so it was not copied into this subscription page. Its CRM models and opt-in APIs were inspected. This repository remains Angular 15; no unrelated Angular migration was attempted.

## Validation and limits

- Angular template/type compile passed.
- Production build passed during implementation; final build results below.
- 26 backend checks passed against actual subscription logic with in-memory storage (no AWS contact writes).
- Frontend validation/payload checks passed.
- Full isolated dev-browser suite passed: five widths (320/375/768/1024/1440), unchecked consent, deployment gate, optional fields, invalid/missing email/phone/consent, success, neutral existing-contact response, API error, unknown response, timeout/retry, duplicate submission, keyboard order, missing image/social accounts, existing route, tenant mismatch and context failure/retry. API calls were intercepted; the gate was enabled only inside the isolated test page.
- Existing Events suite: 33 checks passed after additive shared-component changes.
- `git diff --check` passed in all three checkouts, with ordinary LF/CRLF notices.
- Lint attempted: the frontend project has no lint target.

Not executed: cloud deployment, live CRM writes, real subscriptions/emails/SMS, actual Gateway/DynamoDB integration after deployment, exhaustive screen-reader/physical-device testing, or every unrelated channel's purchase suite. No private CRM records were read for UI discovery. Read-only public dashboard and API route metadata checks were performed. Build warnings remain documented rather than hidden.

No unrelated channel behavior was intentionally changed. Shared sharing additions retain other channel defaults; all prior unrelated working-tree changes remain.

## Final verification

Final production build passed with hash `fa93b13118633d1d`. Its production-bundle browser check passed at all five widths with zero runtime errors and the submission gate disabled. The live local HurttDemo page was also checked with read-only traffic after its image loaded: correct organization title, unchecked consent, one shared footer, and zero runtime errors. The app-browser open request was queued, so this report does not claim the user's active tab changed.

The existing CRM ContactImportChecks suite passed all 52 checks, including conditional DynamoDB patch behavior and group membership preservation, with no AWS calls. Existing frontend Events checks passed 33 checks. Lint remains unavailable because no target is configured. The usual CommonJS optimization and `legend+*` CSS warnings remain in the production build.

Activation validation (2026-10-17): production build passed, hash f0e31c38c4529980. The production-bundle subscription browser suite passed with the source activation flag enabled, five viewport widths, required consent, accepted response, sanitized failure, timeout/retry, duplicate submit and tenant mismatch checks. All browser API writes were intercepted. Live DEV and PROD also rejected invalid tenant paths (400) and unsupported content types (415). Frontend changes remain local and uncommitted; the frontend website was not published by this operation.
