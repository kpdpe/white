# Public About Us UX refinement

## Scope and branch
Verified branch: `codex/raffle-auction-makeover`. The working tree already contained public Campaign, Event, Raffle, Auction, Class, Store, Community, Contact and shared styling changes. Those changes were preserved. No branch operations, push, merge or deployment occurred.

## Discovery and reuse
Inspected Web2.0 public About page, its global purple/green tokens, and the existing WhiteLabel public About component. Web2.0 About is platform marketing content, not a tenant organization profile; its copy and images were not transplanted. Reused the existing AboutComponent, CampaignService.getAboutUs, CommonService dashboard logo, /aboutus route, public header and exact EventsPublicFooterComponent already supplied by MainLayout. No new Angular components or services, backend changes or migrations.

Organization identity, story, details and independent resources already live in the About template rather than separate components. Public OrganizationAPIAboutUs maps OrganizationProfile name, description, address, EIN, email and types; profile JSON contains the configured website, phone and incorporation fields. There is no independent rating display contract on this page. Existing IRS, Charity Navigator and Candid lookup URLs remain unchanged and are clearly described as lookup resources, not endorsements.

## Changes
- Main layout changed from stretched 40/60 to top-aligned 30/70 desktop columns, adapting to 1/2 at tablet widths and stacking below 801px.
- Lavender identity card has its own border, rounded corners and natural content height. Logo is contained without cropping in a white frame, with missing/broken-image fallback; dashboard logo is restricted to the current organization.
- Organization name wraps; existing category names remain conditional. Configured Visit Website action uses HTTP(S), rejects unsafe schemes/credentials/whitespace, and safely opens a new tab.
- Full story remains plain text as supported by the existing page, preserving line breaks and paragraphs, with 16px text, 1.75 line height and a 70ch reading measure. No claims or stored descriptions were rewritten. Existing neutral missing-description message remains.
- Details and transparency cards align at the top without matching fixed heights. Empty optional rows are hidden. Existing public profile phone and website are displayed when present. EIN, email, address and incorporation information retain existing source/verification distinctions.
- Focus indicators and new-tab accessible labels improve link navigation. Long values wrap and mobile reading order is identity, story, details, transparency.

## Address investigation
Read-only public DEV response for HurttDemo returns `1 Manhattan, Irvine, NY` and the structured business address independently contains city `Irvine`, state `NY`, and missing postal code. OrganizationAPIAboutUs passes profile.Address through directly. OrganizationOperation.GetProfileAsync reads organization/location address data and calls ToFormattedAddress; this frontend does not select or join city/state. The observed inconsistency therefore originates upstream in the returned organization address data, not this display layout. No database records were inspected or changed, and the historical cause (including possible editor state-selection behavior) has not been established. No guessed correction was made.

## Files
- src/app/pages/about/about.component.ts
- src/app/pages/about/about.component.html
- src/app/pages/about/about.component.css
- tools/verify-about-refinement.cjs
- docs/about-us-ux-refinement.md

## Validation
Production build passed (hash `55fbb2a6f8cb291a`). Existing Events regression suite: 33 passed. `git diff --check` passed. Lint was attempted but the project has no configured lint target. Existing CommonJS warnings for sweetalert2, file-saver and leaflet remain.

Production-bundle browser tests passed at 320, 375, 768, 1024 and 1440 pixels. They verified natural identity height versus long story, approximately 30/70 columns, full story preservation, short/missing descriptions, valid/missing/broken logos, long organization names, present/absent classification, website/EIN/address fields, incomplete and inconsistent addresses without correction, safe external links and keyboard focus, mobile reading order, unchanged /aboutus route, independent lookup resources without fabricated ratings, one shared footer, and no horizontal overflow. All API data were isolated fixtures; existing public CDN styles/fonts were allowed. An early run incorrectly blocked CDN styles and showed header overflow; loading the real styles resolved it without modifying the header.

Read-only live local HurttDemo check passed on desktop and at 375px, after the shared loading overlay completed: correct organization, one footer, zero runtime errors and no mobile overflow. Screenshots and fixture results are in `C:/Users/Joe/Documents/ChatGPT/White Label/evidence/about-oct17`. No live write requests were allowed.

## Limits
No live writes, verification requests, external-site navigation, backend deployment, organization editing/onboarding/KYC testing or physical-device/screen-reader certification. Existing plain-text description behavior retained; arbitrary rich HTML is not enabled. No intentionally modified unrelated channels, contact subscription or payment flows.
