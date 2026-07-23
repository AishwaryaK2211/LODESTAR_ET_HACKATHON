import json
import sys
sys.stdout.reconfigure(encoding='utf-8')

with open('../notebooks/LodeStar_Backend_Intelligence_Demo.ipynb', 'r', encoding='utf-8') as f:
    nb = json.load(f)

cells = [c for c in nb['cells'] if c['cell_type'] == 'code']
print(f'Total code cells: {len(cells)}')
print()

errors_found = []
for i, c in enumerate(cells):
    outputs = c.get('outputs', [])
    has_error = any(o.get('output_type') == 'error' for o in outputs)
    exec_count = c.get('execution_count')
    
    # Get first output text if available
    first_out = ''
    for o in outputs[:1]:
        if o.get('output_type') in ('stream', 'execute_result', 'display_data'):
            text = o.get('text', o.get('data', {}).get('text/plain', ''))
            if isinstance(text, list):
                text = ''.join(text)
            first_out = text[:80].replace('\n', ' ')
    
    status = '❌ ERROR' if has_error else '✅ OK'
    print(f'Cell {i+1} [{exec_count}]: {status} | outputs={len(outputs)} | preview: {first_out[:60]}')
    
    if has_error:
        for o in outputs:
            if o.get('output_type') == 'error':
                errors_found.append({
                    'cell': i+1,
                    'ename': o.get('ename'),
                    'evalue': o.get('evalue'),
                    'traceback': o.get('traceback', [])[-3:]
                })

print()
if errors_found:
    print(f'=== {len(errors_found)} ERRORS FOUND ===')
    for e in errors_found:
        print(f"Cell {e['cell']}: {e['ename']}: {e['evalue']}")
        for line in e['traceback']:
            # Strip ANSI
            import re
            clean = re.sub(r'\x1b\[[0-9;]*m', '', line)
            print(f"  {clean}")
else:
    print('✅ ALL CELLS EXECUTED SUCCESSFULLY - NO ERRORS!')
