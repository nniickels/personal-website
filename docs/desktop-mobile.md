# Desktop and mobile differences

Phone copy and compact header spacing apply at widths up to 520px. The Playground accordion uses the rules below.

The initial theme follows the system appearance and tracks system changes until a visitor chooses a mode. Manual choices are saved between visits. A fresh Neocities referral starts light even with a saved dark choice; a manual change afterward lasts across navigation and reloads, until another Neocities arrival.

Light mode uses the botanical background in `public/backgrounds/light-botanical.webp`, fixed to the viewport with the flowers along the bottom. On phones its layer uses the stable large viewport height so browser-bar movement does not resize or reposition the crop while scrolling. Its experiment scenes keep their dark backgrounds inside telescope-monitor frames; dark mode hides the frames and reticles.

## Wide and compact layouts

| Feature | Wide layout | Compact layout |
|---------|-----------|----------|
| Layout and navigation | Wider gutters, larger type and media. The header links are `main`, `side`, and `play`. | Smaller gutters, type, and media. |
| Main copy | Shows the full introduction, project descriptions, and service descriptions. | Uses a shorter introduction and hides project and service descriptions at phone widths. |
| Side section index | A sticky sidebar groups About me and Visitors sections and highlights the current section. | Scroll through the sections. |
| Side profile icons | Shows Pinterest, Spotify, Google Maps, AniList, and Instagram in one row. AniList links to `https://anilist.co/user/niickels/` and uses a smaller logo to balance its visual weight. | At phone widths, uses two rows: Pinterest, Spotify, and Google Maps above AniList and Instagram, with 8px horizontal and 6.4px vertical gaps. |
| Side copy and rankings | Shows full introductory and interest paragraphs and expanded listening rankings. The first two tracks stay together across column breaks; link underlines animate beneath their labels within the same column. | Uses a shorter introduction and interest lists; Watching and Gaming lists use two columns. Top Tracks stays expanded, while artist and genre rankings use disclosures. Watching links to AniList through its heading; the Places introduction remains visible, and the two gaming widgets remain side by side. |
| Side lifecycle | Gallery markup renders upfront; viewers load on demand. | Same lifecycle, with smaller responsive image candidates selected for the displayed size and screen density. |
| Places postcards | Three-layer stack with photo fronts and review backs; wrapping navigation and an editable counter. Unstack opens a country/continent library with three columns. | Taller, narrower cards with the same controls and crop focal points; the library uses two columns on phones. |
| Photo galleries | Displays wider multi-column mosaics and larger lightboxes. | Uses narrower responsive gallery columns and controls while preserving image aspect ratios. |
| Guestbook | Sticker sheet beside the framed landscape; fullscreen and count below. | At widths up to 600px, controls sit above the landscape and a compact sheet below. Fullscreen expands the sheet into a scrolling grid. |
| Playground workspaces | Uses side-by-side experiment visuals and controls when the viewport is wide enough. | In the accordion layout, settings appear before the scene and action buttons directly after it. The black-hole chart and stellar timeline follow their action buttons; Lensing places its actions below the side-view diagram. |
| Playground explanations and results | Shows chart captions and model notes alongside the full explanations. | In the accordion layout, hides the black-hole chart caption and standalone model notes, includes concise model summaries inside Explanation, and arranges result cards in three columns. |
| Playground lifecycle | All four experiment slots remain available; each experiment loads shortly before entering view. Offscreen motion pauses. | A single-open accordion initializes only requested experiments. React Activity retains visited experiments’ state while hiding their DOM and stopping effects. Rotation preserves settings and the selected panel. |

## Cursor and touchscreen

