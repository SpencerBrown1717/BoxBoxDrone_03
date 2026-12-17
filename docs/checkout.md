# Boombox checkout

The buy page sends the agreed quantities to `POST /api/checkout`. The [Vercel Node function](https://vercel.com/docs/functions/runtimes/node-js) uses the three existing BoxBox [Payment Links](https://docs.stripe.com/api/payment-link/object) to resolve the drone, propeller set and canister prices. It identifies the spare module by the optional price shared by all three links. It verifies the USD amounts, active status, US shipping and automatic tax before creating a [Stripe Checkout Session](https://docs.stripe.com/api/checkout/sessions/create) with fixed quantities.

## Enable automatic transfer

1. In the Stripe account that owns the BoxBox links, use a restricted live key with read access to Payment Links and Prices and write access to Checkout Sessions.
2. Add the key as the sensitive, production-only environment variable `BOXBOX_STRIPE_KEY` on the Vercel project `box-box-drone-03`. Keep it out of client scripts, source control and logs. Deploy again to apply the setting.
3. Open checkout from `/buy` with one of each item. Confirm four lines, a $1,076 subtotal, US delivery and the correct merchant. Cancel without paying. Confirm that the fulfillment process recognizes direct Checkout Sessions with `metadata.storefront=boxbox-buy`. These sessions have no Payment Link ID.

Each checkout attempt uses an [idempotency key](https://docs.stripe.com/api/idempotent_requests). Reuse the same UUID v4 for retries of that attempt. Check Stripe’s actual payment status before fulfilling an order. The `?checkout=returned` flag only tells the page to display a receipt reminder.

Run `node --test tests/checkout.test.mjs` for offline tests with mocked Stripe responses. A static Astro preview does not serve the function. With the key absent, the deployed function returns `503 unconfigured` and the existing hosted links remain available. Removing the variable and redeploying restores that behavior.

The ten-request limit per IP per minute is local to a warm function instance. For distributed abuse, apply a Vercel rate limit to `/api/checkout`.
