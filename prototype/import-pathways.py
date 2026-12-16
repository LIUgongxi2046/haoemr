import json
from pathlib import Path

from pglast import parse_sql


root = Path(__file__).parent
source = root.parent / 'src/main/resources/db/migration/V355__seed_pathway_knowledge.sql'
statement, = parse_sql(source.read_text(encoding='utf8'))
values = statement.stmt.selectStmt.fromClause[0].larg.subquery.valuesLists
paths = [[code.val.sval, name.val.sval, identifier.val.sval] for identifier, code, name, _, _ in values]
if len(paths) != 59 or len({row[0] for row in paths}) != len(paths):
    raise ValueError(source)
(root / 'data').mkdir(exist_ok=True)
(root / 'data/pathways.json').write_text(json.dumps(paths, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
