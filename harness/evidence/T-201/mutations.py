# T-201: breaks one rule at a time, runs the new cases, puts the file back. python harness/evidence/T-201/mutations.py
import subprocess
M, S = 'src/tower/movement.js', 'src/scenes/TowerScene.js'
CASES = [
    ('jump buffer 5', M, 'JUMP_BUFFER_TICKS = 6', 'JUMP_BUFFER_TICKS = 5'),
    ('jump buffer 7', M, 'JUMP_BUFFER_TICKS = 6', 'JUMP_BUFFER_TICKS = 7'),
    ('shoot buffer 5', M, 'SHOOT_BUFFER_TICKS = 6', 'SHOOT_BUFFER_TICKS = 5'),
    ('shoot buffer 7', M, 'SHOOT_BUFFER_TICKS = 6', 'SHOOT_BUFFER_TICKS = 7'),
    ('buffered jump one tick late', M, 'jumped = f.coyote < 0;', 'jumped = false;'),
    ('a used shot press stays', M, 'buffer.ticks = shoots ? 0 :', 'buffer.ticks = shoots ? buffer.ticks - 1 :'),
    ('latch never cleared by the tick', S, 'latch.jump = latch.shoot = false;\n  ', '\n  '),
    ('no latch from the pointer', S, 'this.touch[role] = this.latch[role] = true', 'this.touch[role] = true'),
    ('no latch from the keys', S, 'if (KEY_PRESS[event.code]) this.latch', 'if (false) this.latch'),
    ('no clear on a phase change', S, 'this.phase = phase;\n    this.clearPresses();', 'this.phase = phase;'),
    ('no clear in resetInput', S, 'shoot: false });\n    this.clearPresses();', 'shoot: false });'),
]
for name, path, a, b in CASES:
    raw = open(path, 'rb').read()
    text = raw.decode().replace('\r\n', '\n')
    if name.startswith('latch never'):
        a, b = '    };\n    latch.jump = latch.shoot = false;', '    };'
    assert text.count(a) == 1, name
    try:
        open(path, 'wb').write(text.replace(a, b).encode())
        out = subprocess.run('npx vitest run tests/towerMaps.test.js -t "stepMove|press latch"', shell=True, capture_output=True, text=True, encoding='utf8').stdout
    finally:
        open(path, 'wb').write(raw)
    failed = [l.strip().split(' > ', 1)[1] for l in out.splitlines() if l.strip().startswith('\u00d7')]
    print(f"{'CAUGHT' if failed else 'MISSED'}  {name}: {len(failed)} case(s) fail", *[f'    {f}' for f in failed], sep='\n', flush=True)
