"""Daily update of the TechnipFMC study page. Standard library only, so the GitHub Action needs no install.

Sources (each one may fail without stopping the others; what was saved before stays):
  - technipfmc.com press release and news archive (official, since 2015)
  - SEC EDGAR: filings list (8-K, 10-Q, 10-K, proxy) and XBRL financial facts
  - Google News and Bing News RSS (press coverage)
  - Yahoo Finance chart API (FTI share price)

Writes copperwood-technipfmc/data/{news,financials,price,meta}.json. News accumulate: an item seen once stays,
so the timeline keeps growing even when a feed only shows the last weeks.
Usage: python copperwood-technipfmc/pipeline/update.py [--max-fetch N]"""
from __future__ import annotations

import hashlib
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
CIK = "0001681459"
UA = "CopperwoodResearch/1.0 (+https://copperwood.cloud/copperwood-technipfmc)"
BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
SITE = "https://www.technipfmc.com"
MAX_FETCH = int(sys.argv[sys.argv.index("--max-fetch") + 1]) if "--max-fetch" in sys.argv else 40
errors: list[str] = []


def get(url: str, ua: str = UA, timeout: int = 40) -> bytes:
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept-Encoding": "identity"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # network hiccups: try again, then give up on this source
            if attempt == 2:
                raise
            time.sleep(2 + attempt * 3)
    raise RuntimeError("unreachable")


def load(name: str, default):
    f = DATA / name
    return json.loads(f.read_text()) if f.exists() else default


def save(name: str, obj) -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n")


def norm(t: str) -> str:
    t = html.unescape(t).lower().replace("’", "'")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def text_of(raw: str) -> str:
    raw = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", raw))).strip()


# ---------------------------------------------------------------- what a headline is about
RULES = [
    ("events", r"conference call|to speak|to present|to participate|webcast|investor day|capital markets day| conference\b"),
    ("results", r"\bresults\b|earnings|quarter|guidance|\beps\b|revenue|profit|beats|misses|outlook"),
    ("capital", r"dividend|buyback|repurchase|senior notes|credit rating|moody|s&p global ratings|fitch|investment grade|debt"),
    ("contracts", r"awarded|awards? (?:of )?(?:a |an )?(?:\w+ )?contract|contract|\border\b|orders|selected|iepci|frame agreement|agreement|\bmou\b|alliance|partnership|collaborat|wins (?:a |an )?(?:\w+ )?(?:contract|order|work)|secures|notice to proceed"),
    ("legal", r"investigation|settle|resolution of|plea|lawsuit|litigation|court|\bdoj\b|parquet|penalt|fine\b|class action"),
    ("leadership", r"\bceo\b|\bcfo\b|appoint|board|director|executive|president|\bnames\b|retire|\bchair"),
    ("technology", r"technolog|subsea 2\.0|robot|all-electric|electric|digital|\bai\b|artificial intelligence|qualif|launch|hydrogen|carbon|co2|\bccs\b|wind|new energ|innovat|patent|geotherm"),
    ("operations", r"deliver|first oil|first gas|start-up|startup|milestone|record|completes|completed|installed|installation|\bfirst\b.*\btree\b|on stream|uptime|pumping|frac"),
    ("people", r"talent|apprentice|stem|education|school|inclusion|diversity|women|mental health|accessib|disabilit|local content|workforce|training|employee|volunteer|charity|community|students?|graduates?|safety award|recogni[sz]ed|award|prize|best paper|champion|wins"),
    ("market", r"stock|shares|price target|upgrade|downgrade|analyst|\brating\b|\bbuy\b|\bsell\b|\bhold\b|stake|holdings|position in|short interest|valuation|investors?\b"),
]
SIZES = {"significant": (75, 250), "sizable": (250, 500), "substantial": (250, 500), "large": (500, 1000), "major": (1000, None)}


def category(title: str) -> str:
    t = " " + norm(title) + " "
    for cat, rx in RULES:
        if re.search(rx, t):
            return cat
    return "other"


def item_id(*parts: str) -> str:
    return hashlib.sha1("|".join(parts).encode()).hexdigest()[:12]


