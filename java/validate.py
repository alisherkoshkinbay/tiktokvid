"""Check every command and block state in the generated pack against a game version's own data reports.

  python3 java/validate.py [pack.zip] <reports-dir> [...]     each dir holds commands.json and blocks.json from the vanilla data generator
Literals and argument counts follow the real command tree; block names, properties and values are checked exactly.
Version-specific functions (*_a, *_b, *_c) may fail, but at least one of each group must pass.
"""
import json, re, sys, os
import zipfile
PACK = next((a for a in sys.argv[1:] if a.endswith('.zip')), 'output/java/SteveHouse.zip'); Z = zipfile.ZipFile(PACK)
files = {m[2]: Z.read(n).decode().splitlines() for n in Z.namelist() if (m := re.fullmatch(r'data/([a-z_]+)/function/(.*)\.mcfunction', n))}
NS = next(m[1] for n in Z.namelist() if (m := re.fullmatch(r'data/([a-z_]+)/function/.*', n)) and m[1] != 'minecraft')

def split(line):
    out, cur, depth, q = [], '', 0, False
    for ch in line:
        if ch == '"': q = not q
        if not q: depth += (ch in '[{') - (ch in ']}')
        if ch == ' ' and not depth and not q: out.append(cur); cur = ''
        else: cur += ch
    return out + [cur]
WIDTH = {'minecraft:block_pos': 3, 'minecraft:vec3': 3, 'minecraft:column_pos': 2, 'minecraft:vec2': 2, 'minecraft:rotation': 2}
def ok_arg(node, toks, blocks, ver):
    p = node.get('parser'); s = toks[0]
    if p == 'minecraft:block_state':
        m = re.fullmatch(r'(minecraft:[a-z_]+)(?:\[(.*)\])?', s)
        if not m or m[1] not in blocks: return False
        props = blocks[m[1]].get('properties', {})
        return all(k in props and v in props[k] for k, v in (kv.split('=') for kv in (m[2] or '').split(',') if kv))
    if p in ('minecraft:block_pos', 'minecraft:vec3', 'minecraft:rotation', 'minecraft:column_pos', 'minecraft:vec2'): return all(re.fullmatch(r'~?-?\d*\.?\d*', t) and t for t in toks)
    if p in ('brigadier:integer', 'minecraft:time'): return re.fullmatch(r'-?\d+', s) is not None
    if p in ('brigadier:float', 'brigadier:double'): return re.fullmatch(r'-?\d*\.?\d+', s) is not None
    if p == 'brigadier:bool': return s in ('true', 'false')
    if p == 'minecraft:entity': return s[0] == '@'
    if p == 'minecraft:item_stack': return not ('{' in s and ver >= (1, 20, 5)) and not ('[' in s and ver < (1, 20, 5))
    if p == 'minecraft:swizzle': return re.fullmatch('[xyz]+', s) is not None
    return True
def parse(root, node, toks, blocks, ver):
    if not toks: return node.get('executable', False)
    kids = node.get('children', {})
    if not kids and node.get('redirect'):
        n = root
        for r in node['redirect']: n = n['children'][r]
        kids = n['children']
    if not kids and not node.get('executable') and node.get('type') == 'literal': kids = root['children'] # `execute ... run`
    for name, k in kids.items():
        if k['type'] == 'literal':
            if toks[0] == name and parse(root, k, toks[1:], blocks, ver): return True
        else:
            w = WIDTH.get(k['parser'], 1)
            if k['parser'] == 'minecraft:message' or k.get('properties', {}).get('type') == 'greedy' or k['parser'] == 'brigadier:greedy_string': return True
            if len(toks) >= w and ok_arg(k, toks[:w], blocks, ver) and parse(root, k, toks[w:], blocks, ver): return True
    return False
def normalize(n): # 26.x reports nest the parser: {"argument": {"type": ...}}
    if 'argument' in n and 'parser' not in n: n['parser'] = re.sub('^minecraft:(?=(integer|float|double|bool|long|string|greedy_string)$)', 'brigadier:', n['argument']['type'])
    for k in n.get('children', {}).values(): normalize(k)
    return n
bad = 0
for d in (a for a in sys.argv[1:] if not a.endswith('.zip')):
    ver = tuple(int(x) for x in re.search(r'(\d+\.\d+(?:\.\d+)?)', d)[1].split('.')); tree = normalize(json.load(open(d + '/commands.json'))); blocks = json.load(open(d + '/blocks.json'))
    fails = {n: [l for l in ls if not parse(tree, tree, split(l), blocks, ver)] for n, ls in files.items()}
    groups = {}
    for n in files:
        m = re.fullmatch(r'(.*)_([abc])', n)
        if m: groups.setdefault(m[1], []).append(not fails[n])
    hard = {n: v for n, v in fails.items() if v and not re.search(r'_[abc]$', n)}; dead = [g for g, v in groups.items() if not any(v)]
    refs = {r for ls in files.values() for l in ls for r in re.findall(rf'function {NS}:(\S+)', l)} - set(files)
    print(ver, 'commands', sum(map(len, files.values())), 'bad functions', len(hard), 'groups with no working variant', dead, 'missing refs', refs, 'working variants', {g: ''.join('abc'[i] for i, x in enumerate(v) if x) for g, v in groups.items() if '/' not in g})
    for l in sorted({re.sub(r'^\S+ (~\S* ){3}', '', v) for vs in hard.values() for v in vs})[:12]: print('   ', l)
    bad += len(hard) + len(dead) + len(refs)
sys.exit(bool(bad))
