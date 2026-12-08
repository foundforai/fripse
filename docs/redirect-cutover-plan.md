# Redirect cutover plan

Status: plan only. No DNS record, Redirect Rule, Bulk Redirect, Page Rule, Worker route, or live deploy was changed while writing this. The 301s live in `redirects.ts` and `worker.ts` in this pull request. They start working only after this request is merged and someone deploys the `fripse` Worker with Wrangler. This pull request does not deploy it.

Do not merge or deploy until `https://foundforai.com/live-build` is live. On 8 Dec 2026 that URL returned 404. `/assessment/`, `/book/`, and `/blog/can-i-use-ai-for-my-business/` point there. If those three have to ship before `/live-build` exists, change their targets first: `/assessment/` and `/blog/can-i-use-ai-for-my-business/` to `https://foundforai.com/services`, and `/book/` to `https://foundforai.com/book-call`. `/blog/time-is-money-ai-buys-you-both/` already points at `https://foundforai.com/services`, which returned 200 the same day. The services page tier 2 section is still new content on that existing URL.

## Where the redirects live

`fripseai.com` is a Cloudflare Worker named `fripse`, not a Vercel project and not a dashboard redirect.

Evidence checked on 8 Dec 2026:

- Both zones use Cloudflare nameservers. The apex answers from Cloudflare anycast addresses.
- `wrangler.toml` and the live zone routes attach the same Worker to `fripseai.com/*`, `www.fripseai.com/*`, `fripse.com/*`, and `www.fripse.com/*`.
- The deployed script (Wrangler deploy on 26 Nov 2026) contains the `CANONICAL_HOST` redirect and does not mention foundforai.com. That matches `worker.ts` before this pull request.
- Live responses match that code. `https://fripseai.com/`, `/about/`, `/blog/`, `/it/`, and `/assessment/` return 200 from `server: cloudflare` with `cf-cache-status: HIT`. `https://www.fripseai.com/about/` returns one 301 to `https://fripseai.com/about/`. `https://fripse.com/blog/` returns one 301 to `https://fripseai.com/blog/`. `https://www.fripse.com/` returns one 301 to `https://fripseai.com/`.
- Neither zone has a Page Rule. Neither zone has a Single Redirect entry point (the API returned 404). The account has no Bulk Redirect lists, and the account Bulk Redirect entry point is not set.
- Both zones are on the Free Website plan.
- `vercel.json` is still in the repo. Live responses have no Vercel header, and the DNS points at Cloudflare. This pull request does not add Vercel redirects. Vercel redirects also cannot keep `utm_` parameters and drop every other parameter.

This pull request makes all four hostnames 301 straight to foundforai.com in one hop. `www.fripseai.com`, `fripse.com`, and `www.fripse.com` no longer stop at fripseai.com first. That hop today is the Worker, so it does not need a separate Cloudflare rule.

`/sitemap.xml` and `/robots.txt` stay on `fripseai.com`. On `www.fripseai.com`, `fripse.com`, and `www.fripse.com`, those two paths still 301 to the same path on `fripseai.com`, query string included. Every other path, including unknown paths and `/api/lead`, 301s to the map or to `https://foundforai.com/`.

Query handling in the Worker: keep parameters whose names start with `utm_`, case-insensitive. Drop every other parameter. Preserve the original `utm_` names and order.

## Do not change DNS or mail

Web records stay proxied so the Worker route keeps receiving the request. Mail records stay as they are. A 301 does not carry mail, and this plan does not edit, delete, or recreate any of them.

Leave these web records proxied:

| Zone | Record | Proxy |
|---|---|---|
| fripseai.com | A `fripseai.com` (two records) | Proxied |
| fripseai.com | CNAME `www.fripseai.com` to `fripseai.com` | Proxied |
| fripse.com | AAAA `fripse.com` (`100::`, the proxied apex placeholder) | Proxied |
| fripse.com | A `www.fripse.com` (two records) | Proxied |

Leave these mail and verification records untouched. Names only. Do not export their values into git.

fripseai.com:

- MX `fripseai.com` to `smtp.google.com` (priority 1), DNS only
- MX `cf-bounce.fripseai.com` to Cloudflare bounce mail hosts, DNS only
- TXT `fripseai.com` (two records), `_dmarc.fripseai.com`, `google._domainkey.fripseai.com`, `cf-bounce.fripseai.com`, `cf-bounce._domainkey.fripseai.com`, `openai-business-profile.fripseai.com`

fripse.com:

