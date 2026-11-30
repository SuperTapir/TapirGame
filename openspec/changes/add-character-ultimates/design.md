## Context

Run owns simulation and seeded routes; World reflects object identity, and HUD and sound observe run state. Six selectable characters currently share simulation. Space is also an upward movement alias.

## Goals / Non-Goals

Goals: implement six ultimates, MP, a separately observable regeneration status and readable effects. Preserve pause/restart, route choice semantics and reward accounting.
Non-goals: new economy, skill upgrades, multiplayer or deployment.

## Decisions

- Snapshot character ID in Run; keep skill definitions and tuning in one small data module. Use Run.time for all durations, so pause cannot consume effects.
- 100 MP, +1 per fish (100 fish per cast), eel upgrades each fish to 1.5 MP (67 fish) and replaces its old timed discharge, one stored cast, no damage penalty or cooldown. No charging while a sustained ultimate is active. Cat's instantaneous clear has a brief presentation window but no sustained buff.
- Cat clears the current lane for 1 second of road. Dog heals 30 HP and regenerates 5 HP/s for 5 seconds. Fox converts ahead for 4 seconds. Bunny attracts fish for 6 seconds. Panda blocks all damage for 5 seconds. Pig clears ahead continuously for 5 seconds. Active spatial range is speed-relative, bounded by visible road.
- Conversion replaces food objects, removes their reward metadata, marks obstacles converted without a hit explosion, and leaves newly created fish on the route. Attraction moves fish through the existing pickup path rather than minting rewards. Choice rows retain their single-collection rule.
- Reuse local Kenney particle textures, existing hit/pickup visuals and GUI components. Skill icons use user-requested PNGs from the Naruto Mobile official ninja database; exact mappings and rights provenance are recorded in public/assets/ultimates/SOURCES.md. No new runtime dependency.
- Reuse Run's single simulation loop; regeneration is a distinct timed state with visible countdown. It heals living players only and cannot revive a dead run.

## Risks / Trade-offs

- Strong sustained skills can dominate → no self recharge and bounded duration/range; tune with playthroughs.
- Converted chests lose rewards → say so explicitly in skill details, and test no chest ledger/settlement reward is produced.
- Space remapping → update visible and accessible instructions, suppress key repeats and cinematic carry-over.
- Invulnerability covers starvation and burn but does not remove those conditions → no stored damage; normal drain resumes after expiry.

## Presentation refinement

- MP reuses the HP frame SVG and shared slanted MeterBand with quarter marks; HP appearance and behavior stay intact. MP is cyan, with the skill icon/name and matching numeric alignment.
- Full MP uses a translucent blue-white body overlay, narrow contour and restrained Kenney wisps. A short ready cue/banner and persistent Space prompt communicate availability. No tall gold flames.
- Six skills use distinct bounded Kenney sprite/geometry effects. Ready/release/guard audio is sourced with attribution; all effect animation uses simulation time and supports reduced motion.
- Opening instructions, persistent keyboard hints and the controls guide explicitly explain fish charging and Space casting.
