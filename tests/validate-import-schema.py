"""Independent Draft 2020-12 validation of examples and representative rejections."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / 'toolchain' / 'import-validation'))
from jsonschema import Draft202012Validator, FormatChecker
root = pathlib.Path(__file__).resolve().parents[1] / 'dist'
schema = json.loads((root / 'sakura-plans.schema.json').read_text(encoding='utf-8'))
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema, format_checker=FormatChecker())
examples = list((root / 'import-examples').glob('*.json'))
for path in examples:
    validator.validate(json.loads(path.read_text(encoding='utf-8')))
base = json.loads((root / 'import-examples/minimal-date-time.sakura.json').read_text())
for key, value in [('permissions', {}), ('id', 'internal'), ('clockBoot', 1), ('type', 'timer'), ('sound', 'https://example.com/a'), ('time', '24:00'), ('date', '2026-02-30')]:
    candidate = json.loads(json.dumps(base))
    candidate['plans'][0][key] = value
    assert not validator.is_valid(candidate), (key, value)
for key, value in [('version', 3), ('format', 'sakura-backup'), ('settings', {})]:
    candidate = json.loads(json.dumps(base))
    candidate[key] = value
    assert not validator.is_valid(candidate), (key, value)
print(f'Draft 2020-12 schema valid; all {len(examples)} examples and 10 rejection checks passed.')
