# Phantom Initiative v1.0.0

## Release notes

Run a D&D 5e encounter from the Owlbear Rodeo map. Select the party and monsters, add them to initiative, and roll the encounter in one click. Click a map token to find its portrait in the tracker.

- Roll once for matching creatures, use individual modifiers, or leave player rolls to the party.
- Share maximum HP and armor class across copies while tracking damage, healing and temporary HP individually.
- Display HP bars, AC shields, turn highlights and skull markers. Choose which overlays each side sees.
- Keep player turns available for death saves while skipping defeated creatures.
- Roll up to 999 dice with 1–999 sides and review individual results in the dice feed.

### Changes since v0.9.1

- Initiative results stay out of the shared dice feed while encounter preparation is hidden, or when any connected player lacks initiative visibility. This applies to individual rolls, group rolls and Roll All. Public non-initiative rolls still work as before. Tracker visibility remains per player.
- Restored tokens can reappear in player views after being added back to initiative. The tracker now clears obsolete deletion records.
- Added automated release checks for the version, entry points, static assets and styles.

## Upgrade and publication checklist

This package is prepared for v1.0.0. Confirm the following before announcing it.

1. Keep the previous deployment available for rollback. Finish any active encounter first. Use the v0.9.1 update ZIP only on v0.9.1, or use the complete source ZIP. Extract into the repository root, keeping all folders intact. Include the new scripts folder.
2. Run `npm ci` and `npm run check:release` using Node.js 20 or newer. This runs tests, builds both extension pages and checks the output.
3. Use a Vercel preview accessible to the GM and player without a login. Use Vite, build command `npm run build`, output folder `dist`. Open the preview manifest at `/manifest.json`. Check version 1.0.0 and both v=100 URLs.
4. Install the preview manifest in a separate test room. Enable only one copy. A preview domain has separate browser storage. Use a disposable encounter.
5. Complete the live-room checks below. Promote the tested build to the existing production domain. Keep that domain unchanged for saved GM encounters. Verify the live manifest and open the production extension before announcing it. If the old version persists, refresh the room and update the custom extension using the same manifest URL.
6. Tag the tested commit `v1.0.0`. Use the release notes above for the announcement. For a public directory listing, verify the author, artwork permissions, support contact and production install URL before submitting.

## Live-room checks

Use a GM and a player in separate browser sessions. Leave the GM tracker open. These checks require Owlbear Rodeo.

- [ ] Add several identical NPC tokens and a player-created character. Select all, right-click to remove, then add again. Check for duplicates. Verify the gold portrait ring follows each local selection.
- [ ] Hide the roster before combat. Roll All, exclude players, cancel a reroll and verify no hidden names or rolls appear in the player feed. Re-enable sharing and verify public rolls.
- [ ] Set three Water Weird tokens to MAX 50. Apply -5 to one. Expect 50/50, 50/50 and 45/50. Give one 7 temporary HP and deal 10 damage. Only that creature loses 3 regular HP.
- [ ] Check HP bars and AC shields separately for each viewer. Move, rotate, hide and resize a token. Verify the skull at zero, then heal it. Check a player can change only permitted stats on owned characters.
- [ ] Advance and reverse across a round boundary with defeated NPCs. Verify death saves, healing, and the all-defeated pause.
- [ ] Delete a token, undo the deletion, add it back and verify both trackers. Reload each client, reconnect a player, and verify round, permissions and overlays. Check a larger encounter for responsiveness.
- [ ] Confirm Clear All removes tracker entries and overlays while leaving map tokens intact.

If a check fails, record the browser, role and reproduction steps. Hold publication or restore the last working Vercel deployment and reload both clients. Avoid clearing browser storage because it contains the GM encounter.
