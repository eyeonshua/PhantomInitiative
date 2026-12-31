# ⚔️ Phantom Initiative

**Take control of the battlefield.**

Phantom Initiative is a combat tracker extension for [Owlbear Rodeo](https://www.owlbear.rodeo/), designed for Dungeons & Dragons 5e. It brings initiative, turn management, health tracking, dice rolling, and battlefield tools together in a compact interface inspired by Owlbear Rodeo’s Outliner.

Built for Dungeon Masters and players alike, Phantom Initiative helps keep combat organized without constantly switching between tools or interrupting the flow of a session.

**Current version:** 0.7.0 · **Status:** Active development

## Installation

Copy the following extension manifest URL:

```text
https://phantom-initiative.vercel.app/manifest.json
```

1. Open your Owlbear Rodeo dashboard and go to **Extensions**.
2. Choose **Add a custom extension** and paste the URL above.
3. Add Phantom Initiative and enable it in your room.
4. Click the crossed-swords icon in the room toolbar to open the tracker.

Players can access the extension in the enabled room or install it using the same link if needed. No additional software is required to use the hosted extension.

## Features

### Initiative Tracking

Manage the entire encounter from a single initiative list.

- Add player characters, monsters, NPCs, and manually created combatants.
- Automatically sort combatants from highest to lowest initiative.
- Set initiative manually or roll directly from the tracker.
- Save individual initiative modifiers, including positive and negative bonuses.
- Roll initiative using `1d20 + modifier`.
- Allow authorized players to roll and edit initiative for their own characters.
- Automatically number creatures with identical names, such as Goblin 1, Goblin 2, and Goblin 3, without renaming their map tokens.

### Group Initiative

Prepare large encounters without rolling separately for every identical monster.

Expand a combatant that shares its original name with another combatant, enter its initiative modifier, and select **Group Roll**. One D20 roll is applied to every matching creature in the group.

Group members share an initiative value and modifier but retain separate turns, HP, temporary HP, and AC. Matching uses the original, case-sensitive creature name rather than its numbered display name. Individual initiative rolls remain available.

### Owlbear Rodeo Token Integration

Manage your combatants directly from the battlefield.

- **Right-click → Add to Phantom Initiative:** Import a character token or a selection of character tokens.
- **Right-click → Remove from Phantom Initiative:** Remove registered tokens from the tracker without deleting them from the map.
- **Selected Map Tokens:** Import the current map selection from inside the tracker.
- **Token portraits:** Automatically display imported character artwork beside initiative values.
- **Duplicate protection:** The same physical token cannot be added twice.
- **Automatic removal:** Deleting a linked token from the scene is detected and its combatant is removed when the GM tracker processes the update.
- **Background requests:** Right-click actions can be queued while the tracker is closed and processed when the GM opens it.

The Add and Remove context menu options adapt to whether selected character tokens are already in initiative. For mixed selections, Remove targets registered tokens only. Multiple identical creatures are distinguished by their unique token IDs, so removing one does not remove the others.

### Turn and Round Management

| Control | Function |
| --- | --- |
| **Start combat** | Begin combat at round one with the highest-initiative combatant. |
| **Previous turn** (left arrow) | Return to the previous turn, including the previous round when applicable. |
| **Next** | Advance to the next combatant and automatically increase the round counter when the order loops. |
| **Reset** (curved arrow) | End combat and reset the round counter while keeping combatants and their statistics. |
| **Clear All** | Remove every combatant and reset combat while preserving map tokens, settings, and the roll feed. |

The active combatant is emphasized in the tracker, and players can see the current turn when permitted by the GM. Reset and Clear All require confirmation.

### Battlefield Highlight

Easily identify whose turn it is without searching through the map.

- A translucent circular highlight appears beneath the active map token.
- The highlight is attached to the token and follows its movement.
- It transfers to the next active token as combat progresses.
- The GM can customize its color and opacity from **Settings → Battlefield**.
- The highlight is sized at approximately 114% of the token's dimensions to remain visible around its artwork.
- Resetting or clearing combat removes the active highlight.

Highlights are local visual overlays, not additional permanent map tokens. Their visibility follows the viewer's current-turn access and token visibility.

### Health and Armor Class

Expand a combatant to manage its combat statistics.

| Statistic | Description |
| --- | --- |
| **HP** | Current hit points. |
| **MAX** | Maximum hit points. |
| **AC** | Armor Class. |
| **TEMP** | Temporary hit points. |

The GM can edit all four values. Authorized players can view their own statistics and edit their current HP, AC, and temporary HP. Maximum HP remains editable by the GM only.

#### Automatic Health Indicators

| Indicator | Condition |
| --- | --- |
| 🟢 **Healthy** | Above 50% maximum HP. |
| 🟡 **Bloodied** | At or below 50% maximum HP, but above zero. |
| 🔴 **Dead** | At zero HP. |

Health indicators update automatically as HP changes. Temporary HP does not affect the health category. Dead is a tracker label for zero HP, not an automatic ruling that a D&D character has died.

#### Quick Damage and Healing

Type directly in **HP**. GMs can press Enter or leave the field. Players with permission to edit their own stats use **Save stats**.

With 20 HP and 6 temporary HP, entering `-10` leaves 16 HP and 0 temporary HP.

| Input | Result |
| --- | --- |
| `15` | Set HP to 15 and keep temporary HP. |
| `-15` | Apply 15 damage. |
| `+10` | Restore 10 HP. |

Damage absorbs temporary HP first, then reduces normal HP. Healing restores normal HP without replenishing temporary HP. Current HP is kept between zero and maximum HP.

#### Skull markers

At zero HP, a skull appears over the linked map token and follows it as it moves. Healing above zero or removing the combatant clears the skull. The GM can toggle **Settings → Battlefield → Show skulls on tokens at 0 HP**. This starts enabled. Players only see skulls when they can see the token and its Dead health indicator.

### Dice Roller and Roll Feed

Roll dice directly inside Phantom Initiative, with results displayed in the extension's roll feed.

Use the D4, D6, D8, D10, D12, D20, and D100 shortcuts or enter a custom expression.

| Example | Result |
| --- | --- |
| `1d20` | Roll one D20. |
| `1d20+5` | Roll one D20 and add five. |
| `2d6+3` | Roll two D6s and add three. |
| `4d8-2` | Roll four D8s and subtract two. |

- Quick buttons for every supported die type.
- Roll 1–999 dice with 1–999 sides each, including `999d20`, `1d999` and `999d999+5`. For more than 12 dice, select **View dice** in the feed to expand individual results.
- Public results broadcast to the room, including initiative and group initiative rolls.
- A roll feed showing the expression, individual dice results, modifier, and total (up to 30 recent entries per open tracker).
- **Private GM Rolls:** Keep GM dice results in the GM's own feed rather than broadcasting them to players. Initiative totals may still be visible if initiative sharing is enabled.

### Player Access and Permissions

Phantom Initiative provides a dedicated GM settings panel for controlling what each player can see and edit.

| Permission | Description |
| --- | --- |
| Edit own initiative | Set initiative, save a modifier, and roll initiative for owned combatants. |
| Use dice roller | Use the general dice roller. |
| View initiative values | See numerical initiative values. |
| View health indicators | See Healthy, Bloodied, and Dead labels. |
| View current turn | See the current active combatant. |
| Edit own HP, AC and temporary HP | View owned combatant statistics and update current HP, AC, and temporary HP. |

Global initiative and health visibility switches override the corresponding individual viewing settings. The GM retains full control over the encounter.

#### Automatic Token Ownership

Map-linked combatants use the Owlbear Rodeo token creator ID to identify their owner. Manually added combatants can be assigned to a player using the assignment dropdown. Full integration with Owlbear Rodeo's native ownership and shared-control permissions is not yet implemented.

#### Hidden Encounter Preparation

Enable **Hide non-owned combatants until combat starts** to let players prepare their own initiative without revealing other combatants in the tracker. Starting combat reveals the list according to the other visibility settings. Resetting combat hides non-owned entries again.

This setting changes tracker visibility only; it does not hide tokens on the battlefield.

### Visual Design

Phantom Initiative features a distinctive, combat-focused interface:

- Dark slate panels and lavender controls inspired by Owlbear Rodeo.
- Switch between Combat and Dice & feed. Use the magnifying glass to filter combatants by name and the gear to open GM settings.
- Compact combatant rows and small token portraits.
- Expandable details to minimize unnecessary scrolling.
- Clear active-turn and health indicators.
- Custom crossed-swords toolbar icon.
- Matching slate scrollbar styling for the tracker and roll feed.

## Quick Start for Dungeon Masters

1. Open Phantom Initiative and select the character tokens you want to include in combat.
2. Right-click and choose **Add to Phantom Initiative**, or use **Selected Map Tokens** in the tracker.
3. Expand combatants to configure HP, maximum HP, AC, temporary HP, and initiative modifiers. New entries start with 10 HP, 10 maximum HP, 10 AC, and zero initiative, modifier, and temporary HP.
4. Roll individual or group initiative, or enter values manually.
5. Open **Settings** to configure player permissions, encounter visibility, private rolls, and battlefield highlights.
6. Press **Start combat** and use **Next** and **Previous turn** (left arrow) to manage combat.
7. Apply damage and healing as needed. Remove individual combatants through the tracker or right-click menu.
8. At the end of combat, use **Reset** (curved arrow) to retain the roster or **Clear All** to prepare a fresh encounter.

## Quick Start for Players

1. Join the GM's Owlbear Rodeo room and open Phantom Initiative.
2. Find your owned combatant in the tracker. If it is missing or cannot be edited, ask the GM to check ownership and permissions.
3. Enter your initiative and save it, or expand your character to set a modifier and roll initiative.
4. If permitted, expand your character to edit HP, AC, and temporary HP, then press **Save Stats**.
5. Follow the current turn and round counter and use the dice roller if enabled.

## Development and Local Testing

Phantom Initiative is built using JavaScript, CSS, Vite, and the Owlbear Rodeo SDK.

Requires Node.js 20 or later. From the project root:

```bash
npm install
npm run dev
```

Open the localhost URL printed by Vite to try the standalone GM demo. Map integration requires an Owlbear Rodeo room.

To generate a production build and run the automated tests:

```bash
npm run build
node --test test/*.test.cjs
```

Deploy the `dist` directory to an HTTPS static host at the domain root, using the included Vercel configuration if hosting on Vercel. Install the hosted `manifest.json` URL in Owlbear Rodeo. After an update, verify the hosted manifest version and reinstall the extension if cached assets or background scripts remain outdated.

## Current Limitations

Phantom Initiative is an actively developed extension, not a complete D&D rules engine.

- The GM tracker should remain open during combat to process player requests and queued token changes.
- Encounter state is stored in the authoritative GM's browser. Changing browsers or clearing local storage may lose encounter data.
- Player-specific views use shared room metadata. UI visibility restrictions are not a guarantee of data confidentiality against other clients inspecting metadata.
- Token creator IDs do not fully reproduce native Owlbear ownership permissions.
- Initiative ties use insertion order; zero-HP creatures are not automatically skipped.
- Dice rolls are client-generated. The roll feed is not a permanent combat history.
- Recent context menu changes and highlight behavior still require live SDK and multiplayer verification; automated tests simulate SDK behavior.

---

**Phantom Initiative** · *The battlefield is yours to command.*

An independent Owlbear Rodeo extension with a compact dark interface.
