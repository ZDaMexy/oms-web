"""Export committed native OMS sources, locked dependencies and unchanged adapters."""
import argparse
import ast
from datetime import datetime, timezone
import gzip
import hashlib
import io
import json
import runpy
from pathlib import Path, PurePosixPath
import subprocess
import tarfile
from build_inputs import BUILD_PATHS, committed_hashes
from php_runtime import RUNTIME_ARCHIVE, file_sha256, inspect_runtime

WEB = Path(__file__).resolve().parent.parent
BACKEND = WEB.parent.parent / 'oms-server/oms-backend'
CLIENT = WEB.parent.parent / 'oms'
LEGACY = CLIENT / 'artifacts/oms-deai-20261007/oms-ir-d1f052b93a81-e6fdf914cb04.tar.gz'
BEATORAJA_089 = 'beatoraja-089'
LEGACY_SHA = 'b2bc5c490b5f2e6bddb72bb4cdb35ab0b7412507d4ae8b9ac8bc3cd59b78e62b'

def git(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *args])

def archive_files(repo, revision, *paths):
    with tarfile.open(fileobj=io.BytesIO(git(repo, 'archive', '--format=tar', revision, '--', *paths))) as archive:
        result = {}
        for entry in archive:
            if entry.isdir():
                continue
            if not entry.isfile() or PurePosixPath(entry.name).is_absolute() or '..' in PurePosixPath(entry.name).parts:
                raise ValueError('Committed source export accepts regular files only')
            result[entry.name] = archive.extractfile(entry).read()
        return result

def tar_bytes(files):
    out = io.BytesIO()
    with gzip.GzipFile(fileobj=out, mode='wb', filename='', mtime=0) as compressed:
        with tarfile.open(fileobj=compressed, mode='w|') as archive:
            for name, data in sorted(files.items()):
                entry = tarfile.TarInfo(name)
                entry.size, entry.mode = len(data), 0o644
                archive.addfile(entry, io.BytesIO(data))
    return out.getvalue()

