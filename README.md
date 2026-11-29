# PHANTOM INITIATIVE
### Official Development Log

*Take control of the battlefield.*

Phantom Initiative is a D&D 5e combat tracker extension for Owlbear Rodeo, designed to streamline combat management through an intuitive, compact interface inspired by Persona 5.

**Current Version:** 0.4.1  
**Development Status:** Active Development  
**Initial Release:** November 27, 2026  
**Latest Update:** November 29, 2026

---

## Version 0.1.0 — The Foundation
*November 27, 2026*

The initial release of Phantom Initiative, establishing the foundation for combat management and Owlbear Rodeo integration.

### Added
- Basic initiative tracker.
- Manual combatant creation and removal.
- Automatic initiative sorting.
- Editable initiative values.
- Current and maximum HP tracking.
- Armor Class (AC) tracking.
- Automatic health indicators:
  - Healthy — Green
  - Bloodied — Yellow
  - Dead — Red
- Quick HP adjustments using positive and negative values.
- Start combat, previous turn, next turn, and reset controls.
- Automatic round counter.
- Dice roller supporting D4, D6, D8, D10, D12, D20, and D100.
- Support for multiple dice and dice modifiers.
- Room-wide dice roll feed.
- Manual player assignment.
- Individual player permissions.
- Initiative and health visibility settings.
- Importing selected character tokens from the map.
- Duplicate token prevention.
- Initial Owlbear Rodeo SDK integration.
- Standalone development mode.
- Persona 5-inspired black, red, and white interface.

### Known Issues
- Multiplayer synchronization was unreliable.
- Players could not properly receive initiative information.
- Player assignment was not functioning correctly.
- Combatant panels occupied excessive vertical space.
- Unsupported SDK function interrupted initialization.

---

## Version 0.2.0 — The Connection Update
*November 27, 2026*

A major multiplayer and interface improvement focused on making Phantom Initiative more practical during larger combat encounters.

### Added
- Token portraits imported directly from Owlbear Rodeo.
- Placeholder initials for manually created combatants.
- Expandable and collapsible combatant panels.
- Improved connected player detection.
- Updated player initiative request handling.

### Changed
- Reduced combatant name font size from 17px to 13px.
- Reduced general interface font size from 14px to 12px.
- Reduced panel padding and button sizes.
- Redesigned combatants into compact rows.
- Condensed the extension header.
- Moved detailed combat statistics into expandable panels.
- Improved room metadata synchronization.
- Updated player identification and assignment handling.

### Fixed
- Addressed the `OBR.room.getId is not a function` initialization error.
- Addressed initiative values not appearing for players.
- Corrected player assignment initialization.
- Improved handling of player initiative editing.
- Reduced excessive scrolling during combat.

### Removed
- Unsupported room ID function.
- Permanently expanded combatant details.
- Oversized combatant panels.

---

## Version 0.2.1 — Quick Token Import
*November 27, 2026*

A quality-of-life update introducing direct interaction between the battlefield and initiative tracker.

### Added
- DM-exclusive **Add to Phantom Initiative** token context menu.
- Right-click importing of individual character tokens.
- Support for importing multiple selected tokens.
- Background extension script.
- Queued token importing while the tracker is closed.
- Automatic retrieval of imported token names and portraits.

### Changed
- Improved token import workflow.
- Updated extension manifest to support background functionality.
- Updated build configuration to include the background page.

### Fixed
- Improved duplicate prevention during token imports.
- Preserved existing combatant statistics when attempting to import an already registered token.

---

## Version 0.3.0 — Battlefield Update
*November 27, 2026*

Expanded battlefield integration, automated combatant management, and introduced initiative rolling.

### Added
- Translucent red highlight for the active combatant's map token.
- Automatic highlight transfer when advancing turns.
- Automatic highlight removal when combat is reset.
- Automatic numbering for combatants with identical names.
  - Goblin 1
  - Goblin 2
  - Goblin 3
- Automatic removal of combatants when their linked map tokens are deleted.
- Background monitoring of scene changes.
- Automatic creator-based token ownership detection.
- Individual initiative modifiers.
- Initiative rolling using 1d20 + initiative modifier.
- Initiative rolling for the DM and authorized players.
- Initiative roll results in the room's dice feed.
- Custom sword extension icon.

