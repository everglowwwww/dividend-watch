"""Independent CSI and ChinaBond daily import. Only complete same-day records are published."""
import csv
import fcntl
import hashlib
import json
import math
import os
import sqlite3
import sys
import time
from datetime import datetime, date, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
import xlrd
from lxml import html

DATA = Path(__file__).resolve().parent / "data"
CODES = ("H30269", "000922")
CSI = "https://oss-ch.csindex.com.cn/static/html/csindex/public/uploads/file/autofile/indicator/{}indicator.xls"
LEVEL = "https://www.csindex.com.cn/csindex-home/perf/index-perf"
BOND = "https://yield.chinabond.com.cn/cbweb-pbc-web/pbc/historyQuery"
CN = ZoneInfo("Asia/Shanghai")


def valid(value, lower, upper):
    x = float(value)
    if not math.isfinite(x) or not lower <= x <= upper:
        raise ValueError(f"Invalid numeric value {x}")
    return x


def day(value, start, end, seen):
    d = date.fromisoformat(str(value))
    key = d.strftime("%Y%m%d")
    if not start <= d <= end or key in seen:
        raise ValueError(f"Invalid date or duplicate {d}")
    return key


def valuations(raw, code, start, end):
    sheet = xlrd.open_workbook(file_contents=raw).sheet_by_index(0)
    if not all(k in str(sheet.cell_value(0, i)) for i, k in enumerate(("P/E1","P/E2","D/P1","D/P2"),6)):
        raise ValueError("CSI column layout changed")
    rows = {}
    for i in range(1, sheet.nrows):
        r = sheet.row_values(i)
        if r[1] != code:
            raise ValueError("Unexpected index")
        key = day(r[0], start, end, rows)
        rows[key] = [valid(v, 0.01, 1000) for v in r[6:8]] + [valid(v, 0, 100) for v in r[8:10]]
    return rows


def levels(raw, code, start, end):
    rows = {}
    for r in json.loads(raw)["data"]:
        if r["indexCode"] != code:
            raise ValueError("Unexpected quote")
        key = day(r["tradeDate"], start, end, rows)
        # CSI may copy the next trading day's price onto a non-trading start date.
        # This 75-day query overlaps the 20-day valuation file by a wide margin.
        if key != start.strftime("%Y%m%d"):
            rows[key] = valid(r["close"], 1, 1e7)
    return rows


def treasury(raw, start, end):
    doc = html.fromstring(raw.decode("utf-8"))
    rows = {}
    for table in doc.xpath("//table"):
        pos = None
        for row in table.xpath(".//tr"):
            fields = [c.text_content().strip() for c in row.xpath("./th|./td")]
            if fields[:2] == ["曲线名称", "日期"]:
                pos = fields.index("10年")
            elif pos is not None and fields[:1] == ["中债国债收益率曲线"]:
                key = day(fields[1], start, end, rows)
                rows[key] = valid(fields[pos], -5, 20)
    return rows


def fetch(url, args, parse):
    for attempt in range(3):
        try:
            r = requests.get(url, params=args, timeout=(6,18))
            r.raise_for_status()
            records = parse(r.content)
            if not records:
                raise ValueError("No matching records")
            return records
        except Exception:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt+1))


