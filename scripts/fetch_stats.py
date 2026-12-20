"""Download aggregate visitor counts by country from GoatCounter into visitors.json."""
import datetime as dt
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request

code = re.search(r"GOATCOUNTER_CODE = '([a-z0-9-]*)'", open("script.js").read()).group(1)
token = os.environ.get("GOATCOUNTER_TOKEN", "")
if not code or not token:
    print("Skipping: set GOATCOUNTER_CODE in script.js and the GOATCOUNTER_TOKEN secret first.")
    raise SystemExit(0)


def fail(message):
    # ::error:: shows up as a public annotation on the run page
    print(f"::error title=GoatCounter fetch failed::{message}")
    raise SystemExit(message)


def fetch(request, attempts=5):
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:300]
            print(f"HTTP {e.code} from GoatCounter (attempt {attempt}/{attempts}): {body}")
            if e.code not in (429, 500, 502, 503, 504) or attempt == attempts:
                fail(f"HTTP {e.code}: {body[:150]!r}. 401/403 = check GOATCOUNTER_TOKEN; 404 = check site code.")
        except (urllib.error.URLError, TimeoutError) as e:
            print(f"Network error (attempt {attempt}/{attempts}): {e}")
            if attempt == attempts:
                fail(f"could not reach GoatCounter: {e}")
        time.sleep(5 * attempt)


def locations(start, end):
    rows, offset = [], 0
    while True:
        query = urllib.parse.urlencode({"start": start, "end": end, "limit": 100, "offset": offset})
        request = urllib.request.Request(
            f"https://{code}.goatcounter.com/api/v0/stats/locations?{query}",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
        data = fetch(request)
        page = data.get("stats") or []
        rows += [{"code": r.get("id", ""), "name": r.get("name", ""), "count": r["count"]} for r in page]
        time.sleep(0.5)  # stay under the API rate limit
        if not data.get("more") or not page:
            return rows
        offset += len(page)


now = dt.datetime.now(dt.timezone.utc).replace(minute=0, second=0, microsecond=0)
fmt = "%Y-%m-%dT%H:%M:%SZ"
end = now.strftime(fmt)
ranges = {"all": "2026-01-01T00:00:00Z"}
ranges.update({k: (now - dt.timedelta(days=n)).strftime(fmt) for k, n in (("30d", 30), ("7d", 7))})

with open("visitors.json", "w") as out:
    json.dump({"updated": end, "ranges": {k: locations(v, end) for k, v in ranges.items()}}, out)
