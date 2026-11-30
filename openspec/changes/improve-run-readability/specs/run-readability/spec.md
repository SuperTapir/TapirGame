## ADDED Requirements

### Requirement: Nonblocking introduction
The game SHALL start without a mandatory tutorial and SHALL display brief sequential movement, starvation and recovery text during the first 10 seconds of each run. A two-page controls guide SHALL remain available from the menu.

#### Scenario: Start playing
- **WHEN** a player starts a run
- **THEN** the player can immediately control the character, one text segment appears at a time, and the introduction disappears after 10 seconds

#### Scenario: Pause or restart
- **WHEN** the player pauses or restarts
- **THEN** introduction timing freezes during pause and resets for the new run

### Requirement: Hunger expression
The game SHALL briefly show a hunger expression when entering starvation, using the existing character emote position and prioritizing direct damage feedback.

#### Scenario: Hunger episode
- **WHEN** the run changes from fed to starving without simultaneous direct damage
- **THEN** the hunger emote appears for 1.5 seconds without repeating during continuous starvation, and eating fish clears it immediately

#### Scenario: Emote lifecycle
- **WHEN** the game pauses, restarts or uses reduced motion
- **THEN** emote timing freezes during pause, state resets on restart, and reduced motion disables emote rise and scale effects

### Requirement: Accurate survival teaching
The survival page SHALL explain that after 3 seconds without fish HP drains, zero HP causes death, and fish replenishes HP and charges MP with accurate exceptions.

#### Scenario: Read survival page
- **WHEN** page two is displayed
- **THEN** it distinguishes starvation onset from death and states normal 8 HP/1 MP rewards, reduced burn healing and ultimate charging limits

### Requirement: Continuous readable routes
Routes SHALL retain continuous height and body pickup, using stable and gradual height segments and sequential introduction of height and lane changes.

#### Scenario: Opening sequence
- **WHEN** a fresh run is generated
- **THEN** the opening fish segments first stay in the current lane, rise, repeat, then change lane at the same height before combination challenges

#### Scenario: Later sequence
- **WHEN** normal segments are generated
- **THEN** stable and gradual segments occur at continuous heights, retain seeded determinism, and permit active survival

### Requirement: Low noise spatial and hazard cues
The game SHALL distinguish hot food through its own silhouette and maintain an adequate speed-adjusted pickup viewing window without height arrows, checkmarks or a new hunger meter.

#### Scenario: Fast run
- **WHEN** the run reaches maximum speed
- **THEN** pickup visibility, projection and camera clipping support the same designed preview time rather than a fixed 100-unit limit

#### Scenario: Hazard recognition
- **WHEN** hot food approaches
- **THEN** it has a distinct hot pan/fire silhouette and its first encounter is separate from a fish trail