### Changed
- Map-linked combatants automatically detect their token creator.
- Manual player assignment is retained for combatants without linked tokens.
- Initiative order automatically updates after initiative rolls.
- Duplicate creature names are distinguished within the tracker without renaming their map tokens.
- Improved integration between combat management and the battlefield.

### Removed
- Requirement to manually assign every player-created map token.
- Requirement to manually remove deleted map tokens from initiative.
- Previous extension icon design.

### Known Issues
- Toolbar icon could appear as a plain square.
- Token highlight sizing required further adjustment.
- Full synchronization with native Owlbear Rodeo ownership permissions remained incomplete.

---

## Version 0.4.0 — Tactical Update
*November 29, 2026*

Introduced customizable battlefield visuals, temporary hit points, hidden encounter preparation, and expanded player controls.

### Added

**Battlefield Customization**
- Custom highlight color picker.
- Adjustable highlight opacity from 0% to 100%.
- Dedicated battlefield settings.
- New transparent sword toolbar icon.

**Combat Visibility**
- Option to hide non-owned combatants before combat starts.
- Automatic reveal of combatants when the DM starts combat.
- Automatic hiding of non-owned combatants when combat is reset.

**Dice Roller**
- Private GM rolls.
- Private initiative rolling.
- DM-only display of private dice results.

**Health Management**
- Temporary HP tracking.
- Automatic damage absorption using temporary HP.
- Individual temporary HP values for each combatant.
- Player editing of their own HP, AC, and temporary HP.
- Individual permissions for editing owned combatant statistics.

### Changed
- Moved the active token highlight beneath the character artwork.
- Reduced highlight size from 105% to 102%.
- Improved highlight scaling using token dimensions, anchor, and grid size.
- Updated damage calculations to deduct temporary HP before normal HP.
- Healing restores normal HP without replenishing temporary HP.
- Health conditions continue to use normal HP rather than temporary HP.
- Expanded player permissions to support owned combatant statistics.
- Updated production cache configuration to help prevent outdated manifests.
- Changed the sword icon filename to avoid loading the previous cached icon.

### Fixed
- Addressed the square toolbar icon issue.
- Prevented private GM dice results from being broadcast to players.
- Improved highlight layering to preserve token artwork visibility.

### Removed
- Fixed red-only highlight color.
- Fixed highlight opacity.
- Mandatory public broadcasting of GM dice rolls.
- Restriction preventing players from editing their own HP, AC, and temporary HP.

### Known Issues
- Highlight could become detached when its associated token moved.
- The smaller highlight was difficult to see beneath certain tokens.
- Native Owlbear Rodeo ownership synchronization remained incomplete.

---

## Version 0.4.1 — Highlight Hotfix
*November 29, 2026*

A minor battlefield visualization update focused on improving active combatant highlight visibility and attachment.

### Added
- Direct attachment of the active highlight to its associated character token.

### Changed
- Increased highlight size from 102% to 114% of the token's dimensions.
- Improved highlight visibility for both the DM and players.
- Preserved highlight positioning beneath the character artwork.

### Fixed
- Addressed the highlight becoming separated from moving tokens.
- Addressed the highlight being difficult to distinguish from the token's existing border.

### Preserved
- Custom highlight colors.
- Adjustable highlight opacity.
- Automatic turn-based highlight transfer.
- Temporary HP management.
- Private GM rolls.
- Player-owned combatant editing.
- All previous combat management features.

---

## Known Limitations

Phantom Initiative remains under active development.

- Map-linked ownership currently relies on token creator IDs rather than complete native Owlbear Rodeo permission synchronization.
- The DM's tracker must remain open to process certain player requests.
- Some background combatant updates are queued until the DM opens the tracker.
- Player-specific visibility settings are not equivalent to confidential server-side data storage.
- New SDK integrations and hotfixes require live multiplayer testing.

---

## Upcoming Features

The following features are being considered for future releases:

- D&D 5e condition tracking.
- Condition icons on battlefield tokens.
- Concentration tracking.
- Death saving throws.
- Automatic condition duration tracking.
- Initiative advantage and disadvantage.
- Roll all initiatives.
- Group initiative for identical creatures.
- Combat history and logs.
- Spell and ability notes.
- Encounter presets.
- Automatic camera focus on active combatants.
- Improved native player permission integration.

---

**Phantom Initiative**  
*The battlefield is yours to command.*
