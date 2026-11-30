## ADDED Requirements

### Requirement: MP and deliberate casting
The game SHALL start each run at zero MP, grant 1 MP per collected fish (1.5 MP with the eel relic equipped) up to 100, retain MP through damage/misses, and consume 100 MP only on a successful cast. Sustained ultimates SHALL suspend charging. Space SHALL cast only during play and only once per physical press; W/Up SHALL control height.

#### Scenario: Charge and cast
- **WHEN** a player collects 100 fish and presses Space
- **THEN** the selected character's ultimate starts once and MP becomes zero without moving the player upward.

#### Scenario: Invalid input
- **WHEN** Space is held, pressed with insufficient MP, or used in a menu or cinematic
- **THEN** no queued/repeated cast or resource loss occurs.

### Requirement: Six character abilities
The system SHALL bind cat to one-shot current-lane clearing, dog to immediate healing plus regeneration, fox to sustained conversion, bunny to fish-only attraction, panda to all-damage immunity and pig to sustained obstacle clearing.

#### Scenario: Free character effects
- **WHEN** cat or dog casts
- **THEN** cat clears only its forward lane once, while dog heals within max HP and regenerates for 5 seconds without blocking damage or reviving death.

#### Scenario: Conversion and attraction
- **WHEN** fox or bunny casts
- **THEN** fox continuously converts forward obstacles, hot food, shields and chests into persistent collectable fish without granting the original rewards; bunny attracts fish across lanes/heights without attracting hazards, chests or shields.

#### Scenario: Protection and clearing
- **WHEN** panda or pig casts
- **THEN** panda prevents collision, lethal, hunger and burn damage without consuming shields; pig continuously removes forward obstacles including new entrants but does not prevent food or ongoing damage.

### Requirement: Observable and bounded lifecycle
The system SHALL show MP, skill name/icon, ready state, remaining skill and regeneration time, and distinct visual/audio feedback. Pausing SHALL freeze gameplay timers and effects; restart SHALL clear MP and all prior effects. Reduced motion SHALL retain readable feedback.

#### Scenario: Pause and restart
- **WHEN** a player pauses during an ultimate and then restarts
- **THEN** pause consumes no duration and the new run has no residual MP, regeneration or ultimate effects.

### Requirement: Eel chakra generation
The eel relic SHALL replace timed obstacle clearing with 1.5 MP per collected fish. It SHALL obey the shared 100 MP cap and sustained-ultimate charging suspension.

#### Scenario: Eel equipped
- **WHEN** a player equips eel and collects 67 fish outside a sustained ultimate
- **THEN** MP reaches 100, and elapsed time alone never clears obstacles or generates MP.