- MX `fripse.com` to Google (`aspmx.l.google.com` and the four `alt` hosts), DNS only
- TXT `fripse.com` (several records), `_dmarc.fripse.com`, `google._domainkey.fripse.com`, `resend._domainkey.fripse.com`, `send.fripse.com` (two records)
- CNAME `s1._domainkey.fripse.com` and `s2._domainkey.fripse.com` (Sendgrid), DNS only

Also leave `CNAME pay.fripseai.com` (GoDaddy payment links, proxied) and both `_domainconnect` CNAMEs. `pay.fripseai.com` is not on a Worker route. This redirect does not cover it.

After a future deploy, send a test message both ways to `dustin@fripse.com` and `dustin@fripseai.com`.

## Dashboard redirects: do not create them

Do not add Bulk Redirects or Single Redirects while these Worker routes stay attached. Single Redirects run first, then Bulk Redirects. Both are modern Rules, so a Worker route does not suppress them. A matching dashboard redirect would answer before `worker.ts`, and the `utm_` filter in this pull request would never run.

They also cannot implement this map on the Free plan:

- Bulk Redirects `preserve_query_string` is all or nothing. `false` drops `utm_` parameters too. `true` keeps every parameter, including the ones that must be dropped.
- A Bulk Redirect catch-all (`subpath_matching` on `/`) would also match `/sitemap.xml` and `/robots.txt`. There is no exclude flag. Those two files must stay put.
- Single Redirects on Free allow 10 rules per zone and wildcards, and they do not allow regex. Nineteen specific paths do not fit in 10 rules. A wildcard catch-all runs before Bulk Redirects, so it would swallow the specific rows and the sitemap file.
- `include_subdomains` must stay off. Turning it on would also match `pay.fripseai.com`.

The table below is the path map written as Bulk Redirect fields, for review. Do not import it.

Settings for every row: status `301`, `preserve_query_string` `false`, `include_subdomains` `false`, `subpath_matching` `false`, `preserve_path_suffix` `false`.

Create the source URL on each of these hosts: `fripseai.com`, `www.fripseai.com`, `fripse.com`, `www.fripse.com`. For every path except `/`, add both the slash and no-slash forms (`/about` and `/about/`). Home is `https://<host>/`.

There is one account-level list, referenced by a Bulk Redirect rule whose expression matches these two zones. Do not enable that rule.

| Source path | Target |
|---|---|
| `/` | `https://foundforai.com/` |
| `/assessment` | `https://foundforai.com/live-build` |
| `/book` | `https://foundforai.com/live-build` |
| `/quiz` | `https://foundforai.com/agentic-web-assessment` |
| `/proof` | `https://foundforai.com/case-studies/salt-lake-orthodontist` |
| `/about` | `https://foundforai.com/about` |
| `/it` | `https://foundforai.com/contact` |
| `/pricing` | `https://foundforai.com/services` |
| `/services` | `https://foundforai.com/services` |
| `/blog` | `https://foundforai.com/blog` |
| `/blog/how-to-prepare-website-age-ai-search` | `https://foundforai.com/blog/how-to-make-website-ai-discoverable` |
| `/blog/what-is-geo-generative-engine-optimization-business-needs` | `https://foundforai.com/aeo` |
| `/blog/seo-changing-fast-website-ai-schema-markup-optimization` | `https://foundforai.com/what-is-ai-seo` |
| `/blog/perplexity-780m-query-surge-small-business-ai-strategy` | `https://foundforai.com/blog/mental-model-shift-ai-search` |
| `/blog/time-is-money-ai-buys-you-both` | `https://foundforai.com/services` |
| `/blog/can-i-use-ai-for-my-business` | `https://foundforai.com/live-build` |
| `/blog/internal-company-ai-assistant-handbook-cloudflare-ai-search` | `https://foundforai.com/blog` |
| `/blog/meta-ai-power-play-human-created-advertising-way-out` | `https://foundforai.com/blog` |
| `/blog/ai-gets-heart-emotional-intelligence-next-frontier-language-models` | `https://foundforai.com/blog` |

Anything else, except `/sitemap.xml` and `/robots.txt`, goes to `https://foundforai.com/`. The Worker does that. A dashboard list cannot, for the reasons above.

CSV columns if a list is ever built by hand: `source_url,target_url,status_code,preserve_query_string,include_subdomains,subpath_matching,preserve_path_suffix`.

Example row, not for import:

```csv
source_url,target_url,status_code,preserve_query_string,include_subdomains,subpath_matching,preserve_path_suffix
https://fripseai.com/about,https://foundforai.com/about,301,false,false,false,false
```