# ---------------------------------------------------------------- official archive
def official(items: dict) -> int:
    page = get(SITE + "/en/media/press-releases/", BROWSER).decode("utf8", "ignore")
    found = re.findall(r'<div class="box-out ([^"]*)" data-type="([^"]*)">.*?feature-date">([^<]*)</p>.*?<a href="([^"]*)">([^<]*)</a>', page, re.S)
    if len(found) < 50:
        raise RuntimeError(f"official archive: only {len(found)} items, page layout may have changed")
    n = 0
    for _, kind, when, href, title in found:
        title = re.sub(r"\s+", " ", html.unescape(title)).strip()
        try:
            d = datetime.strptime(when.strip(), "%B %d, %Y").date().isoformat()
        except ValueError:
            continue
        if d < "2000-01-01":  # case studies carry no date: not on a timeline
            continue
        url = urllib.parse.urljoin(SITE, href.split("?")[0])
        iid = item_id("official", url)
        if iid not in items:
            n += 1
            items[iid] = {"id": iid, "date": d, "title": title, "url": url, "source": "TechnipFMC", "kind": "official",
                          "type": {"press-releases": "Press release", "news": "Company news", "case-studies": "Case study"}.get(kind, kind), "cat": category(title),
                          "seen": date.today().isoformat()}
        else:
            items[iid].update(date=d, title=title)
    return n


def contract_sizes(items: dict) -> int:
    """TechnipFMC names a contract's size with a word (significant, substantial, large, major) defined in a footnote.
    Read the release once and keep the word; at most MAX_FETCH pages per run."""
    todo = [x for x in items.values() if x["kind"] == "official" and x["cat"] == "contracts" and "size" not in x]
    todo.sort(key=lambda x: x["date"], reverse=True)
    done = 0
    for x in todo[:MAX_FETCH]:
        try:
            t = text_of(get(x["url"], BROWSER).decode("utf8", "ignore"))
        except Exception as e:
            errors.append(f"size {x['url']}: {type(e).__name__}")
            continue
        m = re.search(r"\b[aA] [“\"]([a-z]+)[”\"] (?:contract|award|order)s?\b[^.]{0,30}?\b(?:is|are|ranges?|represents?)\b", t)
        word = m.group(1).lower() if m else None
        if not word:
            m = re.search(r"\b(significant|sizable|substantial|large|major)\*", t)
            word = m.group(1).lower() if m else None
        x["size"] = word if word in SIZES else ""
        done += 1
        time.sleep(0.6)
    return done


# ---------------------------------------------------------------- SEC filings
ITEMS_8K = {"1.01": "Material agreement", "1.02": "Agreement ended", "2.01": "Acquisition or sale completed", "2.02": "Quarterly results", "2.03": "New debt",
            "2.05": "Restructuring costs", "2.06": "Impairment", "3.03": "Shareholder rights changed", "5.02": "Directors or officers changed",
            "5.03": "Articles or bylaws amended", "5.07": "Shareholder vote results", "7.01": "Investor presentation (Reg FD)", "8.01": "Other events"}
FORMS = {"10-K": "Annual report (10-K)", "10-Q": "Quarterly report (10-Q)", "DEF 14A": "Proxy statement (DEF 14A)", "8-K": "Current report (8-K)", "S-8": "Employee share plan (S-8)",
         "SD": "Conflict minerals report (SD)", "11-K": "Employee savings plan (11-K)"}


def sec_filings(items: dict) -> int:
    s = json.loads(get(f"https://data.sec.gov/submissions/CIK{CIK}.json"))
    pages = [s["filings"]["recent"]]
    for f in s["filings"].get("files", []):  # older filings live in extra pages
        try:
            pages.append(json.loads(get("https://data.sec.gov/submissions/" + f["name"])))
            time.sleep(0.3)
        except Exception as e:
            errors.append(f"sec page {f['name']}: {type(e).__name__}")
    n = 0
    for r in pages:
        for i, form in enumerate(r["form"]):
            if form not in FORMS:
                continue
            acc = r["accessionNumber"][i]
            url = f"https://www.sec.gov/Archives/edgar/data/{int(CIK)}/{acc.replace('-', '')}/{r['primaryDocument'][i]}"
            codes = [c for c in (r.get("items", [""] * len(r["form"]))[i] or "").split(",") if c and c != "9.01"]
            what = "; ".join(ITEMS_8K.get(c, f"Item {c}") for c in codes)
            title = FORMS[form] + (f": {what}" if what else "")
            iid = item_id("sec", acc)
            if iid not in items:
                n += 1
                items[iid] = {"id": iid, "date": r["filingDate"][i], "title": title, "url": url, "source": "SEC EDGAR", "kind": "sec", "type": form,
                              "cat": "results" if "2.02" in codes or form in ("10-K", "10-Q") else "leadership" if "5.02" in codes else "filings", "seen": date.today().isoformat()}
    return n


