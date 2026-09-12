"""
Audit all papers in manifest against arXiv API.
"""

import json
import sys
import xml.etree.ElementTree as ET
import httpx

sys.stdout.reconfigure(encoding="utf-8")

with open("data/raw/manifest.json", "r", encoding="utf-8") as f:
    manifest = json.load(f)

id_list = ",".join([m["arxiv_id"] for m in manifest if m.get("arxiv_id")])
url = f"https://export.arxiv.org/api/query?id_list={id_list}&max_results=50"

print(f"Querying arXiv API for {len(manifest)} papers...")
r = httpx.get(url, timeout=30.0)
root = ET.fromstring(r.text)

# Atom namespace
ns = {"atom": "http://www.w3.org/2005/Atom"}
entries = root.findall("atom:entry", ns)

arxiv_data = {}
for entry in entries:
    id_elem = entry.find("atom:id", ns)
    title_elem = entry.find("atom:title", ns)
    if id_elem is not None and title_elem is not None:
        # arXiv ID is at the end of the URL
        aid = id_elem.text.split("/abs/")[-1].split("v")[0]
        title = " ".join(title_elem.text.split())
        arxiv_data[aid] = title

mismatches = []
for m in manifest:
    aid = m.get("arxiv_id")
    actual_title = arxiv_data.get(aid, "NOT_FOUND")
    exp_words = set(m["title"].lower().split())
    act_words = set(actual_title.lower().split())
    overlap = len(exp_words.intersection(act_words))
    
    if overlap < 2:
        mismatches.append((m["paper_id"], aid, m["title"], actual_title))

print("\n" + "=" * 60)
print(f"Total Papers Checked: {len(manifest)}")
print(f"Total Matches:        {len(manifest) - len(mismatches)}")
print(f"Total Mismatches:     {len(mismatches)}")
print("=" * 60)

for pid, aid, exp, act in mismatches:
    print(f"\n[MISMATCH] {pid} (arXiv: {aid})")
    print(f"  Manifest Expected: {exp}")
    print(f"  arXiv Actual:      {act}")
