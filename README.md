# Phantom Initiative v0.1

Prototype for Owlbear Rodeo. Requires Node.js 20+.

## Local demo
Run `npm install`, then `npm run dev`. Open the localhost URL printed by Vite. The standalone page runs a local GM demo.

## Owlbear integration
Run `npm run build`, deploy the `dist` folder to a static HTTPS host (at the domain root), and add the hosted `/manifest.json` URL in Owlbear Rodeo's extension manager. Test in a disposable room with a GM and a separate player account.

## Limitations
- SDK dependency and integration calls are provisional; no live SDK build or Owlbear room testing was possible in the authoring environment.
- One authoritative GM/browser per room. Private HP, maximum HP and AC are saved locally in that browser, not in shared metadata. Clearing browser storage or switching browsers loses private encounter data.
- Per-player views are stored in room metadata. The interface respects individual visibility settings, but technically inclined players may inspect another player's shared view. Global hiding removes that field from all published views. Initiative ordering itself remains visible.
- Broadcast sender identity and permissions need verification with the installed SDK. Player initiative edits and dice broadcasts require multiplayer testing; rolls are client-generated, not cheat-proof.
- Reset preserves combatants, clears round and active turn. New creatures default to 10 HP, 10 AC, 0 initiative. Ties use insertion order. Zero-HP creatures are not automatically skipped. Dead is a tracker label, not a D&D death ruling.
- Future ideas (conditions, concentration, death saves, full combat log, notes, presets) are not included.

## v0.2 integration patch
Removes the nonexistent room.getId call, stores a generated room key in room metadata, initializes party and room listeners, maps broadcast connection IDs to player IDs when the SDK exposes them, and adds compact expandable rows and token portraits. Old local encounter data may not be found after the room-key change. GM must keep the popover open for player edit requests and join synchronization. Room metadata views are not confidential from other clients; HP/AC remain local. SDK compatibility and real multiplayer behavior require testing. Existing imported tokens without portraits are refreshed when possible; reselect and import them to refresh without duplication.

## v0.2.1 — Token context menu
GM: right-click selected CHARACTER tokens and choose Add to Phantom Initiative. Requests are queued in room metadata and imported when the GM tracker opens (or immediately if already open). Existing token IDs are deduplicated. Import request IDs are retained in local encounter storage; queued requests are retained in room metadata in this prototype. Reinstall the extension if the new background page does not load after deployment. SDK integration requires live testing.

## v0.3.0 — Battlefield integration
- Map-linked combatants derive ownership from Owlbear item `createdUserId`; manual entries keep manual assignment. The extension's Edit Own Initiative setting still gates edits. Full native permission-policy mapping (including shared control) is not implemented.
- Expand a combatant to save a modifier or roll initiative (GM or assigned player). Player requests are resolved by the GM popover, which must remain open.
- Duplicate names receive numeric suffixes; importing the same token ID does not duplicate it.
- The background page watches scene-item changes for token deletion and creates per-client translucent red local overlays for the active token. Deletions while the GM popover is closed are queued and applied to GM state on reopening; player lists filter deleted tokens, but turn advancement may wait for GM reopening. Deletion detection requires the background page to be running and watching the relevant scene.
- Overlay size is estimated from image dimensions and scale; test unusual token anchors and scene transitions.
- Replace all source files, run npm install and npm run build, deploy, reinstall the manifest. SDK integration has not been live-tested.

