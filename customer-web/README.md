# HelpFix customer web app

This is a view-only browser support page for desktop customers. It uses JaaS for the meeting and Cloudflare Pages for the static site and short-lived token endpoint. The technician cannot control the customer’s device.

Android browser screen capture is unavailable in Chrome for Android, so Android customers need the HelpFix app. The page links to the APK workflow.

## Free service setup

1. Create a JaaS developer account and an API key. The current free tier includes 25 monthly active users. Each device that joins counts as an endpoint; check the JaaS console usage before inviting more users. JaaS charges for usage above the included amount.
2. In Cloudflare, create a Pages project connected to this repository. Set the project root to `customer-web`, leave the build command empty, and set the output directory to `.`.
3. In the Pages project’s production environment variables and secrets, add:
   - `JAAS_APP_ID`: the JaaS application ID.
   - `JAAS_KEY_ID`: the API key ID shown for that application.
   - `JAAS_PRIVATE_KEY`: the full PEM private key, stored as a secret.
4. Deploy the project. The private key is used only by `functions/api/token.js`; it is not sent to the browser.

The customer selects **Start screen support**, then shares the invite link with the technician. Both open the link in a desktop browser. The customer chooses **Share screen** in the meeting and can stop sharing at any time.

The free JaaS tier has a 25 monthly active user allowance; this is not an unlimited production service. Cloudflare Pages and Workers also have their own free-plan limits. A custom domain name may cost money.
