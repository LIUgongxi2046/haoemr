import csv
import gzip
import hashlib
import io
import json
import sys
from collections import Counter
from pathlib import Path
from zipfile import ZipFile


class Release:
    def __init__(self, path, checksum):
        self.archive = ZipFile(path)
        index, = [p for p in self.archive.namelist() if p.endswith('/SHA256SUMS.txt')]
        self.base = str(Path(index).parent) + '/'
        manifest = self.archive.read(index)
        if hashlib.sha256(manifest).hexdigest() != checksum:
            raise ValueError(index)
        self.hashes = {name: digest for digest, name in csv.reader(
            io.StringIO(manifest.decode()), delimiter=' ', skipinitialspace=True)}

    def verified(self, name):
        data = self.archive.read(self.base + name)
        if hashlib.sha256(data).hexdigest() != self.hashes[name]:
            raise ValueError(name)
        return data

    def rows(self, name):
        raw = self.verified(name + '.csv.gz')
        with gzip.open(io.BytesIO(raw), 'rt', newline='', encoding='utf8') as stream:
            yield from csv.DictReader(stream)


clinical = Release(sys.argv[1], '19dfd55fac45035ba8e9f4c7e59180ee5184e877504f098e517a434d2646366a')
emergency = Release(sys.argv[2], '0622cbe82d3fd9def18d1b910bb1082b92c025bb5c2ec60e1c6042154274cb81')
license_text = clinical.verified('LICENSE.txt')
if emergency.verified('LICENSE.txt') != license_text:
    raise ValueError('LICENSE.txt')
tables = {}


def table(key, source, fields, rows, limit=0):
    columns = fields.split()
    data = []
    counts = Counter()
    for row in rows:
        if 'subject_id' in row:
            subject = row['subject_id']
            if subject not in patients:
                raise ValueError(source)
            if row.get('hadm_id') and admissions[row['hadm_id']]['subject_id'] != subject:
                raise ValueError(source)
            if source.startswith('ed/') and stays[row['stay_id']]['subject_id'] != subject:
                raise ValueError(source)
        if limit:
            if not row['hadm_id']:
                continue
            counts[row['hadm_id']] += 1
            if counts[row['hadm_id']] > limit:
                continue
        data.append([row[c] for c in columns])
    if not data or key in tables:
        raise ValueError(key)
    tables[key] = dict(source=source, columns=columns, rows=data, limit=limit)
    print(key, len(data))


def unique(rows, key):
    result = {}
    for row in rows:
        if row[key] in result:
            raise ValueError(key)
        result[row[key]] = row
    return result


patients = unique(clinical.rows('hosp/patients'), 'subject_id')
admissions = unique(clinical.rows('hosp/admissions'), 'hadm_id')
stays = unique(emergency.rows('ed/edstays'), 'stay_id')
if len(patients) != 100:
    raise ValueError('患者数量')
table('patients', 'hosp/patients', 'subject_id gender anchor_age anchor_year anchor_year_group', patients.values())
table('visits', 'hosp/admissions', 'subject_id hadm_id admittime dischtime admission_type admission_location discharge_location insurance', admissions.values())
table('ed', 'ed/edstays', 'subject_id stay_id intime outtime arrival_transport disposition hadm_id', stays.values())
for name, fields in {
    'triage': 'acuity chiefcomplaint heartrate o2sat sbp dbp temperature resprate pain',
    'vitalsign': 'charttime heartrate o2sat sbp dbp temperature resprate pain rhythm',
    'diagnosis': 'seq_num icd_title icd_code icd_version',
    'medrecon': 'charttime name ndc etcdescription',
    'pyxis': 'charttime name gsn',
}.items():
    table(name, 'ed/' + name, 'subject_id stay_id ' + fields, emergency.rows('ed/' + name))