## v0.4.0 — Tactical controls
- Versioned transparent sword action icon; reinstall the manifest to refresh it.
- GM settings: highlight color and opacity, hide non-owned tracker entries until Start, private GM rolls. Private rolls are logged locally and never broadcast; initiative totals remain subject to initiative visibility settings.
- Current-turn local marker uses CHARACTER layer and a lower zIndex than its token, with grid DPI and anchor compensation and a 1.02 size factor. Verify actual renderer ordering and unusual token sizes in a room.
- Temporary HP is separate from normal HP; negative quick adjustments consume temporary HP first, healing restores normal HP only. Owner stat form saves HP, AC and temporary HP, not maximum HP. GM may disable own-stat editing per player.
- Owner stats are included only in their intended player view, but room metadata is shared and not confidential. Ownership still uses createdUserId, not full native permissions. GM popover must stay open for requests. Hidden pre-combat combatants are omitted from player views, not removed or hidden on the map; other room metadata can still expose token IDs. No live SDK build or room testing performed.
- Update all files and regenerate package-lock.json with npm install before committing; verify production manifest version before reinstalling.

## v0.5.0 — Encounter Management
- Expand a combatant and choose Group roll (N) to roll once for all combatants sharing its original, case-sensitive name. The entered modifier and result apply to all members; HP and turns stay separate. GM only.
- GM right-click menus now distinguish tracked and untracked character tokens. Mixed selections offer removal of tracked tokens; select untracked tokens separately to import. Requests are queued if the tracker is closed.
- Clear all removes every combatant, resets rounds and active turn, and discards pending import requests already present at clearing time. Map tokens, settings and roll feed remain.
- Group rolls respect private GM rolls.
- SDK context menu filters and live multiplayer behavior require testing.


## v0.5.1 — UI hotfix
- Restores the compact Persona-inspired theme by embedding the complete stylesheet directly in `index.html`. The app no longer needs a separate generated CSS asset to render correctly. Edit the `<style id="phantom-styles">` block in `index.html` for future visual changes; `src/style.css` is retained as an archived reference.
- Adds a visible version marker in the tracker header and a versioned popover URL.
- Adds revalidation headers for the main HTML and background HTML; keeps existing CORS and manifest settings.
- Synchronizes the version fields in the package, lockfile and manifest.
- Preserves the user's custom icons, existing encounter functionality and storage keys. No changes to background combat logic.
- Run `npm ci`, `npm run build`, and `node --test test/*.test.cjs` locally. Check `dist/index.html` includes the embedded styles, then commit and verify the production manifest before reinstalling.
- The exact cause of the hosted stylesheet failure has not been confirmed. This is a defensive fix; a fresh production deployment and live Owlbear testing are still required.

## v0.5.2 — Context menu and scrollbar
- Independent GM Add and Remove context menus; Remove filters by tracked token IDs, with periodic metadata reconciliation. Add remains available and ignores duplicates.
- Remove requests affect only selected registered IDs and are processed by the GM tracker; map tokens are preserved.
- Inline red/dark scrollbar styling for the tracker and roll feed. Host-owned scrollbars cannot be styled by the iframe.
- Background and popover URLs versioned to reduce stale deployment issues.

## v0.5.3 — Context menu hotfix
- Removed the visible version from the tracker header.
- Rebuild Add and Remove filters together from tracked token IDs and pending context-menu requests. Imports from the Selected Map Tokens button already publish these IDs through room metadata.
- Registered tokens offer Remove instead of Add; removal targets exact IDs. Mixed selections prioritize removing tracked members.

# v0.5.4 — Context menu reliability hotfix
- The GM tracker checks the latest import/removal mailbox on metadata events and every second while open.
- Right-click requests contain only token IDs; the tracker fetches current character data from the scene.
- Processed requests are pruned by the background writer on the next action; acknowledgements are compacted when processing new requests.
- Menu refresh reads current metadata instead of potentially stale event snapshots.
- A historical deletion record no longer blocks an existing character from being imported or causes it to be removed without checking the scene.

## v0.5.5 — Bulk context menu hotfix
- Uses one scene-token membership metadata flag instead of per-ID context menu filters.
- Registers Add and Remove once; synchronizes membership after queue, tracker and scene updates.
- All-tracked and mixed selections offer Remove; untracked-only selections offer Add.
- Removal targets selected tracked IDs only. Map tokens remain intact.
- Simulated tests cover repeated eight-token add/remove and individual removal.