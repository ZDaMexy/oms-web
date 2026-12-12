# Licensed under AGPL-3.0-or-later; see LICENCE.
"""One explicit startup check of local pages; no polling or third-party requests."""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import time

import httpx


root = Path(__file__).resolve().parents[1]
routes = ('/', '/news', '/download', '/help', '/credits', '/account', '/ir', '/rankings', '/community')
rows = []


def get(route):
    began = time.monotonic()
    response = client.get(route)
    rows.append({'path': route, 'status': response.status_code, 'ms': round((time.monotonic() - began) * 1000, 3)})
    response.raise_for_status()
    return response


def check_adapters():
    sections = json.loads((root / 'resources/oms/help.json').read_bytes())
    downloads = {link['href'] for section in sections for link in section.get('links', [])
                 if link['href'].startswith('/ir/adapters/')}
    manifest = '/ir/adapters/versions.json'
    downloads.remove(manifest)
    items = get(manifest).json()['items']
    checksums = {'/ir/adapters/' + item['file']: item['sha256'] for item in items}
    binaries = {path for path in downloads if path.endswith(('.jar', '.dll'))}
    if not binaries or len(items) != len(checksums):
        raise ValueError('Expected plugin links in help and unique filenames in the adapter manifest')
    if binaries != checksums.keys():
        raise ValueError(f'Adapter manifest and help disagree: {sorted(binaries ^ checksums.keys())}')
    for path in sorted(downloads):
        data = get(path).content
        if not data or (path in checksums and hashlib.sha256(data).hexdigest() != checksums[path]):
            raise ValueError(f'Invalid adapter download: {path}')


ready = False
started = datetime.now(timezone.utc)
output = root / ('artifacts/startup-warm-' + started.strftime('%Y%m%d-%H%M%S-%f') + '.json')
with httpx.Client(base_url='http://127.0.0.1:8090', trust_env=False, timeout=35, follow_redirects=False) as client:
    try:
        for route in routes:
            if 'OMS' not in get(route).text:
                raise ValueError(f'The native page did not render: {route}')
        check_adapters()
        ready = True
    finally:
        output.write_text(json.dumps({'started_at': started.isoformat(), 'requests': rows,
                                      'all_pages_ready': ready,
                                      'one_local_startup_check': True, 'third_party_requests': False}, ensure_ascii=False, indent=2))
print('Local native pages and approved adapters are ready.')
