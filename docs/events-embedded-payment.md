# Embedded Events payment intake

Checkout & Payment now embeds the configured HTTPS payment intake in a titled iframe instead of navigating the parent page away. Existing order creation, ticket/sponsorship request contracts, payer context and cart updates are preserved. Other channels are unchanged.

The frame URL must match the configured intake origin. The same order can be opened in a separate tab if embedding or authentication is blocked. Pending payment is retained in tab-scoped session storage per organization so a refresh resumes it without creating another order. While checkout remains open, non-overlapping status requests run every five seconds; only a Paid response opens the full-page order confirmation. API errors retain the payment form and retry. Polling stops when the component is destroyed. No frame-load or client message is treated as proof of payment.

Validation: Angular development build passed with existing CommonJS warnings; 51 checkout regression checks passed, including configured-origin enforcement and Pending/Paid behavior. Isolated browser coverage includes iframe rendering, same-order fallback, refresh recovery, mobile width and server-confirmed completion. Real card entry, bank authentication and processor requests were not exercised.

A read-only GET/HEAD check of the configured staging /event URL without an order returned HTTP 404. Live intake rendering, frame headers and payment authentication require verification with a working staging order; fixture tests do not establish live processor compatibility. No intake server headers were changed and no payment was submitted.

No push, merge or deployment performed.

Successful payment opens the order-details page as step 4, Confirmation, using the shared purchase progress component. The three earlier steps are marked complete. Pending orders keep Checkout & payment active; the existing thank-you hero and order details are retained.