`preserve_query_string` `false` drops `utm_` parameters. That is a reason to keep the redirect in the Worker.

### Backup before any later dashboard edit

Do this first, and keep the files out of git (DNS exports contain mail TXT values):

1. Export DNS for the `fripseai.com` zone and the `fripse.com` zone.
2. On each zone, open Rules and record that Page Rules are empty and Single Redirects are empty.
3. On the account, open Bulk Redirects and record that the list is empty.
4. Record the four Worker routes: `fripseai.com/*`, `www.fripseai.com/*`, `fripse.com/*`, `www.fripse.com/*`, script `fripse`.

## curl checklist

Run this after the owner deploys. Do not follow redirects for the first check (`curl -I` without `-L`). Each public page below should be a single 301 whose `Location` is the Found URL, with no stop on fripseai.com when the request host was `www` or `fripse.com`.

Replace nothing. Run each URL on all four hosts: `https://fripseai.com`, `https://www.fripseai.com`, `https://fripse.com`, `https://www.fripse.com`.

| Request path | Expected Location |
|---|---|
| `/` | `https://foundforai.com/` |
| `/assessment/` | `https://foundforai.com/live-build` |
| `/book/` | `https://foundforai.com/live-build` |
| `/quiz/` | `https://foundforai.com/agentic-web-assessment` |
| `/proof/` | `https://foundforai.com/case-studies/salt-lake-orthodontist` |
| `/about/` | `https://foundforai.com/about` |
| `/it/` | `https://foundforai.com/contact` |
| `/pricing/` | `https://foundforai.com/services` |
| `/services/` | `https://foundforai.com/services` |
| `/blog/` | `https://foundforai.com/blog` |
| `/blog/how-to-prepare-website-age-ai-search/` | `https://foundforai.com/blog/how-to-make-website-ai-discoverable` |
| `/blog/what-is-geo-generative-engine-optimization-business-needs/` | `https://foundforai.com/aeo` |
| `/blog/seo-changing-fast-website-ai-schema-markup-optimization/` | `https://foundforai.com/what-is-ai-seo` |
| `/blog/perplexity-780m-query-surge-small-business-ai-strategy/` | `https://foundforai.com/blog/mental-model-shift-ai-search` |
| `/blog/time-is-money-ai-buys-you-both/` | `https://foundforai.com/services` |
| `/blog/can-i-use-ai-for-my-business/` | `https://foundforai.com/live-build` |
| `/blog/internal-company-ai-assistant-handbook-cloudflare-ai-search/` | `https://foundforai.com/blog` |
| `/blog/meta-ai-power-play-human-created-advertising-way-out/` | `https://foundforai.com/blog` |
| `/blog/ai-gets-heart-emotional-intelligence-next-frontier-language-models/` | `https://foundforai.com/blog` |
| `/no-such-page/` | `https://foundforai.com/` |
| `/?foo=1` | `https://foundforai.com/` |
| `/?utm_source=newsletter&foo=1&utm_medium=email` | `https://foundforai.com/?utm_source=newsletter&utm_medium=email` |

Then:

- `curl -sI https://fripseai.com/sitemap.xml` stays 200, `content-type` XML, no Found `Location`.
- `curl -sI https://fripseai.com/robots.txt` stays 200, `content-type` text, no Found `Location`.
- `curl -sI https://www.fripseai.com/sitemap.xml`, `https://fripse.com/robots.txt`, and `https://www.fripse.com/sitemap.xml` each return one 301 to the same path on `https://fripseai.com`, not to foundforai.com.
- `curl -sI -L --max-redirs 5` on `https://www.fripse.com/about/` shows one redirect hop, and the `Location` of that hop is `https://foundforai.com/about`.
- Repeat one mapped path with and without the trailing slash.

`npm run check:redirects` checks this map locally. It does not hit the network.

## Decisions still open

- Deploy is a separate yes. Merging this draft is a separate yes. Neither was done here.
- Option A is what the code does: `/it/` goes to `https://foundforai.com/contact`. Keeping only `/it/` online would be a different Worker change.
- `/booking/` is the same page as `/book/` in the app, and it is not in the path map, so it 301s to `https://foundforai.com/`. Say if it should follow `/book/` to `/live-build`.
- The handbook post (`/blog/internal-company-ai-assistant-handbook-cloudflare-ai-search/`) 301s to `https://foundforai.com/blog`, which is the mapped target. Porting that post onto the Found blog first is optional.
- `pay.fripseai.com` stays a GoDaddy payment hostname.
