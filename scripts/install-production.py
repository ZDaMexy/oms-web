"""Install a verified immutable native release; never activate it or touch live data."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tarfile
from php_runtime import file_sha256, inspect_runtime

PYTHON_RUNTIME = Path('/opt/python-runtimes/cpython-3.12.16-linux-x86_64-gnu')
PYTHON_EXECUTABLE = PYTHON_RUNTIME / 'bin/python3'
PYTHON_RUNTIME_GUARD = r'''import sys,ssl,sqlite3,re
from pathlib import Path
if sys.version_info[:2] != (3,12) or sys.version_info[:3] < (3,12,16):
    raise RuntimeError("Python 3.12.16 or newer in the 3.12 series is required")
if Path(sys.base_prefix).resolve() != Path(sys.argv[1]).resolve():
    raise RuntimeError("The release must use the shared Python runtime")
# Only stable OpenSSL versions and the optional standard release date qualify.
openssl_version = re.fullmatch(r"OpenSSL ([0-9]+)\.([0-9]+)\.([0-9]+)(?: [0-9]{1,2} [A-Za-z]{3} [0-9]{4})?", ssl.OPENSSL_VERSION)
if openssl_version is None or tuple(map(int,openssl_version.groups())) < (3,5,9):
    raise RuntimeError("OpenSSL 3.5.9 or newer stable release is required")
if sqlite3.sqlite_version_info < (3,51,3):
    raise RuntimeError("SQLite 3.51.3 or newer is required")
'''
PYTHON_ENVIRONMENT_GUARD = PYTHON_RUNTIME_GUARD + '''import importlib.metadata as metadata
if tuple(map(int,metadata.version("certifi").split("."))) < (2026,10,19):
    raise RuntimeError("certifi trust store needs security update")
'''


def require(condition, message):
    if not condition:
        raise ValueError(message)


def install_python(backend, wheelhouse):
    uv = '/opt/oms-ir/tools/uv-0.13.4/uv'
    venv = backend / '.venv'
    python = str(venv / 'bin/python')
    env = {**os.environ, 'UV_CACHE_DIR': '/opt/oms-ir/cache', 'UV_PROJECT_ENVIRONMENT': str(venv)}
    offline = ['--offline', '--no-managed-python', '--no-python-downloads']
    project = ['--project', str(backend), '--frozen', '--no-dev', '--no-editable', '--python', str(PYTHON_EXECUTABLE)]
    if wheelhouse is not None:
        # Frozen registry URLs cannot be redirected to a directory with sync -f.
        # Install only the locked wheels, then run the same final sync and guard.
        requirements = subprocess.run([uv, 'export', *project, *offline, '--no-emit-project', '--no-header', '--no-annotate'],
                                      env=env, check=True, stdout=subprocess.PIPE).stdout
        subprocess.run([uv, 'venv', *offline, '--no-project', '--python', str(PYTHON_EXECUTABLE), str(venv)],
                       env=env, check=True)
        subprocess.run([uv, 'pip', 'sync', *offline, '--python', python, '--no-index', '--only-binary', ':all:',
                        '--require-hashes', '--find-links', str(wheelhouse), '-'], env=env, check=True, input=requirements)
    subprocess.run([uv, 'sync', *project, *offline, '--no-install-project'], env=env, check=True)
    subprocess.run([python, '-c', PYTHON_ENVIRONMENT_GUARD, str(PYTHON_RUNTIME)], check=True)


# Public immutable sources are read by the unprivileged PHP/Nginx user even
# when the owner launches this installer from a private 0077 maintenance unit.
os.umask(0o022)

parser = argparse.ArgumentParser()
parser.add_argument('--package', type=Path, required=True)
parser.add_argument('--package-sha256', required=True)
parser.add_argument('--php-runtime', type=Path, required=True)
parser.add_argument('--reference-release', type=Path)
parser.add_argument('--wheelhouse', type=Path, help='Local production wheels for a cold or incomplete offline cache')
args = parser.parse_args()
if args.wheelhouse is not None and not args.wheelhouse.is_dir():
    parser.error('--wheelhouse must point to a local directory')
reference = args.reference_release
if reference is not None:
    require(reference.parent == Path('/opt/oms-ir/releases') and re.fullmatch(r'[0-9a-f]{12}-[0-9a-f]{12}', reference.name),
            'Invalid reference release path')
    require(reference.resolve() == reference and not reference.is_symlink() and (reference / '.ready').is_file(),
            'Reference release must be a prepared directory')
    require(Path('/opt/oms-ir/current').resolve() == reference, 'Reference release is no longer current')
linked_bytes = 0
copied_bytes = 0
require(file_sha256(args.package) == args.package_sha256, 'Package SHA-256 mismatch')
with tarfile.open(args.package) as archive:
    entries = archive.getmembers()
    if len({e.name for e in entries}) != len(entries):
        raise ValueError('Duplicate package path')
    for entry in entries:
        path = PurePosixPath(entry.name)
        if not entry.isfile() or path.is_absolute() or '..' in path.parts or entry.size > 64 * 1024 * 1024:
            raise ValueError('No links, special files or unbounded files in a release')
    require(archive.getmember('release.json').size < 1024 * 1024, 'Release metadata exceeds the helper limit')
    manifest = json.load(archive.extractfile('release.json'))
    binding = manifest['files_manifest']
    require(binding['path'] == 'runtime-files.json', 'Unexpected runtime manifest name')
    file_map_bytes = archive.extractfile(binding['path']).read()
    require(len(file_map_bytes) == binding['bytes'] and hashlib.sha256(file_map_bytes).hexdigest() == binding['sha256'],
            'Runtime manifest size or SHA-256 mismatch')
    file_map = json.loads(file_map_bytes)
    require(len(file_map['files']) == binding['count'] and set(file_map['files']) == set(file_map['file_bytes']),
            'Runtime file count or size index mismatch')
    require(manifest['format'] == 3 and manifest['runtime_kind'] == 'native-osu-web-1' and manifest['database_schema_version'] == 3,
            'Unsupported release format, runtime or database schema')
    # Validate the bytes before creating any release/runtime directory. Old
    # application rollback must retain a patched runtime, not reactivate 8.5.11.
    php = inspect_runtime(args.php_runtime, manifest['php_runtime'])
    # Reject an absent, old or misbound interpreter before extracting any
    # runtime/release files. App rollback must retain this shared security floor.
    subprocess.run([str(PYTHON_EXECUTABLE), '-c', PYTHON_RUNTIME_GUARD, str(PYTHON_RUNTIME)], check=True)
    rid = manifest['release_id']
    require(re.fullmatch(r'[0-9a-f]{12}-[0-9a-f]{12}', rid), 'Invalid release identifier')
    for key in ('backend_commit', 'website_commit', 'client_commit'):
        require(re.fullmatch(r'[0-9a-f]{40}', manifest[key]), f'Invalid commit for {key}')
    require(rid == manifest['backend_commit'][:12] + '-' + manifest['website_commit'][:12],
            'Release identifier differs from the pinned commits')
    require({e.name for e in entries} == {'release.json', 'runtime-files.json', *file_map['files']},
            'Package members differ from the runtime manifest')
    for name, checksum in file_map['files'].items():
        allowed = name.startswith(('backend/oms_ir/', 'backend/deploy/', 'backend/scripts/', 'web/app/', 'web/config/', 'web/routes/', 'web/bootstrap/', 'web/resources/views/', 'web/resources/lang/', 'web/resources/oms/', 'web/deploy/', 'web/scripts/', 'web/vendor/', 'web/public/assets/', 'web/public/images/', 'web/ir/adapters/')) or name in {
            'backend/pyproject.toml', 'backend/uv.lock', 'backend/adapters/sdk-manifest.json',
            'web/artisan', 'web/composer.json', 'web/composer.lock', 'web/LICENCE', 'web/THIRD_PARTY_NOTICES.md',
            'web/public/index.php', 'web/public/favicon.ico', 'web/public/site.webmanifest', 'web/public/oms-web-source.tar.gz',
            'web/public/omsir-openlr2.example.json',
        }
        require(allowed and '/.env' not in name and '/node_modules/' not in name and '/.dev-cache/' not in name and not name.startswith('web/bootstrap/cache/'),
                f'Disallowed runtime file: {name}')
        data = archive.extractfile(name).read()
        require(len(data) == file_map['file_bytes'][name] and hashlib.sha256(data).hexdigest() == checksum,
                f'Runtime size or SHA-256 mismatch: {name}')
    versions = json.load(archive.extractfile('web/ir/adapters/versions.json'))
    require(not manifest['adapter_source']['artifacts_rebuilt'], 'Release must use verified adapter binaries')
    source = manifest['adapter_source']
    supplemental = source.get('supplemental', {})
    require(set(supplemental) <= {'beatoraja-089'}, 'Unrecognized additional adapter')
    items = {item['target']: item for item in versions['items']}
    require(len(items) == len(versions['items']) and supplemental.keys() <= items.keys(),
            'Duplicate or missing adapter target')
    for target, item in items.items():
        require(item['backend_commit'] == supplemental.get(target, source['backend_commit']),
                f'Adapter commit mismatch: {target}')
        require(file_map['files']['web/ir/adapters/' + item['file']] == item['sha256'],
                f'Adapter SHA-256 mismatch: {target}')
        if target in supplemental:
            require(re.fullmatch(r'[0-9a-f]{40}', supplemental[target]), f'Invalid supplemental commit: {target}')
            require(item['source'] == 'beatoraja' and item['client_version'] == '0.8.9',
                    'Unexpected supplemental adapter version')
            require(item['file'] == 'omsir-beatoraja-0.8.9-0.1.0.jar', 'Unexpected supplemental adapter filename')
            sdk = json.load(archive.extractfile('backend/adapters/sdk-manifest.json'))
            pinned = next(entry for entry in sdk['java'] if entry['target'] == target)
            require(item['provider'] == pinned['class_name'] and item['sdk_sha256'] == pinned['jar_sha256'],
                    'Supplemental adapter differs from the pinned SDK')
    public = manifest['public_archive']
    projection = Path('/opt/oms-ir/archives') / (public['projection_version'] + '.db')
    require(not projection.is_symlink() and projection.stat().st_size == public['bytes'],
            'Invalid public archive path or size')
    require(file_sha256(projection) == public['sha256'], 'Public archive SHA-256 mismatch')
    runtime = Path('/opt/oms-web/runtime') / ('php85-' + php['sha256'][:12])
    if not runtime.exists():
        runtime.mkdir(parents=True)
        with tarfile.open(args.php_runtime) as php_archive:
            # APK base contains only regular files, directories and symlinks.
            # Absolute OS symlinks belong inside this dedicated chroot. No
            # extraction follows a previously-created symlink.
            members = php_archive.getmembers()
            for entry in members:
                p = PurePosixPath(entry.name)
                require(not p.is_absolute() and '..' not in p.parts and (entry.isfile() or entry.isdir() or entry.issym()),
                        'Invalid entry in the PHP runtime')
                require(not entry.islnk(), 'Hard links are not supported in the PHP runtime')
                if entry.issym():
                    continue
                target = runtime / entry.name
                require(not any(parent.is_symlink() for parent in target.parents if parent != runtime.parent),
                        'PHP extraction path goes through a symlink')
            for entry in members:
                if entry.isdir():
                    (runtime / entry.name).mkdir(parents=True, exist_ok=True)
                elif entry.isfile():
                    target = runtime / entry.name
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(php_archive.extractfile(entry).read())
                    target.chmod(entry.mode & 0o755)
            for entry in members:
                if entry.issym():
                    target = runtime / entry.name
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.symlink_to(entry.linkname)
        (runtime / '.package-sha256').write_text(php['sha256'] + '\n')
    else:
        require((runtime / '.package-sha256').read_text().strip() == php['sha256'], 'Installed PHP package SHA-256 mismatch')
    destination = Path('/opt/oms-ir/releases') / rid
    destination.mkdir()
    for entry in entries:
        target = destination / entry.name
        # Reading a changed member twice can rewind the entire gzip stream.
        payload = archive.extractfile(entry).read()
        target.parent.mkdir(parents=True, exist_ok=True)
        source = reference / entry.name if reference is not None else None
        # Immutable files with verified identical bytes may share disk blocks.
        # Changed files are always new inodes; never write through a hard link.
        if (source is not None and source.is_file() and not source.is_symlink()
                and source.stat().st_mode & 0o777 == 0o644
                and source.stat().st_dev == target.parent.stat().st_dev
                and file_sha256(source) == hashlib.sha256(payload).hexdigest()):
            os.link(source, target)
            linked_bytes += entry.size
        else:
            target.write_bytes(payload)
            target.chmod(0o644)
            copied_bytes += entry.size
        del payload
    (destination / 'archive.db').symlink_to(projection)
    for path in ('bootstrap/cache', 'storage/framework/views', 'storage/framework/cache', 'storage/logs'):
        (destination / 'web' / path).mkdir(parents=True, exist_ok=True)
install_python(destination / 'backend', args.wheelhouse)
(destination / '.ready').touch()
print(json.dumps({'release': str(destination), 'runtime': str(runtime), 'linked_immutable_bytes': linked_bytes, 'copied_changed_bytes': copied_bytes, 'production_activated': False}))
