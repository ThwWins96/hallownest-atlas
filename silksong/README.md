# Silksong · Pharloom Atlas

A standalone Russian and English companion. Open `index.html` or serve this directory as static files. No build, database or sign-in is required. Progress uses the browser key `pharloom.atlas.v1`. Import merges marks without clearing them.

## Scope and verification

Checked on 2026-12-23 against [Areas](https://hollowknight.wiki/w/Areas_(Silksong)), [Wishes](https://hollowknight.wiki/w/Wishes), [Acts](https://hollowknight.wiki/w/Acts), [Bellshrines](https://hollowknight.wiki/w/Bellshrine) and the individual pages in `world.js`. The journal includes 63 wishes and 22 objectives, including Sea of Sorrow. Some are missable, mutually exclusive or mode-specific. Lists are cumulative by first act, not a live model of save flags. Russian story labels and route explanations are editorial.

Regions are overview anchors. Quest pins indicate an approximate target, board or NPC based on the linked map shots. For quests with no confirmed fixed pin the detail view centres on a region. Nearby or overlapping points can be separated by zooming, using grouped pins or opening the list. Act I uses a custom visibility mask over the Act II map, not a separate game asset or a guarantee against spoilers.

## Credits

Unofficial fan project. Hollow Knight: Silksong, the game maps and game art belong to Team Cherry. Maps from [Silksong Small Map Clean](https://hollowknight.wiki/w/File:Silksong_Small_Map_Clean.png) and [Silksong Small Map Ruin Clean](https://hollowknight.wiki/w/File:Silksong_Small_Map_Ruin_Clean.png) were converted to WebP. The interface changes brightness and crops the first map for Act I. Sources and room maps credited to Hollow Knight Wiki contributors on each card. Text and data adapted from the wiki are shared under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), excluding third-party artwork.

## Finds

The **Finds / Находки** tab adds 2,355 independently tracked entries across 43 categories. Open a category to fit its results on the map. Search understands both English and Russian names, categories and regions. Nearby entries share a button. Small symbols have larger touch targets. From the other tabs the finds layer appears at close zoom, or can be enabled manually. Old exports remain valid.

The catalog includes pickups, purchases, rewards, travel stations, obstacles, interactions and encounters. A journal entry is tracked separately from defeating a boss or looting a room. The total includes alternate upgrades, difficulty-specific content, multiple appearances and possible fishing spots. It is not an in-game completion percentage. Search results include earlier acts. Unless an explicit gate is known, the act is the map layer associated with the region. Routes for the 20 mask shards and 18 spool fragments have individual steps. Other cards combine region access, a nearby landmark, and available hints. Directions describe the map and do not imply an unobstructed path.

### Data sources and checks

- [ScriptersWar interactive map](https://scripterswar.com/silksong/map) by RainingChain, IdoManti and contributors. Item identities, conditions and sketch positions. Existing wish entries keep their own progress.
- [Pharloom Calculator](https://pharloomcalculator.com/) for room geometry, interactive objects, transport, and Hunter’s Journal counts and encounter locations. An encounter pin indicates a representative room or entrance. It does not track live spawns.
- Hollow Knight Wiki pages on [Mask Shards](https://hollowknight.wiki/w/Mask_Shard_(Silksong)), [Spool Fragments](https://hollowknight.wiki/w/Spool_Fragment), [Reelbugs](https://hollowknight.wiki/w/Reelbugs), [Hunter's Journal](https://hollowknight.wiki/w/Hunter%27s_Journal_(Silksong)) and links on area and quest cards. Russian translations include editorial names. Item numbers are local to this atlas.

Positions are expressed in SVG units on a 1280 × 725.3125 canvas. Shared room landmarks were used to register the two sketches, with separate transforms for the islands. Extra objects were compared by game flags and proximity. Map coordinates are approximate, particularly for interiors, entrances and moving NPCs. A schematic position or region guide cannot guarantee the exact place or availability in any given save. Run `node tests/catalog.cjs` to validate data integrity.
