# Все проверки проекта сразу: python3 tests/run.py
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS = {name: ['node', '--test', '--test-reporter=spec', *sorted(str(f) for f in (ROOT / 'tests' / folder).glob('*.test.js'))] for name, folder in {'расчёты': 'logic', 'сервер': 'server'}.items()}
JOBS = {**JS, **{f.stem: [sys.executable, str(f)] for f in sorted((ROOT / 'tests').glob('test_*.py'))}}


def check(name):
    start = time.time()
    job = subprocess.run(JOBS[name], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env={**os.environ, 'FORMA_BUILT': '1'})
    return name, job.returncode, job.stdout, time.time() - start


subprocess.run(['node', 'scripts/build.mjs'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
with ThreadPoolExecutor(len(JOBS)) as pool:
    results = list(pool.map(check, JOBS))
for name, code, out, took in results:
    print(f'{"НЕ ПРОШЛО" if code else "ок "} {name}, {took:.0f} с')
    if code:
        print(out[-6000:])
failed = sum(bool(code) for _, code, *_ in results)
print(f'{len(JOBS) - failed} из {len(JOBS)}')
sys.exit(bool(failed))
