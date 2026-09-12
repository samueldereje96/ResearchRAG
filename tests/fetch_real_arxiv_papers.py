"""
Search arXiv API for real papers on respiratory, cough, and lung sound audio analysis.
"""

import sys
import xml.etree.ElementTree as ET
import httpx

sys.stdout.reconfigure(encoding="utf-8")

queries = [
    'all:cough AND all:audio',
    'all:"respiratory sound" AND all:"deep learning"',
    'all:"lung sound" AND all:classification',
    'all:"cough sound" AND all:detection',
    'all:"Audio Spectrogram Transformer"',
]

ns = {"atom": "http://www.w3.org/2005/Atom"}
found_papers = {}

for q in queries:
    url = f"https://export.arxiv.org/api/query?search_query={q}&max_results=25"
    print(f"Searching arXiv: {q}...")
    r = httpx.get(url, timeout=30.0)
    root = ET.fromstring(r.text)
    entries = root.findall("atom:entry", ns)
    
    for entry in entries:
        id_elem = entry.find("atom:id", ns)
        title_elem = entry.find("atom:title", ns)
        summary_elem = entry.find("atom:summary", ns)
        published_elem = entry.find("atom:published", ns)
        author_elems = entry.findall("atom:author", ns)
        
        if id_elem is not None and title_elem is not None:
            aid = id_elem.text.split("/abs/")[-1].split("v")[0]
            title = " ".join(title_elem.text.split())
            abstract = " ".join(summary_elem.text.split()) if summary_elem is not None else ""
            year = int(published_elem.text[:4]) if published_elem is not None else 2021
            authors = [a.find("atom:name", ns).text for a in author_elems if a.find("atom:name", ns) is not None]
            
            # Filter strictly for audio/cough/respiratory relevance
            text_combo = (title + " " + abstract).lower()
            if any(k in text_combo for k in ["cough", "respiratory", "lung sound", "auscultation", "wheeze", "crackle", "spectrogram transformer", "breathing"]):
                if aid not in found_papers:
                    found_papers[aid] = {
                        "arxiv_id": aid,
                        "title": title,
                        "authors": authors,
                        "year": year,
                        "abstract": abstract,
                        "url": f"https://arxiv.org/pdf/{aid}.pdf"
                    }

print(f"\nTotal unique relevant papers found: {len(found_papers)}")
for aid, p in list(found_papers.items())[:35]:
    print(f"  [{aid}] ({p['year']}) {p['title'][:70]}...")
