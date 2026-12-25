# T-391 Champion mockups — report

## Try 1 (2026-12-25)
Owner, 2026-12-25: "adversari should always be something that look stronger. Look badass. At least lvl10 ones. Once u
beat that u can unlock it. And use it next but ofc also upgrade it."

Eight champions, made the same way as the Dot family (shapes in `src/hero/dots/champions/`, baked meshes, the game's own
shader and springs), so what the owner picks is what the game draws. Each is about 1.4 times a hero's size, has angry
glowing eyes, heavy brows or a helmet, sharp parts (horns, spikes, crowns), and no blood or gore.

| # | Name | Is | Known by |
|---|---|---|---|
| 1 | Krag | lava meteor | rock horns, lava cracks, shoulder spikes |
| 2 | Bolt | storm cloud | crown of three lightning bolts |
| 3 | Eclipse | dark sun | black face in a turning ring of fire |
| 4 | Sir Crater | iron moon knight | helmet with a visor slit, red plume |
| 5 | Frostbite | ice giant | crown of icicles, ice shards |
| 6 | Viper | snake comet | spiked crest, snake tail, fangs |
| 7 | Maw | black hole king | crown of thorns, glowing disk, big grin |
| 8 | Zorg | saucer boss | flying saucer, green dome, antennae |

- Page for the owner: https://claude.ai/artifact/Mocni1L34iUPApiBBFhWwx (Stand, Run, Jump, Shoot, Get hit, Win, Lights low; Dot beside each for size).
- Lab: `npx vite`, open `/harness/evidence/T-391/lab/index.html` (`?cols=2`, `?act=win`, `?dark`).
- Bake: `node harness/evidence/T-391/bake-champions.mjs [id ...] [--big]`. Page build: `npx vite build -c harness/evidence/T-391/vite.lab.config.mjs`.
- Engine change: eyes take `glow` (`src/hero/dots/body.js`), so champion eyes shine in the dark.
- Result: waits for the owner's pick (A-390). Not yet in the match, the hall or the islands (T-392..T-396).