def checked_build(web, revision):
    raw = (web / 'artifacts/production/compiled-inputs.json').read_bytes()
    receipt = json.loads(raw)
    if receipt.get('passed') is not True:
        raise ValueError('A successful front-end build is required')
    if committed_hashes(web, receipt['inputs'], revision=revision) != receipt['inputs']:
        raise ValueError('The published commit differs from the compiled front-end sources')
    return receipt['assets'], hashlib.sha256(raw).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--beatoraja-089-verification', type=Path,
                        default=BACKEND / 'adapters/build/java/beatoraja-089/sdk-http-verification.json')
    args = parser.parse_args()
    heads = {name: git(repo, 'rev-parse', 'HEAD').decode().strip() for name, repo in [('backend', BACKEND), ('website', WEB), ('client', CLIENT)]}
    web_paths = ('app', 'config', 'routes', 'bootstrap', 'resources/views', 'resources/lang', 'resources/oms', 'public', 'deploy', 'artisan', 'composer.json', 'composer.lock', 'LICENCE')
    if git(WEB, 'status', '--porcelain', '--untracked-files=no', '--', *web_paths) or git(WEB, 'status', '--porcelain', '--', *BUILD_PATHS):
        raise ValueError('Commit the reviewed native runtime and publisher before exporting')
    compiled_assets, receipt_sha = checked_build(WEB, heads['website'])
    tree = ast.parse(git(BACKEND, 'show', heads['backend'] + ':scripts/build_release.py'))
    backend_paths = next(ast.literal_eval(node.value) for node in tree.body if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'BACKEND_FILES' for t in node.targets))
    if git(BACKEND, 'status', '--porcelain', '--', *backend_paths):
        raise ValueError('Uncommitted backend runtime changes cannot be published')
    files = {'backend/' + name: data for name, data in archive_files(BACKEND, heads['backend'], *backend_paths).items()}
    files.update({'web/' + name: data for name, data in archive_files(WEB, heads['website'], *web_paths).items() if not name.startswith(('bootstrap/cache/', 'public/assets/'))})
    for prefix in ('vendor', 'public/assets'):
        root = WEB / prefix
        for path in sorted(root.rglob('*')):
            if path.is_symlink():
                # Composer executable proxies are build-time tools, not runtime.
                if prefix == 'vendor' and path.relative_to(root).parts[0] == 'bin':
                    continue
                raise ValueError('Unexpected dependency link')
            if path.is_file():
                name = path.relative_to(WEB).as_posix()
                if name.startswith('vendor/bin/'):
                    continue
                files['web/' + name] = path.read_bytes()
    # Verify the actual bytes being packed, including the full set of retained asset names.
    assets = {name[4:]: hashlib.sha256(data).hexdigest() for name, data in files.items() if name.startswith('web/public/assets/')}
    if assets != compiled_assets:
        raise ValueError('Production assets differ from the successful front-end build')
    if file_sha256(LEGACY) != LEGACY_SHA:
        raise ValueError('Original adapter package SHA-256 mismatch')
    with tarfile.open(LEGACY) as old:
        old_manifest = json.load(old.extractfile('release.json'))
        for name, checksum in old_manifest['files'].items():
            if name.startswith('web/ir/adapters/'):
                data = old.extractfile(name).read()
                if hashlib.sha256(data).hexdigest() != checksum:
                    raise ValueError(f'Original adapter SHA-256 mismatch: {name}')
                files[name] = data
    versions = json.loads(files['web/ir/adapters/versions.json'])
    if any(row['backend_commit'] != old_manifest['backend_commit'] for row in versions['items']):
        raise ValueError('Original adapter commit mismatch')
    if git(BACKEND, 'status', '--porcelain', '--', 'scripts/build_release.py'):
        raise ValueError('Commit the adapter verifier before publishing')
    verify_adapters = runpy.run_path(str(BACKEND / 'scripts/build_release.py'))['java_adapter_assets']
    extra_files, extra_items = verify_adapters(BACKEND, args.beatoraja_089_verification, {BEATORAJA_089})
    if len(extra_items) != 1 or files.keys() & extra_files.keys():
        raise ValueError('Expected a single additional adapter with separate files')
    files.update(extra_files)
    versions['items'].extend(extra_items)
    files['web/ir/adapters/versions.json'] = json.dumps(versions, ensure_ascii=False, indent=2).encode()
    supplemental = {row['target']: row['backend_commit'] for row in extra_items}
    # Corresponding source has all committed web inputs, locks, licences and
    # exact backend inputs. Never include developer caches, env files or data.
    sources = {'web/' + name: data for name, data in archive_files(WEB, heads['website']).items()}
    sources.update({name: data for name, data in files.items() if name.startswith('backend/')})
    for row in extra_items:
        for input_ in row['source_files']:
            name = input_['path']
            sources['backend/' + name] = git(BACKEND, 'show', row['backend_commit'] + ':' + name)
    sources['source-manifest.json'] = json.dumps({'backend_commit': heads['backend'], 'website_commit': heads['website'], 'adapter_backend_commit': old_manifest['backend_commit'], 'supplemental_adapter_commits': supplemental, 'files': {name: hashlib.sha256(data).hexdigest() for name, data in sources.items()}}, indent=2).encode()
    files['web/public/oms-web-source.tar.gz'] = tar_bytes(sources)
    runtime = WEB / 'artifacts/production' / RUNTIME_ARCHIVE
    php_runtime = inspect_runtime(runtime)
    file_map = json.dumps({'files': {name: hashlib.sha256(data).hexdigest() for name, data in sorted(files.items())}, 'file_bytes': {name: len(data) for name, data in sorted(files.items())}}, separators=(',', ':')).encode()
    manifest = {
        'format': 3, 'runtime_kind': 'native-osu-web-1', 'database_schema_version': 3,
        'release_id': heads['backend'][:12] + '-' + heads['website'][:12],
        **{name + '_commit': commit for name, commit in heads.items()},
        'public_archive': old_manifest['public_archive'],
        'adapter_source': {'backend_commit': old_manifest['backend_commit'], 'original_release': old_manifest['release_id'], 'original_package_sha256': LEGACY_SHA, 'artifacts_rebuilt': False, 'supplemental': supplemental},
        'php_runtime': php_runtime,
        'compiled_input_sha256': receipt_sha,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'files_manifest': {'path': 'runtime-files.json', 'sha256': hashlib.sha256(file_map).hexdigest(), 'bytes': len(file_map), 'count': len(files)},
    }
    files['runtime-files.json'] = file_map
    files['release.json'] = json.dumps(manifest, ensure_ascii=False, indent=2).encode()
    if len(files['release.json']) >= 1024 * 1024:
        raise ValueError('The fixed maintenance helper caps release metadata at 1 MiB')
    args.output.mkdir(parents=True, exist_ok=False)
    package = args.output / ('oms-native-' + manifest['release_id'] + '.tar.gz')
    package.write_bytes(tar_bytes(files))
    (args.output / 'release.json').write_bytes(files['release.json'])
    receipt = {'release_id': manifest['release_id'], 'package': package.name, 'bytes': package.stat().st_size, 'sha256': file_sha256(package), 'runtime_file_count': manifest['files_manifest']['count'], 'adapter_source': manifest['adapter_source']}
    (args.output / 'package-receipt.json').write_text(json.dumps(receipt, indent=2))
    print(json.dumps(receipt))

if __name__ == '__main__':
    main()
