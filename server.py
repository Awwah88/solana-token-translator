#!/usr/bin/env python3
"""Token Translator — local server + CLI check.

Serves index.html and a /api/check endpoint backed by the CoinGecko API
(Analyst plan) when COINGECKO_API_KEY is set, otherwise the GeckoTerminal
public API (CoinGecko onchain data, no key). The key is read from the
environment only, never printed or committed.

Usage:
  python3 server.py                 # serve http://127.0.0.1:8765
  python3 server.py --check JUP     # print one plain-language card as JSON
  COINGECKO_API_KEY=... COINGECKO_PLAN=analyst python3 server.py --check JUP
"""
import argparse
import json
import os
import sys
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
GT_BASE = "https://api.geckoterminal.com/api/v2"
CG_BASE = "https://pro-api.coingecko.com/api/v3"


def fetch(path):
    """GET an onchain endpoint. Analyst plan if a key is configured."""
    key = os.environ.get("COINGECKO_API_KEY", "").strip()
    plan = os.environ.get("COINGECKO_PLAN", "").strip().lower()
    if key and plan == "analyst":
        url = CG_BASE + "/onchain" + path
        headers = {"Accept": "application/json", "x-cg-pro-api-key": key}
        source = "CoinGecko API (Analyst plan)"
    else:
        url = GT_BASE + path
        headers = {"Accept": "application/json"}
        source = "GeckoTerminal public API (CoinGecko onchain data)"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8")), source


def resolve_address(query):
    if 32 <= len(query) <= 44 and all(c.isalnum() for c in query):
        return query
    data, _ = fetch("/search/pools?query=" + urllib.parse.quote(query) + "&network=solana")
    pools = data.get("data") or []
    if not pools:
        raise SystemExit(f"Token not found on Solana: {query}")
    exact = [p for p in pools
             if (p.get("attributes", {}).get("name") or "").split(" /")[0].lower() == query.lower()]
    rel = (exact or pools)[0]["relationships"]["base_token"]["data"]["id"]
    return rel.replace("solana_", "", 1)


def check(query):
    addr = resolve_address(query)
    tok, source = fetch(f"/networks/solana/tokens/{addr}")
    info, _ = fetch(f"/networks/solana/tokens/{addr}/info")
    a = (tok.get("data") or {}).get("attributes") or {}
    i = (info.get("data") or {}).get("attributes") or {}
    holders = i.get("holders") or {}
    dist = holders.get("distribution_percentage") or {}
    return {
        "name": a.get("name"), "symbol": a.get("symbol"), "address": a.get("address"),
        "priceUsd": a.get("price_usd"), "fdvUsd": a.get("fdv_usd"),
        "liquidityUsd": a.get("total_reserve_in_usd"),
        "volume24hUsd": (a.get("volume_usd") or {}).get("h24"),
        "holders": holders.get("count"), "top10Pct": dist.get("top_10"),
        "gtScore": i.get("gt_score"), "mintAuthority": i.get("mint_authority"),
        "freezeAuthority": i.get("freeze_authority"), "isHoneypot": i.get("is_honeypot"),
        "source": source,
        "endpoints": [f"/networks/solana/tokens/{addr}",
                      f"/networks/solana/tokens/{addr}/info"],
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(HERE), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/check":
            q = urllib.parse.parse_qs(parsed.query).get("q", [""])[0].strip()
            try:
                body = json.dumps(check(q)).encode()
                code = 200
            except Exception as exc:  # surfaced to the page, not hidden
                body = json.dumps({"error": str(exc)}).encode()
                code = 502
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, *args):
        pass


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--check", metavar="QUERY", help="ticker or Solana address")
    ap.add_argument("--port", type=int, default=8765)
    args = ap.parse_args()
    if args.check:
        print(json.dumps(check(args.check), indent=2))
        return
    print(f"Token Translator at http://127.0.0.1:{args.port} (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()


if __name__ == "__main__":
    sys.exit(main())
