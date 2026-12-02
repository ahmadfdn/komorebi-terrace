# komorebi-terrace

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ahmadfdn/komorebi-terrace/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ahmadfdn/komorebi-terrace/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**KOMOREBI TERRACE** is an original, 100% static & offline hand-inked *Ghibli × Storybook* desktop browser gardening game built for `best-gardening-game-20261201-2200`. Tend 12 raised cedar beds along a sunlit riverside koi canal and wooden glasshouse, pour shimmering water from your gleaming **copper watering can**, cultivate 6 original heirloom crops (*Sun-Turnip*, *Ruby Berry*, *Moon-Lotus*, *Amber Pumpkin*, *Star-Lavender*, *Jade Melon*) across 4 illustrated growth stages, harness golden honeybee `×2` pollination synergies, trade at the seasonal Seed & Harvest Market, and celebrate Day 14 twilight festivals across four seasons.

## Highlights
- **Hand-Inked Botanical Living World (`game/src/renderer.js`, `game/src/vfxParticles.js`)**: Multi-tiered sakura/maple trees casting dappled *komorebi* sunbeams, curved turquoise koi canal with mossy stone bridge, glowing timber-and-glass conservatory, dark wet vs dry cracked soil, drifting petals, fluttering butterflies, and festival fireflies.
- **Complete Four-Season Gardening Loop (`game/src/gardenWorld.js`, `game/src/cropCatalog.js`, `game/src/wateringSystem.js`, `game/src/pollinatorAI.js`)**: 6 original crops × 4 distinct growth stages, active copper watering can pour & moisture saturation (`+25% GROWTH`), autonomous honeybee pollination synergy (`×2`), and 14-day seasonal weather schedules.
- **Crisp Peripheral HUD, Synced Market & Season Chronicle (`game/src/gardenHud.js`, `game/src/inventoryMarket.js`, `game/src/seasonCalendar.js`)**: Always-on 14-day Season Calendar widget, unified Seed & Harvest Inventory dock, right-docked translucent Market drawer, and Season Chronicle card with harvest sparkline (`D1 → D14`) & Botanical Ribbons.
- **Procedural Web Audio SFX (`game/src/audioSynth.js`)**: Offline synthesized water-pour shower, soil pat, pentatonic harvest chimes, coin trades, and day-transition wind chimes with zero external network requests.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080 in Chrome (WASD/Arrows move, Click water/plant/harvest, 1-8 tools & seeds, M Market, C Calendar, N Next Day)

# Build deterministic dossier output (Node 22)
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=h4pe603x&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
