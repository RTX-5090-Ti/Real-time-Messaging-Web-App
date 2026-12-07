# Appearance contract

`catalog.js` owns palette definitions. `chatAppearance.css` owns the mapping from
existing chat surfaces to semantic CSS variables. Do not add preset-specific
selectors or color literals to component styling.

- `appearanceBoundary(selection)` accepts a registered ID or a definition created
  by `createAppearance`. Spread its result onto the chat root and every portal
  root (Settings already does this). Descendants inherit the variables.
- Both `light` and `dark` palettes are supplied. The existing `.dark` class selects
  the mode; System mode still uses the existing OS preference handling.
- `panel`, `inset`, `canvas`, `navigation`, `input`, `incoming`, `outgoing`, text,
  border, accent and interaction tokens describe roles rather than color names.
  Override the corresponding roles in each mode. Partial definitions inherit
  Ocean by default, or pass a different complete definition as the second argument.
- Preset, Custom and Theme definitions use the same contract (`kind` is metadata).
  Add a completed preset to `appearanceCatalog` and its card to the Studio list.
  Custom uses `customAppearance.js` to generate the same complete token set from
  the editor color generator. Themes currently provide a Cosmic editor preview only.
- `workspace-panel`, `workspace-canvas`, and `workspace-header` apply opacity only
  to the sidebar, message area, and chat header/composer. Their parent containers
  stay transparent so alpha is composited once over the app background. Generic
  `panel`/`inset` colors stay opaque for popups, profiles, Settings and menus;
  modal backdrops must never tint those surfaces through user-controlled alpha.
  Presets default workspace colors to their original panel/canvas colors.
- `app-background` currently accepts trusted gradients/colors. Translucent panel
  colors can use rgba. Image assets, blur controls and effects need dedicated
  implementation later; arbitrary image URLs are rejected by this contract.
- `avatar-filter` currently recolors only generated initials SVGs, never uploaded
  photos. It is a CSS filter rather than independent avatar foreground/background
  colors; a future avatar color editor should replace that adapter.
- Violet intentionally falls back to the original app styles. Unknown IDs do the
  same. Ocean, Mint, Rose, Sunset and Slate use the shared palette contract. All six preset cards are available, including the original Violet fallback.
- Preview lives in React memory and is discarded when leaving Studio/closing
  Settings. Apply PATCHes `/users/me/appearance` with `{ type: "preset", presetId }`.
  Only a successful response updates the current account selection; errors allow
  retry. Bootstrap restores it from `/auth/me`.
  Existing accounts default to Violet. Public profile endpoints omit appearance.
  Custom PATCHes `{ type: "custom", hue, opacity, mode }`: integer hue 0?359,
  integer opacity 20?100, mode light/dark. No arbitrary CSS is stored. Its editor
  stays local until Apply succeeds, then all shared surfaces use the generated
  palette. The saved mode syncs to Appearance on Apply and initial account load;
  the existing browser mode preference remains available afterwards. Presets do
  not override the mode. Themes persist their selected ID and glass settings through the same endpoint.

Status colors (error/delete, success, presence), uploaded media and decorative
preset previews remain independent of appearance colors. The scoped utility
selectors in the shared CSS are a compatibility adapter for existing markup;
new surfaces should use semantic classes rather than adding more color checks.

## Themes persistence

`themes.js` is the shared collection for Cosmic, Winter, Cyberpunk, Sakura,
Deep Ocean and Rainy Night, with local images, overlays, colors and a fixed
light/dark mode per theme. The picker and preview read the same configuration.
Switching themes keeps glass controls; Reset only restores their defaults.

Apply PATCHes `/users/me/appearance` with
`{ type: "theme", themeId, opacity, backdropBlur, borderVisibility }`.
The server accepts the six known IDs and integer ranges 20?100 / 0?35 / 0?100;
it rejects unknown fields, CSS, image URLs and client-supplied mode. The mode,
images and colors come from the frontend collection. Only a successful save
updates the applied account appearance. Errors retain the draft for retry;
submitting twice is blocked while saving. Bootstrap restores the selection from
`/auth/me` and builds its palette with `themedAppearance.js`. Presets, Custom and
Themes replace the same account appearance field. Public profiles omit it.

Theme mode is scoped by `data-appearance-mode`; Winter/Sakura suppress inherited
Tailwind dark variants without changing the global browser mode setting.

`appearanceBoundary` resolves images from the trusted local collection; arbitrary
CSS URLs remain rejected. Workspace opacity is separate from opaque popups.
Conversation Info is a workspace surface on desktop. A pseudo-element blurs the
workspace backdrop without making fixed dialogs relative to the workspace.
Unsupported browsers get a solid fallback. Palette tests check text contrast on
opaque surfaces and glass composited over black/white extremes.
