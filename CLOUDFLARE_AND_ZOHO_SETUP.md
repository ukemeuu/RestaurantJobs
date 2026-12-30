# Cloudflare + Zoho fixes for restaurantjobs.co.ke

## Status — done 2026-12-30 (Cloudflare account Ukemeuuuu@gmail.com)

- ✅ Site rebuilt & deployed: new Cloudflare Worker project `restaurantjobs`
  (connected to GitHub `ukemeuu/RestaurantJobs` main; build `npm run build`,
  deploy `npx wrangler deploy`, `assets.directory=dist` in wrangler.jsonc).
  Live now at <https://restaurantjobs.ukemeuuuu.workers.dev> — homepage,
  `/jobs.html` (3 Pot of Jollof listings render without any database),
  job detail pages with mailto apply, and the SEO landing pages all work.
  (Several files were missing from GitHub — `pricing.html`, `package.json`,
  `public/`, etc. — and have been restored to the repo.)
- ✅ Zone `restaurantjobs.co.ke` exists in this account (ID
  `983d0b38cf2f0070c942d173786b1839`), nameservers
  `carlane.ns.cloudflare.com` + `dale.ns.cloudflare.com`.
- ✅ DNS records added in the zone: Zoho verification TXT, MX ×3
  (mx/mx2/mx3.zoho.com 10/20/50), SPF `v=spf1 include:zohomail.com ~all`,
  DMARC `_dmarc` `v=DMARC1; p=none;`, plus worker records for apex + www.
- ✅ Custom domains `restaurantjobs.co.ke` and `www.restaurantjobs.co.ke`
  attached to the worker (activate automatically once the zone is active).
- ✅ Zoho: `restaurantjobs.co.ke` added as a domain in the ManiPos Zoho org
  (mike@manipos.com). Verification TXT value:
  `zoho-verification=zb00927235.zmverify.zoho.com`.
- ✅ Nameservers changed at hosting.com (old KWE panel) from
  `ns1`/`ns2.dns-parking.com` to `carlane.ns.cloudflare.com` +
  `dale.ns.cloudflare.com`. DNS Setup = Full, Free plan selected.
