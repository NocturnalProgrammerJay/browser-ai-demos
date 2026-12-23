# Records the original CPU scheduler for the race page: which program was doing what, every millisecond, under each rule.
# Run: python3 -I build-races.py <cpu-scheduler.py>   (the original file, unchanged)
import json, pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
SOURCE = str(pathlib.Path(sys.argv[1]).resolve())
def run(t): return subprocess.run([sys.executable, '-I', SOURCE], input=f'{t}\n' * 3, capture_output=True, text=True, check=True).stdout
def cut(text): return re.split(r'-+> (?:FCFS|SJF|MLFQ|Results Comparison) <-+', text)[1:4]
first = cut(run(1)); rules = {}
for key, part in zip(('FCFS', 'SJF', 'MLFQ'), first):
    rows = {int(a): [int(x) for x in b] for a, *b in re.findall(r'^Process (\d) +\| +(\d+) +\| +(\d+) +\| +(\d+)', part, re.M)}
    avg = [float(x) for x in re.search(r'Average +\| +([\d.]+) +\| +([\d.]+) +\| +([\d.]+)', part).groups()]
    rules[key] = {'end': int(re.search(r'Total time: (\d+)', part)[1]), 'busy': float(re.search(r'Utilization: +([\d.]+)', part)[1]), 'wait': avg[0], 'finish': avg[1], 'first': avg[2],
                  'cars': [{'wait': rows[i][0], 'finish': rows[i][1], 'first': rows[i][2], 'states': ''} for i in range(1, 9)]}
with ThreadPoolExecutor(6) as pool: shots = [cut(x) for x in pool.map(run, range(1, max(r['end'] for r in rules.values()) + 1))]
missing = 0
for n, r in enumerate(rules.values()):
    for t in range(1, r['end'] + 1):
        part = shots[t - 1][n]
        for i, car in enumerate(r['cars'], 1):
            m = re.search(rf'^Process {i} (in [^\n]+|terminated)', part.split('FINAL RESULTS')[0], re.M)
            s = 'f' if t >= car['finish'] else None if not m else 'r' if 'execution' in m[1] else 'd' if 'Waiting' in m[1] else '3' if 'FCFS' in m[1] else '2' if 'Robin2' in m[1] or 'roundRobin2' in m[1] else '1'
            if s is None: missing += 1; s = car['states'][-1:] or '1'
            car['states'] += s
# How long each program's own work takes: every processor and disk time in its list, read 1 ms in (Program 1 has already used 1 ms)
jobs = [sum(int(x) for x in re.findall(r'\d+', ' '.join(re.search(rf'^Process {i} in .*?Cpu burst list remaining \[(.*?)\]\s*I/O burst list remaining \[(.*?)\]', first[0], re.M | re.S).groups()))) + (i == 1) for i in range(1, 9)]
for r in rules.values():
    # The original undercounts waiting under feedback queues, so waiting is the finish time minus the program's own work
    for car, job in zip(r['cars'], jobs): car['printed'] = car.pop('wait'); car['wait'] = car['finish'] - job
    r['printed'] = r.pop('wait'); r['wait'] = round(sum(c['wait'] for c in r['cars']) / 8, 2)
for r in rules.values():
    for car in r['cars']: car['states'] = ''.join(f'{len(m[0])}{m[1]}|' for m in re.finditer(r'(.)\1*', car['states'])).rstrip('|')
out = pathlib.Path(__file__).parent / 'site/js/races.js'
out.write_text("// Made by build-races.py from the original program's own output. Don't edit.\n// Each run is \"how many ms\" + what was happening: r on the processor, 1 2 3 in line, d disk or network, f finished\nexport const RACES = " + json.dumps(rules, separators=(',', ':')) + ';\n')
print('gaps filled:', missing, '| bytes', out.stat().st_size)
for k, r in rules.items(): print(k, r['end'], r['printed'], r['wait'], [(c['printed'], c['wait'], sum(int(p[:-1]) for p in c['states'].split('|') if p[-1] in '123')) for c in r['cars']], 'busy', round(100*sum(sum(int(p[:-1]) for p in c['states'].split('|') if p[-1]=='r') for c in r['cars'])/r['end'],1))
