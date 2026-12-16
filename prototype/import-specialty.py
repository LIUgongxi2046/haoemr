import csv
import hashlib
import io
import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile

import pyreadstat


source = Path(sys.argv[1])
for file, digest in {
    'BMX_J.xpt': '8d675e42d8826ac98714b2c3dd4c5138a5e353fb4424f7eff5e6db4a01ce838a',
    'DEMO_J.xpt': 'c0b46e0345ea19404928656277c8b0d10b0cca348a9b2fe4fc3c67e8b7ee73ec',
    'births14.csv': '1e853b07a2a105a6c9f4d286e3836008dd11a901ef6d647b86c33aa0f13454c0',
    'fertility.zip': '9b346e4908040f17c8980b04f13749d215af9c8b268ec0f64cffab6e94b188e0',
}.items():
    if hashlib.sha256((source / file).read_bytes()).hexdigest() != digest:
        raise ValueError(file)


def survey(name, fields):
    data, _ = pyreadstat.read_xport(source / name, usecols=['SEQN', *fields], output_format='dict')
    records = {}
    for index, number in enumerate(data['SEQN']):
        if number in records:
            raise ValueError(name)
        records[number] = [data[field][index] for field in fields]
    return records


ages = survey('DEMO_J.xpt', ['RIDAGEYR'])
measures = survey('BMX_J.xpt', ['BMXHT', 'BMXWT', 'BMXBMI'])
children = [[int(key), int(ages[key][0]), *values] for key, values in measures.items()
            if 2 <= ages[key][0] < 18 and all(x is not None and math.isfinite(x) for x in values)]
with (source / 'births14.csv').open(newline='', encoding='utf8') as file:
    births = [[index, *[row[k] for k in ('mage', 'weeks', 'visits', 'gained', 'weight', 'premie', 'lowbirthweight')]]
              for index, row in enumerate(csv.DictReader(file), 1)]
with ZipFile(source / 'fertility.zip') as archive:
    records = csv.reader(io.StringIO(archive.read('fertility_Diagnosis.txt').decode()))
    fertility = [[index, row[0], row[1], row[8], row[9]] for index, row in enumerate(records, 1)]
trials = []
for study in json.loads((source / 'acupuncture.json').read_text())['studies']:
    protocol = study['protocolSection']
    info = protocol['identificationModule']
    state = protocol['statusModule']
    if state['overallStatus'] != 'COMPLETED':
        raise ValueError(info['nctId'])
    trials.append([info['nctId'], info['briefTitle'], protocol['designModule']['studyType'],
                   state['completionDateStruct']['date'], state['overallStatus']])
if len(births) != 1000 or len(fertility) != 100 or len(children) < 1 or len(trials) != 25:
    raise ValueError('专科来源数量')
result = dict(births=births, children=children, fertility=fertility, trials=trials)
print({k: len(v) for k, v in result.items()})
target = Path(__file__).parent / 'data' / 'specialty.json'
target.write_text(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n', encoding='utf8')
