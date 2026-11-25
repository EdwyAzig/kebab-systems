"""Build the web app's read-only research dataset from retained source records."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
parts = [json.loads((root / 'research' / filename).read_text(encoding='utf-8-sig'))
         for filename in ('torino-a-m.json', 'torino-n-z.json', 'torino-audit-1.json', 'torino-audit-2.json')]
restaurants = []
seen = set()
for part in parts:
    for restaurant in part['restaurants']:
        identity = restaurant['sourceUrl'].rstrip('/')
        if identity in seen:
            continue
        seen.add(identity)
        restaurants.append(restaurant)
restaurants.sort(key=lambda item: item['name'].casefold())
data = {
    'checkedAt': '2026-11-24',
    'scope': 'Schede da menu online riferiti a Torino. Non è un censimento completo dei negozi fisici.',
    'restaurants': restaurants,
    'directoryBaseline': parts[1]['directoryBaseline'],
    'candidates': parts[1]['unverifiedCandidates'],
    'additionalCandidates': parts[0]['unverifiedCandidates'] + parts[1].get('additionalCandidates', []),
    'candidateAudit': parts[2]['candidateAudit'] + parts[3]['candidateAudit'],
    'stats': {'menuRecords': len(restaurants), 'observedProducts': sum(len(r['products']) for r in restaurants),
              'directoryRecords': len(parts[1]['unverifiedCandidates'])},
}
target = root / 'webapp' / 'data' / 'torino.json'
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(data['stats']))
