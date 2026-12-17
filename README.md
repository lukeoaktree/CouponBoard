# CouponBoard: CSIT 337 Final Project

CouponBoard is a community corkboard website. Students post coupon codes they find, browse real live deals from the web, and save the ones they want to a personal wallet. It is built with HTML, CSS and JavaScript only (no frameworks).

- **Team:** [TEAM NAME]
- **Leader:** [LEADER NAME]
- **Members:** Rory [LAST NAME], Audens [LAST NAME], Luke [LAST NAME], Anthony Johnson
- **GitHub:** [GITHUB LINK]
- **Video demo:** [VIDEO LINK]

## How to run it

1. Keep all the files in the same folder.
2. Open `index.html` in Chrome, Edge, Firefox or Safari (or use VS Code's Live Server).
3. You need internet: the live deals are loaded from CheapShark each time.
4. Click **Register**, make an account, and you'll see the welcome screen, then the homepage.

## Pages

| File | What it does |
|---|---|
| `index.html` | Log In / Register |
| `home.html` | Welcome splash screen (once per login), then the homepage: shortcuts to every page, today's top 4 deals, newest 3 coupons |
| `deals.html` | Latest Deals: live deals from CheapShark with a search bar (search by game title) |
| `coupons.html` | Browse Coupons: the community board with a search bar, "Hide expired" and "Only mine" |
| `post.html` | Post a Coupon: form to pin a new coupon |
| `wallet.html` | My Wallet: the deals and coupons you saved |

| File | What it does |
|---|---|
| `auth.js` | Register, log in, log out, and `requireLogin()` which sends logged-out visitors back to the login page |
| `script.js` | Everything else: live deals, community coupons, posting, searching, the wallet. Each page only runs the parts it has |
| `couponcss.css` | All the styling (green palette, corkboard, sticky notes, phone layout) |

## Features

- Accounts: register (username must be unique), log in, log out; inside pages require login
- Welcome splash screen after each login
- Real live deals from the CheapShark API: store, % off, sale price, old price, cover art, "Get Deal" link to the real store
- Two search bars: one searches live deals by game title (CheapShark), one searches the community board
- Community coupons: post with store, discount, deal, expiration date and optional code; expired coupons turn grey
- **New since the midterm:** separate pages, My Wallet (save deals and coupons), only the person who posted a coupon can unpin it, "Pinned by" on each coupon, "Only mine" filter
- No data is typed into the code: the board starts empty and every deal comes from the API

## Where data is saved

Everything is saved in the browser's `localStorage`: `cb_users` (accounts), `cb_currentUser` (who is logged in), `cb_coupons` (community coupons), `cb_wallet_<username>` (each user's wallet). This means accounts and coupons only exist in the browser where they were made, and passwords are stored as plain text, so this is not secure for a real site.

## References

- **CheapShark API** (free, no key): https://apidocs.cheapshark.com/ — endpoints used: `GET /api/1.0/stores` and `GET /api/1.0/deals` (with `title=` for search). "Get Deal" links use CheapShark's redirect link, as their docs ask.
- MDN Web Docs (Fetch API, localStorage, sessionStorage): https://developer.mozilla.org/
- No libraries or frameworks were used.