# ---------------------------------------------------------------- press coverage
FEEDS = [("Google News", "https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"), ("Bing News", "https://www.bing.com/news/search?q={q}&format=rss")]
JUNK = re.compile(r"stock price news quote|options chain|analyst insights price targets|stock quote|historical prices|stock price today|quote history|price history|share price chart|^fti stock|stock forecast")
QUERIES = ["TechnipFMC", '"TechnipFMC" contract', '"TechnipFMC" subsea', '"TechnipFMC" stock', '"Technip FMC"']


def press(items: dict) -> int:
    official_titles = [norm(x["title"]) for x in items.values() if x["kind"] == "official"]
    have = {norm(x["title"]) for x in items.values() if x["kind"] == "press"}
    n = 0
    for name, tpl in FEEDS:
        for q in QUERIES:
            try:
                root = ET.fromstring(get(tpl.format(q=urllib.parse.quote(q)), BROWSER))
            except Exception as e:
                errors.append(f"{name} '{q}': {type(e).__name__}")
                continue
            for it in root.iter("item"):
                title = (it.findtext("title") or "").strip()
                link = (it.findtext("link") or "").strip()
                src = (it.findtext("source") or "").strip()
                if name == "Google News" and " - " in title:  # "Headline - Publisher"
                    title, _, pub = title.rpartition(" - ")
                    src = src or pub
                if name == "Bing News":
                    src = src or next((c.text for c in it if c.tag.endswith("Source") and c.text), "") or urllib.parse.urlsplit(link).netloc
                    m = re.search(r"[?&]url=([^&]+)", link)
                    link = urllib.parse.unquote(m.group(1)) if m else link
                try:
                    d = parsedate_to_datetime(it.findtext("pubDate") or "").astimezone(timezone.utc).date().isoformat()
                except Exception:
                    d = date.today().isoformat()
                key = norm(title)
                if not title or not link or key in have or not re.search(r"technip|\bfti\b", key) or JUNK.search(key):
                    continue
                if any(o and (o in key or key in o) for o in official_titles):
                    continue  # the company's own release, already on the timeline
                have.add(key)
                iid = item_id("press", key)
                items[iid] = {"id": iid, "date": d, "title": html.unescape(title), "url": link, "source": src or name, "kind": "press", "type": "Press",
                              "cat": category(title), "seen": date.today().isoformat()}
                n += 1
            time.sleep(1)
    return n


# ---------------------------------------------------------------- financials from XBRL
TAGS = {
    "revenue": ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax"],
    "net_income": ["NetIncomeLoss"],
    "op_income": ["OperatingIncomeLoss"],
    "pretax": ["IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest"],
    "rnd": ["ResearchAndDevelopmentExpense"],
    "sga": ["SellingGeneralAndAdministrativeExpense"],
    "dna": ["DepreciationDepletionAndAmortization"],
    "ocf": ["NetCashProvidedByUsedInOperatingActivities"],
    "capex": ["PaymentsToAcquirePropertyPlantAndEquipment"],
    "buyback": ["PaymentsForRepurchaseOfCommonStock", "PaymentsForRepurchaseOfEquity"],
    "dividends": ["PaymentsOfDividendsCommonStock", "PaymentsOfDividends"],
}
INSTANT = {"cash": ["CashAndCashEquivalentsAtCarryingValue"], "debt": ["LongTermDebt"], "backlog": ["RevenueRemainingPerformanceObligation"],
           "equity": ["StockholdersEquity"], "assets": ["Assets"]}
EPS = ["EarningsPerShareDiluted"]


def days(a: str, b: str) -> int:
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def latest(facts: list) -> dict:
    """One value per period: the most recently filed one (later filings restate earlier years)."""
    out: dict = {}
    for f in facts:
        k = (f.get("start"), f["end"])
        if k not in out or f["filed"] > out[k]["filed"]:
            out[k] = f
    return out


def series(g: dict, tags: list[str], unit: str = "USD"):
    """Quarterly and annual values for a flow (income or cash flow), deriving quarters from year-to-date figures."""
    facts = []
    for t in tags:
        facts += [f for f in g.get(t, {}).get("units", {}).get(unit, []) if f.get("start")]
    per = latest(facts)
    q, y = {}, {}
    by_start: dict[str, dict[str, float]] = {}
    for (s, e), f in per.items():
        n = days(s, e)
        if 80 <= n <= 100:
            q[e] = f["val"]
        if 350 <= n <= 380:
            y[e[:4]] = f["val"]
        by_start.setdefault(s, {})[e] = f["val"]
    for s, ends in by_start.items():  # 3, 6, 9 and 12 months from the same start: the differences are quarters
        prev_end, prev = s, 0.0
        for e in sorted(ends):
            if 80 <= days(prev_end, e) <= 100 and e not in q:
                q[e] = ends[e] - prev
            prev_end, prev = e, ends[e]
    return q, y