| Feature | Cursor | Touchscreen |
|---------|--------|-------------|
| Site buttons | Desktop links open directly. | Mobile buttons ask for confirmation using the webring dialog styling. |
| Links and controls | Hover and focus states brighten, underline, or raise interactive elements before selection. | Controls use touch-sized targets and activate without depending on hover. |
| Idle meteor shower | Available above 700px with hover and a fine primary pointer. | Disabled; the logo navigates home immediately. |
| Shooting-star wishes | Click a visible star to pause it and display a wish message. | Tap the single occasional shooting star on Main or Side (24-second cycle); shooting stars are hidden in Playground. |
| Listening music shelf | Hovering a cover starts its looping preview. Clicking expands it, and clicking the expanded cover opens Spotify. | Holding a cover starts its preview. Dragging across covers switches tracks and smoothly scrolls near the shelf edges. Tapping expands it, and tapping the expanded cover opens Spotify. |
| Pokémon card shelf | Hovering identifies a card. Clicking expands it, and clicking the expanded card opens TCG Collector. | Tapping expands a card, and tapping the expanded card opens TCG Collector. Arrow navigation keeps the selected card visible for both input methods. |
| Places postcards | Shows a three-layer stack with photo fronts and illustrated review backs. Previous/next navigation wraps around; selecting the counter opens a compact number input. | Uses the same controls, SVG turn arrows, and entries in a taller, narrower card. Individual crop focal points and screen density determine the image presentation. |
| Photo galleries | Clicking a thumbnail opens the lightbox, with hover feedback available beforehand. | Tapping a thumbnail opens the same lightbox viewer. |
| Playground experiments | Click-and-drag controls rotate or reposition experiment objects. | Touch-drag uses the same direct manipulation without requiring hover. |
| Playground playback rate | Autonomous JavaScript playback updates up to 60 times per second, backing off to 30 for Save-Data or observed frame delays. Playback pauses outside the experiment section's visibility margin or in a hidden tab. | The same playback policy. Direct dragging follows display frames; touch capability alone does not reduce the playback rate. |
| Playground decorative motion | Uses the experiment section's visibility to pause decorative animation. | Also pauses decorative CSS animations when the visual itself leaves the viewport. Reading nearby controls does not reset state or independently stop simulation playback. |
| Black Hole experiment | Includes the Variables Guide, all variable sliders, growth playback, the draggable mass-growth plot, presets, results, and 3D rotation. | Includes the same complete feature set in the mobile accordion. |
| Black Hole rendering | Retains mass-dependent layout dimensions and nine decorative animations. | Scales fixed-size geometry with transforms. Two rotating disk textures provide motion; the six orbiting streaks are hidden and the photon ring stays static. Spin direction and near-zero-spin pausing remain supported. |
| Playground loading feedback | A loading indicator appears while an experiment chunk is loading. | The same contextual indicator replaces the permanent desktop recommendation. |
| Playground disclosures | Explanation and Variables Guide reveal immediately with matching arrow animation; Advanced Settings retains animated expansion. | Black Hole defers Variables Guide and Advanced Settings content until open; its Explanation and Variables Guide are mutually exclusive. Accordion layouts disable Advanced Settings expansion transitions. The eight animated background stars continue while reading, with twinkle durations 2.4 times longer in Playground; shooting stars are hidden. |

The Playground accordion applies at widths up to 700px in portrait, or heights up to 520px in landscape with a coarse pointer. Other viewports use the full experiment layout, including larger portrait tablets. Touch-specific controls and starfield adjustments separately use `(hover: none), (pointer: coarse)`; these checks do not impose a blanket playback-rate reduction.

In stack view, Places keeps only the three visible cards and the previous card mounted. Stacking prioritizes the top photo; the previous photo is prepared for backward navigation. Shuffling uses CSS transforms; reduced motion removes the flip transition and shortens the shuffle. See [Places postcards](places.md) for maintenance details.

The human-readable site map uses independent columns on desktop so expanding Easter eggs leaves the left column in place. On compact screens it becomes one column, with the always-visible `neocities domain` directory last (Intro page, Neighbours, Shrines, Update log). Neocities pages do not run the main site’s dark-mode special effects.

Both domain site maps keep directory navigation in the current tab, including links between the two domains and the résumé. HTTPS links under “elsewhere and contact” open a new tab with `noopener noreferrer`; email uses `mailto:`.
