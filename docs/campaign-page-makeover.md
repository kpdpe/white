# Campaign page makeover

Branch: codex/campaign-page-makeover, created from the current Events branch before campaign implementation. Existing uncommitted channel-banner changes were carried forward.

The public Campaign page now follows the Events page: organization name above the purple banner title, donation banner icon, image/description split feature card, About Campaign and Campaign Details panels, Recent Gifts and Fundraiser Update controls, configured giving actions, compact share row and the same Events public footer. Recurring Giving is the displayed label. Pledge giving remains available when configured.

The selected campaign QR code is displayed in a white Scan to give tile alongside the giving actions. It opens at a larger size in a keyboard-accessible dialog. Other Ways to Support Us precedes Community in Action. The latter combines videos and photos with filters, click-to-load playback and show-more pagination. Existing embedded campaign layouts remain available for embedded links.

Existing campaign actions and data services are reused. Donations from another campaign card now use that card's QR identifier rather than the previously featured identifier. Selection changes cancel obsolete media/update requests and protect recent gifts from a stale campaign response. No sample campaign records or QA photographs are shipped into the product.

Validation:
- Development and production Angular builds passed. Existing CommonJS warnings and the production critical-CSS legend selector warning remain.
- Campaign browser fixtures passed at 320, 375, 768, 1024 and 1440 pixels, with no horizontal page overflow.
- Verified details tabs, gifts/updates, section order, shared footer, enlarged QR, video/photo filters, click-to-load video, Escape dismissal, campaign switching, empty campaigns, recurring and sponsor destinations, and other-card donation QR context.
- Desktop and mobile screenshots were reviewed. A tab contrast issue found during visual review was corrected.
- 27 Events regression checks, 51 checkout checks and confirmation-helper checks passed.

Browser fixtures intercept external requests; no real donation, email, social post or payment was submitted. YouTube and Vimeo playback URLs are validated; live third-party player behavior was not exercised. QR uses the existing campaign-supplied image; device-camera scan accuracy depends on that image and was not tested.

No commit, push, merge or deployment was performed.