def instant(g: dict, tags: list[str]):
    facts = []
    for t in tags:
        facts += [f for f in g.get(t, {}).get("units", {}).get("USD", []) if not f.get("start")]
    return {e: f["val"] for (_, e), f in latest(facts).items()}


def financials() -> dict:
    f = json.loads(get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{CIK}.json"))
    g = f["facts"]["us-gaap"]
    out = {"quarters": {}, "years": {}, "points": {}}
    for k, tags in TAGS.items():
        q, y = series(g, tags)
        for e, v in q.items():
            out["quarters"].setdefault(e, {})[k] = v
        for e, v in y.items():
            out["years"].setdefault(e, {})[k] = v
    q, y = series(g, EPS, "USD/shares")
    for e, v in q.items():
        out["quarters"].setdefault(e, {})["eps"] = v
    for e, v in y.items():
        out["years"].setdefault(e, {})["eps"] = v
    for k, tags in INSTANT.items():
        for e, v in instant(g, tags).items():
            out["points"].setdefault(e, {})[k] = v
    sh = [x for x in f["facts"].get("dei", {}).get("EntityCommonStockSharesOutstanding", {}).get("units", {}).get("shares", [])]
    out["shares"] = {x["end"]: x["val"] for x in sorted(sh, key=lambda x: x["filed"])}
    for bucket in (out["quarters"], out["years"]):
        for v in bucket.values():
            if "ocf" in v and "capex" in v:
                v["fcf"] = v["ocf"] - v["capex"]
    out["quarters"] = {k: out["quarters"][k] for k in sorted(out["quarters"]) if k >= "2016-01-01"}
    out["source"] = f"https://data.sec.gov/api/xbrl/companyfacts/CIK{CIK}.json"
    return out


def price() -> dict:
    """Daily closes for ten years from Yahoo Finance's public chart endpoint."""
    tried = []
    for host in ("query1", "query2"):
        try:
            r = json.loads(get(f"https://{host}.finance.yahoo.com/v8/finance/chart/FTI?range=10y&interval=1d"))["chart"]["result"][0]
            rows = [[datetime.fromtimestamp(t, timezone.utc).date().isoformat(), round(c, 2)] for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c is not None]
            if len(rows) > 200:
                return {"symbol": "FTI", "rows": rows, "source": "Yahoo Finance"}
        except Exception as e:
            tried.append(f"{host}: {type(e).__name__}")
        time.sleep(3)
    raise RuntimeError("price: Yahoo Finance unavailable (" + ", ".join(tried) + "); last saved prices kept")


# ---------------------------------------------------------------- run
def main() -> None:
    news = {x["id"]: x for x in load("news.json", {"items": []})["items"]}
    counts = {}
    for name, fn in (("official", official), ("sec", sec_filings), ("press", press)):
        try:
            counts[name] = fn(news)
        except Exception as e:
            errors.append(f"{name}: {type(e).__name__}: {e}"[:300])
    try:
        counts["sizes"] = contract_sizes(news)
    except Exception as e:
        errors.append(f"sizes: {type(e).__name__}")
    for x in news.values():
        if x["kind"] != "sec":
            x["cat"] = category(x["title"])
        if x.get("size") == "":  # some releases name the size in the headline only ("Awarded Large iEPCI Contract")
            m = re.search(r"\b(significant|sizable|substantial|large|major)\b", x["title"].lower())
            if m:
                x["size"] = m.group(1)
    news = {k: x for k, x in news.items() if x["date"] >= "2000-01-01" and not (x["kind"] == "press" and JUNK.search(norm(x["title"])))}
    items = sorted(news.values(), key=lambda x: (x["date"], x["id"]), reverse=True)
    save("news.json", {"items": items})
    for name, fn, file in (("financials", financials, "financials.json"), ("price", price, "price.json")):
        try:
            save(file, fn())
            counts[name] = "ok"
        except Exception as e:
            errors.append(f"{name}: {type(e).__name__}: {e}"[:300])
    meta = load("meta.json", {})
    meta.update(updated=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), counts=counts, errors=errors, total=len(items))
    save("meta.json", meta)
    print(json.dumps({"new": counts, "total": len(items), "errors": errors}, indent=1))


if __name__ == "__main__":
    main()
