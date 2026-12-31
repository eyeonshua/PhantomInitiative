# ⚔️ Phantom Initiative

**v1.0.0** · [Release notes and upgrade guide](RELEASE.md)

Phantom Initiative is a combat tracker extension for [Owlbear Rodeo](https://www.owlbear.rodeo/), designed for Dungeons & Dragons 5e. It brings initiative, turn management, health tracking, dice rolling, and battlefield tools together in a compact interface inspired by Owlbear Rodeo’s Outliner.

Built for Dungeon Masters and players alike, Phantom Initiative helps keep combat organized without constantly switching between tools or interrupting the flow of a session.

## Installation

Use the hosted extension manifest below. Its version depends on the current deployment.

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
- Save initiative modifiers, including positive and negative bonuses.
- Roll initiative using `1d20 + modifier`.
- Allow authorized players to roll and edit initiative for their own characters.
- Automatically number creatures with identical names, such as Goblin 1, Goblin 2, and Goblin 3, without renaming their map tokens.

### Roll All Initiative

On **Combat**, select **Roll all** beside the combatant count. The GM rolls once per linked group and once per independent combatant. Each creature adds its own saved modifier. Turn off **Edit together** to roll identical creatures independently. The entire roster is included even when a search is active. If an eligible initiative is already set, confirm **Reroll** or choose **Cancel**. Rerolling preserves the current combatant and round.

In **Settings → Encounter → Initiative & turns**, enable **Exclude player-owned characters from Roll All** to change the button to **Roll NPCs**. This preserves player values even when the group contains both NPC and player tokens. **Private GM rolls** also applies to these rolls. Initiative visibility still follows the tracker settings.

### Group Initiative

Prepare large encounters without rolling separately for every identical monster.

Expand a combatant that shares its original name with another combatant, enter its initiative modifier, and select **Group Roll**. One D20 roll is applied to every matching creature in the group.

### Editing a group

Expand any numbered copy. **Edit together** starts on for creatures with the same original, case-sensitive name. The tracker ignores the numbers it adds to tell copies apart. Turn this off for a group to edit just one creature. Turning it back on links future edits and preserves existing values.

- Set **MAX** to 50 on any full-health Water Weird to bring all full-health copies to 50/50. Injured creatures keep their current HP up to the new maximum. Creatures at zero stay at zero.
- MAX, AC, manual initiative and saved initiative modifiers update together.
- **HP and TEMP always belong to one creature.** Leave **Edit together** checked and enter `-5` in Water Weird 3’s HP field. With no temporary HP, it drops to 45/50 while Water Weird 1 and 2 remain at 50/50. Damage uses only the selected creature’s temporary HP. Healing and direct HP entries also affect only that creature.
- Players can only edit permitted fields on their own copies. Ownership and turns stay separate. **Roll initiative** rolls for one creature. **Group roll** explicitly rolls once for the whole group.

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

### Skip dead combatants

Under **Settings → Encounter → Initiative & turns**, **Skip combatants at 0 HP** starts enabled. Start, Next and Previous pass over ineligible entries without removing them. **Keep player turns for death saves** starts enabled, so player-owned characters still act at zero HP. Turn this off to skip everyone at zero HP.

Healed combatants rejoin at their normal initiative. If no one is eligible, combat pauses without adding rounds until someone heals or the GM changes the setting.

### Locate Token

Select one or more character tokens on the map. A gold ring marks the corresponding portraits in **Combat** for the person selecting them. Clear the selection to remove the rings. The purple current-turn highlight stays separate. Matching uses token IDs, so copies with identical names are distinct.

### Token HUD

Add a character token to initiative and open **Settings → Token HUD**. The HP bar sits above the token and shows current and maximum HP. The translucent shield at the lower right displays armor class. Each marker follows its own token, including numbered copies. Manual entries without a map token have no overlay.

| Map visibility | My view (GM) | Players |
| --- | --- | --- |
| HP bar | On | Off |
| AC shield | On | Off |

Use the four switches independently. For example, turn off both under **My view** and enable only **AC shield** under **Players** to show the party armor classes while keeping your map clear. Sharing reveals exact values. Existing permissions to edit owned stats in the tracker are independent.

- **Player-owned HP** defaults to green. **NPC and unowned HP** defaults to red. A GM-created token counts as an NPC. Ownership uses the same creator ID as the tracker. Known roles persist when players disconnect.
- Choose a color swatch to change either HP color or the shield. **Reset colors** restores the three defaults without changing access. The sample tokens illustrate the palette regardless of visibility.
- **Settings → Players** controls room visibility and individual permissions. HP bars require both shared HP and permission to see health indicators. The AC switch works independently. Hidden map tokens and combatants withheld before the encounter do not show player overlays.
- **Settings → Encounter** controls the turn highlight, death markers, private rolls and pre-combat visibility.

### Battlefield Highlight

Easily identify whose turn it is without searching through the map.

- A translucent circular highlight appears beneath the active map token.
- The highlight is attached to the token and follows its movement.
- It transfers to the next active token as combat progresses.
- The GM can customize its color and opacity from **Settings → Encounter → Battlefield**.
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

The GM can edit these four values. Authorized players can view their own statistics and edit their current HP, AC, and temporary HP. Maximum HP remains editable by the GM only.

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

The marker uses the transparent 512 × 512 pixel artwork in `public/skull-dead.png`. After deployment, open `/skull-dead.png?v=072` on your extension domain to verify the image loads. Reload the room to clear old local markers.

At zero HP, a skull appears over the linked map token and follows it as it moves. Healing above zero or removing the combatant clears the skull. The GM can toggle **Settings → Encounter → Battlefield → Show skulls on tokens at 0 HP**. This starts enabled. Players only see skulls when they can see the token and its Dead health indicator.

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
- Public results broadcast to the room. Initiative rolls stay private during hidden preparation and whenever any connected player lacks access to initiative values.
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
npm ci
npm run dev
```

Open the localhost URL printed by Vite to try the standalone GM demo. Map integration requires an Owlbear Rodeo room.

To generate a production build and run the automated tests:

```bash
npm run check:release
```

Deploy the `dist` directory to an HTTPS static host at the domain root, using the included Vercel configuration if hosting on Vercel. Install the hosted `manifest.json` URL in Owlbear Rodeo. After an update, verify the hosted manifest version and reinstall the extension if cached assets or background scripts remain outdated.


## Release verification

See [RELEASE.md](RELEASE.md) for the two-client test plan, deployment steps and rollback instructions.
