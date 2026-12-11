# Token Translator — SafeCheck for Solana beginners

**Paste a Solana token address or ticker. Get one traffic light, one plain
sentence, and what to do next — in English or Bahasa Indonesia.**

Most token pages speak trader: FDV, liquidity depth, holder distribution,
mint authority. A beginner does not need more numbers; they need a
translation. Token Translator turns CoinGecko onchain data into a
human-first card:

- 🔴🟡🟢 **Instant traffic light** with a one-sentence summary, zero jargon
- **Four facts in everyday words**: price of 1 coin, people holding it,
  money in the trading pool (with a familiar comparison, e.g. "like a big
  supermarket chain's cash reserve"), total value of all coins
- **Three plain reasons** for the light, each explained without jargon
- **What to do next** — actionable guidance, not raw metrics
- **EN / ID toggle** — full Bahasa Indonesia translation, because millions
  of new crypto users do not read financial English
- **Read-only and educational by design**: no buy button, no wallet
  connect, no price chart, nothing to sign. It explains; it never sells.

![Jupiter card in English](docs/screenshot-jup-en.png)
![Risky launch card in Bahasa Indonesia](docs/screenshot-clark-id.png)

## Quick start

No build step, no dependencies.

**Offline demo (judges):** open `index.html` in any browser. The two
examples (Jupiter = green, a minutes-old launch = red) work with saved
real sample data captured 2026-12-11 — no key, no internet.

**Live check:** with internet, type any Solana ticker or token address
and press Check. The page calls the GeckoTerminal public API
(CoinGecko onchain data, no key needed).

**Local server + CoinGecko API (Analyst plan):**

```bash
cp .env.example .env   # fill in your own key, never commit it
COINGECKO_API_KEY=... COINGECKO_PLAN=analyst python3 server.py
# open http://127.0.0.1:8765
python3 server.py --check JUP   # same card data as JSON in the terminal
```

**Tests** (logic only, no key, no network):

```bash
node tests/test_logic.js
```

## How CoinGecko API is used

CoinGecko onchain data is the entire product. Every figure on the card
comes from these endpoints, and the card names its source:

| Endpoint | What it feeds on the card |
|---|---|
| `GET /onchain/search/pools?query={ticker}&network=solana` | Resolves a ticker a beginner typed (exact symbol match preferred) to a Solana token |
| `GET /onchain/networks/solana/tokens/{address}` | Name, symbol, price, total value of all coins (FDV), money in the trading pool (total reserve) |
| `GET /onchain/networks/solana/tokens/{address}/info` | People holding it, top-10 wallet share, mint/freeze authority, honeypot flag, GT trust score |

The traffic light is a transparent scoring rule over those fields
(pool money, holder count, top-10 concentration, mint/freeze authority,
honeypot, GT score) in `logic.js`, with every rule translated into a
plain sentence in both languages. Missing data is shown as "no data" /
"tidak ada data" — never invented. The browser build uses the
GeckoTerminal public API (CoinGecko's onchain data layer, same schema);
`server.py` calls the CoinGecko API directly on the Analyst plan
(`pro-api.coingecko.com`, `x-cg-pro-api-key` header, key from the
environment only).

Sample snapshot (2026-12-11): Jupiter — 824,519 holders, $3.12M pool
money → green, "Lots of people hold this coin and trading it is usually
smooth." A minutes-old launch ("clark") — 23 holders, top-10 wallets
holding 99.98%, almost no pool money → red, "Do not buy this as a
beginner."

## How Solana is used

The product is built for Solana's beginner reality: every query is
scoped to the `solana` network, tokens are identified by Solana mint
address, and the checks target the hazards a Solana newcomer actually
meets — minutes-old bonding-curve launches with a handful of holders,
mint/freeze authority on the mint account, and pools with almost no
money in them. Solana's long tail is where a beginner is most likely to
paste an address someone sent them; Token Translator answers in their
own language before they touch a swap button somewhere else.

## Files

```
index.html            self-contained page (logic + demo data inlined)
index.template.html   page source; logic.js is inlined at build time
logic.js              traffic-light scoring + plain-language strings EN/ID
server.py             local server / CLI, CoinGecko Analyst-plan option
fixtures/             saved real API responses (see fixtures/CAPTURED.md)
samples/              example cards as JSON (green + red, EN + ID)
tests/test_logic.js   26 checks, no key, no network
docs/                 screenshots of the real page
```

Market data by CoinGecko. This page explains numbers in plain language;
it is not financial advice and cannot promise a token is safe.