for name, fields, limit in [
    ('hosp/omr', 'subject_id chartdate result_name result_value seq_num', 0),
    ('hosp/transfers', 'subject_id hadm_id intime careunit eventtype outtime transfer_id', 0),
    ('hosp/services', 'subject_id hadm_id transfertime curr_service prev_service', 0),
    ('hosp/hcpcsevents', 'subject_id hadm_id chartdate hcpcs_cd short_description seq_num', 0),
    ('hosp/prescriptions', 'subject_id hadm_id starttime drug dose_val_rx dose_unit_rx route stoptime poe_id', 12),
    ('hosp/emar', 'subject_id hadm_id charttime medication event_txt emar_id poe_id', 10),
    ('hosp/microbiologyevents', 'subject_id hadm_id chartdate spec_type_desc test_name org_name ab_name interpretation microevent_id', 8),
    ('icu/icustays', 'subject_id hadm_id intime first_careunit last_careunit outtime stay_id', 0),
]:
    table(Path(name).name, name, fields, clinical.rows(name), limit)

orders = list(clinical.rows('hosp/poe'))
for category in ['Radiology', 'Consults', 'Blood Bank', 'IV therapy', 'Medications', 'Lab', 'General Care', 'Respiratory']:
    table(category, 'hosp/poe', 'subject_id hadm_id ordertime order_subtype transaction_type order_status poe_id order_type',
          (r for r in orders if r['order_type'] == category), 5)

labs = unique(clinical.rows('hosp/d_labitems'), 'itemid')
table('labItems', 'hosp/d_labitems', 'itemid label fluid category', labs.values())
table('lab', 'hosp/labevents + d_labitems', 'subject_id hadm_id charttime label value valueuom flag itemid labevent_id specimen_id',
      (dict(r, label=labs[r['itemid']]['label']) for r in clinical.rows('hosp/labevents')
       if r['hadm_id'] and r['value']), 16)

items = unique(clinical.rows('icu/d_items'), 'itemid')
for name, fields, limit in [('procedureevents', 'starttime label statusdescription endtime', 8),
                            ('chartevents', 'charttime label value valueuom', 12)]:
    table(name, 'icu/' + name + ' + d_items', 'subject_id hadm_id ' + fields + ' stay_id itemid',
          (dict(r, label=items[r['itemid']]['label']) for r in clinical.rows('icu/' + name)
           if name != 'chartevents' or (items[r['itemid']]['category'] == 'Routine Vital Signs' and r['value'])), limit)

for name, fields in [('diagnoses', 'seq_num'), ('procedures', 'chartdate seq_num')]:
    codes = {(r['icd_version'], r['icd_code']): r['long_title'] for r in clinical.rows('hosp/d_icd_' + name)}
    table(name, 'hosp/' + name + '_icd + d_icd_' + name,
          'subject_id hadm_id ' + fields + ' long_title icd_code icd_version',
          (dict(r, long_title=codes[r['icd_version'], r['icd_code']]) for r in clinical.rows('hosp/' + name + '_icd')))
    if name == 'diagnoses':
        for key, prefixes in {
            'obgyn': ('O', 'N8'), 'reproductive': ('N97', 'Z31', 'N46'), 'neonatal': ('P0', 'P2'),
            'mental': ('F3', 'F4'), 'ophthalmology': ('H0', 'H2', 'H4'), 'ent': ('H6', 'J3'),
            'dental': ('K0',), 'dermatology': ('L2', 'L4'), 'pediatrics': ('Z00.12', 'Z0012', 'Z002', 'Z003', 'F9'),
        }.items():
            table(key, 'hosp/d_icd_diagnoses', 'icd_code long_title icd_version',
                  (dict(icd_code=code, long_title=title, icd_version=version)
                   for (version, code), title in codes.items() if version == '10' and code.startswith(prefixes)))

output = Path(__file__).parent / 'data'
output.mkdir(exist_ok=True)
(output / 'ODbL.txt').write_bytes(license_text)
(output / 'clinical.json').write_text(json.dumps(tables, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