- ⏳ **Remaining, in order:**
  1. Wait for the `.ke` registry (KeNIC) to publish the new nameservers —
     typically minutes to ~2 hours. Zone is `pending`; it becomes Active
     automatically once Cloudflare sees carlane/dale live.
  2. When Active: Zoho Admin → Domains → restaurantjobs.co.ke →
     **Verify TXT Record** (value `zoho-verification=zb00927235.zmverify.zoho.com`
     is already in Cloudflare DNS), then enable **DKIM** (copy Zoho's DKIM
     value into a new Cloudflare TXT record `zoho._domainkey.restaurantjobs.co.ke`,
     then Verify), and confirm MX + SPF show as verified.
  3. Zoho → Users → Mike → Mailbox Settings → Email Alias → Add
     `applications@restaurantjobs.co.ke` (only listed once the domain is
     verified). Test inbound/outbound mail.
  4. Verify <https://restaurantjobs.co.ke/jobs.html> shows the 3 roles.
     (During the wait the site is live on
     <https://restaurantjobs.ukemeuuuu.workers.dev>.)

## Diagnosis (checked 2026-12-30)

- `restaurantjobs.pages.dev` **works** — the Pages deployment itself is alive.
- `restaurantjobs.co.ke` returns **NXDOMAIN**: KeNIC (registry) shows the domain
  is `active` until **2027-01-25** (registrar: Kenya Web Experts / WorldHost,
  `domains@worldhost.group`), but its nameservers are
  `ns1.dns-parking.com` / `ns2.dns-parking.com` — **not Cloudflare**.
  The zone was never actually moved to Cloudflare (or was deleted), so DNS
  for the apex, `www`, and MX does not exist publicly. Email to
  `info@`/`sales@restaurantjobs.co.ke` is therefore also undeliverable.
- The live Pages build also 404'd on the SEO landing pages and `admin-jobs.html`
  (missing from `vite.config.js` inputs) — fixed in code 2026-12-30, plus a
  `wrangler.jsonc` was added. Push to `main` (or redeploy in Pages) to ship.

## Fix order (do top to bottom)

Verified in the logged-in Cloudflare account (Ukemeuuuu@gmail.com) 2026-12-30:
the `restaurantjobs.co.ke` zone **already exists** (Free plan, zone ID
`983d0b38cf2f0070c942d173786b1839`, status *Invalid nameservers*, **0 DNS
records**). Its assigned Cloudflare nameservers are:

- `carlane.ns.cloudflare.com`
- `dale.ns.cloudflare.com`

Note: `restaurantjobs.pages.dev` is **not** a project in this Cloudflare
account (it lives in another account) — step 3 creates a fresh Pages
project in this account and attaches the custom domain to it.

### 1. Point the registrar at Cloudflare
The registrar is Kenya Web Experts (WorldHost). Hostinger shows the domain
as *external* and has **no nameserver-change UI for it** — delegation must
be changed at KWE: Domains → `restaurantjobs.co.ke` → **Nameservers** →
Custom → replace `ns1.dns-parking.com` / `ns2.dns-parking.com` with
`carlane.ns.cloudflare.com` + `dale.ns.cloudflare.com` → Save
(and turn **DNSSEC off** at the registrar if it is on).
Propagation: minutes to a few hours (KeNIC usually fast). Cloudflare zone
turns **Active** when it sees the new nameservers; check
<https://dns.google/resolve?name=restaurantjobs.co.ke&type=NS>.

### 3. Create the Pages project + attach the domain (this account)
Cloudflare (Ukemeuuuu@gmail.com) → **Workers & Pages** → **Create** →
Pages → **Connect to Git** → repo `ukemeuu/RestaurantJobs`, production
branch `main`, build command `npm run build`, build output `dist`
(`wrangler.jsonc` in the repo root already names the project
`restaurantjobs`). After the first deploy succeeds:
**Custom domains** → **Set up a custom domain** →
`restaurantjobs.co.ke`, then repeat for `www.restaurantjobs.co.ke`
(choose redirect www → apex if offered). Cloudflare creates the needed
DNS records automatically. This zone is in the same account, so the
apex record is handled by Cloudflare flattening.
Verify: open <https://restaurantjobs.co.ke> — `/jobs.html` should list
the Pot of Jollof roles. (Skip if you instead log into the Cloudflare
account that owns the existing `restaurantjobs.pages.dev` project and
attach the domain there — but a domain's zone and Pages custom domain
must be in the same account, and this account holds the zone.)

### 4. Zoho Mail DNS (in Cloudflare → DNS for the zone)
Only add these once the zone is Active. Values marked *from console* are
account-specific — copy them from Zoho Mail Admin → Domains setup wizard:

| Type | Host | Value | Priority |
|---|---|---|---|
| TXT | `@` | `zoho-verification=zb…key…` *(from Zoho console)* | — |
| MX | `@` | `mx.zoho.com` | 10 |
| MX | `@` | `mx2.zoho.com` | 20 |
| MX | `@` | `mx3.zoho.com` | 50 |
| TXT | `@` | `v=spf1 include:zohomail.com ~all` | — |
| TXT | `zoho._domainkey` | DKIM key *(from Zoho console: Mail Admin → Domains → DKIM)* | — |

(In Cloudflare use host `@` for apex. If your Zoho account is on the EU/IN
data centre, the console wizard shows the correct MX hostnames — use those.)
Then in Zoho: **Verify domain** → **Verify MX** → enable **DKIM** and
re-check **SPF**. All three must pass before mail flows reliably.

### 5. Create the applications mailbox
Zoho Mail Admin (`mailadmin.zoho.com` / within Zoho Mail → Settings → Users):
- **Users → Add User**: email **`applications@restaurantjobs.co.ke`**,
  display name e.g. “RestaurantJobs Applications”, set a strong temporary
  password and force change on first login. (One extra licensed mailbox.)
- *Free alternative:* add `applications@restaurantjobs.co.ke` as an **email
  alias** on the existing `info@restaurantjobs.co.ke` user — applications
  land in the info inbox, no extra licence. A group email (`applications@…`
  group forwarding to the hiring team) also works in Zoho Groups.
- Send a test email **from an outside address** (Gmail etc.) to
  `applications@restaurantjobs.co.ke` and reply from it. Also test sending
  *from* the new mailbox, so SPF/DKIM alignment is proven.

### 6. Sanity checks
- `https://dns.google/resolve?name=restaurantjobs.co.ke&type=MX` shows Zoho hosts.
- `https://restaurantjobs.co.ke/jobs.html` shows the 3 Pot of Jollof listings.
- Each detail page (“Apply by Email: applications@restaurantjobs.co.ke”):
  `/job-details.html?id=pot-of-jollof-chef`, `…?id=pot-of-jollof-waiter`,
  `…?id=pot-of-jollof-kitchen-assistant`.
- Old addresses `info@` / `sales@restaurantjobs.co.ke` receive mail again
  once MX/SPF/DKIM pass (they were broken with the same dead DNS).
