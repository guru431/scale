<p align="center"><strong>English</strong> · <a href="README.ru.md">Русский</a></p>

<p align="center"><img src="public/mark.svg" width="64" height="64" alt="World Scale logo"></p>

<h1 align="center">World Scale</h1>

<p align="center">
  <strong>Explore Earth and human history, the evolution of life, technology, cells, Earth’s interior and space.</strong><br>
  Follow Galileo’s observations to the orbits of Jupiter’s moons, then take the atlas offline.
</p>

<p align="center">
  <a href="https://worldscale.ru/">Open the atlas</a> ·
  <a href="#features">Features</a> · <a href="#gallery">Gallery</a> ·
  <a href="#quick-start">Quick&nbsp;start</a> · <a href="#checks">Checks</a> ·
  <a href="#architecture">Architecture</a> · <a href="#documentation">Documentation</a>
</p>

<p align="center">
  <a href="#requirements"><img src="docs/badges/node.svg" alt="Node.js 24.x or ≥26"></a>
  <a href="#offline-use"><img src="docs/badges/pwa.svg" alt="Installable app in English and Russian"></a>
</p>

[![Jurassic panorama above a timeline with six events and a marker at 170 million years ago](docs/screenshots/en/history.png)](docs/screenshots/en/history.png)

*The lower strip shows the entire timeline. The small frame near its right edge spans everything from the first dinosaurs to the opening of the South Atlantic in this view.*

## Features

- **Earth → Life** opens the [tree of life](docs/exploration.md#english). Pick “Blue whale ↔ White shark”, then replace the shark with a hippo. Select the shared branch, move the time slider or try one of five extinctions. Follow a branch to Earth history or cell structure.
- **Humanity → Technology** connects inventions. Start with the microprocessor, trace it back to the transistor or follow it forward to the flight to Pluto. Both diagrams are available in **View** and support saved views and shared links.
- **[Depth](http://127.0.0.1:4173/?lang=en#depth)** runs from Earth’s centre to geostationary orbit. Rotate the globe, tap a layer, drag the ruler or enter a signed level in metres. Use **Choose a point on the globe** to explore [local relief and model limits](docs/exploration.md#depth).

Start with **View → Key stages**. The 18 reading paths cover planetesimals and Earth, the origin of life, supercontinents, communication, cell division and planets around other stars. Swipe horizontally, use the arrows on a card or press `←` and `→` to follow the selected order.

**Highlights** includes 602 events for Earth, 452 for Humanity, 61 Cell topics and 727 objects in Space. Open a planetary system to see all its moons. **View → Full reference** restores the detailed catalogues. Existing bookmarks work in both modes.

- In **Earth**, select **3D** to explore [Cao et al.’s plate model](https://zenodo.org/records/13628813) over 1.8 billion years. For earlier times the globe shows modern regions with surviving evidence. Open **Ancient rocks** or **Earth’s poles** in **View**. **About this period** gives the sources and ranges for climate estimates.
- To compare climate changes without zooming, open **Filters → Climate**, select **Only** beside “Ice ages and cooling”, add “Warming periods”, then select **Show all time**. Use the page arrows beside the filters or open the list for all matches.

- **Compare events in time.** Pick an era, drag the timeline and zoom in with the wheel or two fingers. New cards appear as the interval narrows. Select the central date to enter a calendar day or an age. **Show list** includes events that could not fit on the screen.
- **Find events on a map.** Choose **Today → Worldwide → Europe → Apply**, then open the list. You can draw your own rectangle or use **Pan** to move the map. Only events with coordinates match a region. Zooming out past 10 million years clears the filter. The map uses modern boundaries and marks fossil discovery sites.
- **Trace human history.** Open **Humanity** and select **Human history** above the title. Choose **Ancient world** to compare early writing with the construction of the pyramids. **Today** takes you to the right edge. Earth and Humanity each retain their own zoom level and filters.
- **Compare orbits.** In **Space**, switch from **All planets** to **Heliopause** or **Oort Cloud**. Select Jupiter and choose **Open system** to see its rings and moons. Use **Inner orbits**, **Full system** or **List**. A numbered button reveals nearby objects.
- **Explore deep space.** In **Space**, choose **Universe** or use the scale menu at the bottom on mobile. Search for M31, Sirius, NGC 4486 or the Boötes Void. Select **3D** to explore seven scenes. Drag to rotate, scroll or pinch to zoom and select a label to open a card. Try the Oort Cloud cutaway and compare galaxy shapes in the Milky Way scene.
- **Dive into the microworld.** Choose **Cell → Cell nucleus → Chromosome** using the labels on the illustrations. Step through topics with `←` and `→` or swipe the picture. Use **All topics** to jump to DNA, RNA or the proton. **Atoms** includes a periodic table of all 118 elements. **Fermions** and **Bosons** include an interactive Standard Model chart.
- **Keep discoveries together.** Press `/`, `Ctrl+K` or `⌘K` to search all five sections by name in either language. Bookmark a find and switch **RU / EN** without reloading. The selected date, filters and bookmarks stay in place.
- **Narrow the timeline.** In **Earth → Filters**, expand a category and select one or more subcategories. Try **Climate → Storms and cyclones** together with **Geology → Volcanoes**. Each event links to Wikipedia in the selected language.

Click the overview strip to move the time window or drag its edges when the frame is wide enough. On each timeline and the space scale, use `←` and `→` to move, hold `Shift` for larger steps and use `+` or `−` to zoom. `Home` and `End` move to the limits. Select the central distance to enter a value.

Select the central value for **Go to**, or the tick spacing between the zoom buttons for **Span**. The map can zoom in around the current date. Presets select rectangles that may include parts of neighbouring regions. Drag a rectangle or use **Two corners** with the arrow keys and Enter. **Coordinates** accepts southern, western, northern and eastern limits in degrees. To cross the antimeridian, set the west limit higher than the east limit. Preview the rectangle and count, then apply. The map in an entry also lets you filter the timeline and return to your original view.

An empty search offers two guided tours. Choose **Compare** in an entry, then pick the second item. **Copy link** shares the current view, selected filters, language and entry key. Use **Share comparison** to include both entries. Collections remain private. You can step through results in an entry or choose **Entire interval** to fit both endpoints on the timeline. **View → Save view** adds a named view under **Bookmarks → Collections and views**. Use this panel to switch collections, export the active one as JSON or preview and merge an import. To rename a collection, enter a new name and choose **Rename**. Move checked entries between collections and delete empty collections. You can undo removal of a view for 15 seconds.

**Back up entire library** saves all collections and named views in a local JSON file (version 2). Import previews new names and conflicts. Keep both versions, skip a conflict or merge collections. The importer also accepts one collection (version 1) and older arrays of keys. The backup preserves obsolete views and unknown keys. Import lists unavailable views and skips them. You can export unknown keys or delete them individually. Corrupt storage JSON blocks a full backup. Readable collections can still be exported separately.

The atlas remembers the last collection and offers **View → Continue where you left off**. Saved views and links include the 3D model, camera angle, zoom and label setting. Try searching for `April 12, 1961`, `M31`, `Moons of Jupiter` or `Potassium`. In an event list you can jump to a year, start near the pointer or see the newest entries first. A week view separates ongoing events and possible overlaps with uncertain dates. To visit a year before the common era, select the central date, enter a positive year and choose BCE.

### For lessons

- Use **View → Same date** to carry an interval between Earth and Humanity within their common range. Each section keeps its own topics and map filter. **Return to previous span** restores the destination’s former window. Pick a bar on the overview to see its duration and share of the filtered catalogue, then split it into quarters.
- Search for `1984` to distinguish titles from dates. Enter negative years in the list for BCE dates. On the map, **Find a place** moves the map and keeps the period. Apply the box separately. Expand a group to see nearby locations outside the box.
- Open **Select entries and export CSV** in search or a list. Choose a collection and check the counts of new and existing entries before saving checked rows. CSV includes all matching entries across pages. To share the assignment, choose **View → Copy view link**. It includes the window, language and filters without opening an entry.
- When comparing dates or matching orbits around a common centre, choose **Show both**. Entries with models can open in 3D. Try `HD48915` or `HIP 44248` for stars. Wikipedia link types depend on the language. At the end of a tour, choose **Check answer** or return to an earlier step.
- In Cell, use the trail above the heading to revisit illustrations. Search for `u` for the up quark or `U` for uranium. Bookmark a symbol in either table to return directly to the cell, or use **Go to topic** for an explanation.

### Six ways to explore

- **Battles of 1812.** Find the Battle of Borodino and use the timeline action. Keep only battles and sieges in the filters. Pick Europe on the map, open **Time on the map**, enter 1812 in both fields and press play. Each step is one event. The current marker is gold and the earlier markers fade.
- **Who ruled during the Battle of Poltava?** Open **States and rulers** from its card or from **View** on either timeline. Pick countries and a year. Tap a reign or conflict to browse events throughout that interval. The [historical bands](src/data/reigns.ts) cover 1613–1917.
- **Photographs of galaxies.** Choose **Space → View → Gallery**, then **Galaxies**, **Hubble images** and **RU and EN articles**. Gallery also works with the current window, lists, search results and bookmarks. Long readings have at least 300 characters. Local images are included in a complete offline copy. Selected photographs and historical images from Commons are classified separately.
- **Sirius to Altair.** Open **Space → View → 3D ruler**. Pick A or B and tap a star or look it up by name, HIP or HD. Change viewpoint and drag to rotate. The [separation](src/space/stellar.ts) accounts for both directions in the sky.
- **Cell to proton.** In Cell, tap **Cell to proton** below the illustration. Use the wheel, pinch or slider to continuously change the [field width](docs/micro.md#reading-the-pictures). Tap the inset to return to the previous level. Quarks have a schematic view.
- **Light travel.** Find the first human spaceflight and choose **Light from this event**. Adjust the date or play the expanding sphere. In the other direction, open a nearby star and select **When did the light leave?** to jump to that period in Earth or Humanity.

### Study hub

Open **View → Study hub** for examples, including 1812 on the map, a century of parallel topics and a five-question quiz. The scale bridge connects protons and cells to familiar objects and cosmic distances. A logarithmic overview changes the navigator only. The main ruler remains linear.

In **Bookmarks**, expand the collection controls and the lesson editor. Pick 3–10 steps, add questions and answers and use a full JSON backup to exchange lessons, views and notes. CSV includes notes on the selected objects. Collection links and QR codes carry up to 50 keys without private notes. Recipients preview the merge before importing. You can save the settings of study tools and table cells and share direct links. Version 1 links still work.

Try **Jupiter 1610**, **1812–1815** or **400–300 BCE** in Search. Press **?** for shortcuts. Use **View** to adjust text size, persistent button labels and reduced motion.

## Gallery

Select any screenshot to open the full PNG. [How to reproduce these views](docs/screenshots/README.md#english)

| [Time on the map](docs/screenshots/en/playback.png) | [States and rulers](docs/screenshots/en/parallel.png) | [Galaxy photos](docs/screenshots/en/gallery.png) |
| --- | --- | --- |
| [![Third event in the European selection](docs/screenshots/en/playback.png)](docs/screenshots/en/playback.png) | [![Four monarchies and two wars in 1709](docs/screenshots/en/parallel.png)](docs/screenshots/en/parallel.png) | [![Galaxies with images and both article languages](docs/screenshots/en/gallery.png)](docs/screenshots/en/gallery.png) |
| [3D ruler](docs/screenshots/en/ruler.png) | [Cell to proton](docs/screenshots/en/zoom.png) | [Light travel](docs/screenshots/en/light.png) |
| [![Line from Sirius to Altair](docs/screenshots/en/ruler.png)](docs/screenshots/en/ruler.png) | [![Nucleosome and nanometre scale bar](docs/screenshots/en/zoom.png)](docs/screenshots/en/zoom.png) | [![Light sphere since Gagarin’s flight](docs/screenshots/en/light.png)](docs/screenshots/en/light.png) |

[![The Humanity timeline with a Miocene forest panorama and early ape fossils](docs/screenshots/en/humanity.png)](docs/screenshots/en/humanity.png)

[![Animal cell with labelled organelles and eight chapters](docs/screenshots/en/micro.png)](docs/screenshots/en/micro.png)

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/en/map.png"><img src="docs/screenshots/en/map.png" width="100%" alt="Europe selected on the event map with grouped markers"></a><br>
      <strong>Filter by region</strong><br>Select a marker to browse nearby events. The footer counts events within the rectangle.
    </td>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/en/distances.png"><img src="docs/screenshots/en/distances.png" width="100%" alt="The inner planets with Earth at one astronomical unit from the Sun"></a><br>
      <strong>Inner planets</strong><br>Compare the orbits of Mercury, Venus, Earth and Mars.
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <a href="docs/screenshots/en/jupiter.png"><img src="docs/screenshots/en/jupiter.png" width="100%" alt="Io, Europa, Ganymede and Callisto on the kilometre scale from Jupiter"></a><br>
      <strong>Jupiter’s moons</strong><br>Read the distances from the centre of Jupiter.
    </td>
    <td align="center" valign="top">
      <a href="docs/screenshots/en/oort.png"><img src="docs/screenshots/en/oort.png" width="100%" alt="Oort Cloud with the scale centred on 55,000 astronomical units"></a><br>
      <strong>Oort Cloud</strong><br>Zoom out until the planetary orbits cluster near the Sun.
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <a href="docs/screenshots/en/galaxy.png"><img src="docs/screenshots/en/galaxy.png" width="100%" alt="Three-dimensional Milky Way model with the Sun marked"></a><br>
      <strong>Milky Way in 3D</strong><br>Rotate the stellar disk edge-on and find the Sun.
    </td>
    <td align="center" valign="top">
      <a href="docs/screenshots/en/web.png"><img src="docs/screenshots/en/web.png" width="100%" alt="A spatial model of galactic filaments and voids"></a><br>
      <strong>Cosmic web</strong><br>Switch on the cutaway to look inside the voids.
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <a href="docs/screenshots/en/phone.png"><img src="docs/screenshots/en/phone.png" width="228" alt="Jurassic timeline on a phone with the Triassic extinction and first flowering plants"></a><br>
      <strong>History on a phone</strong><br>Spread two fingers to explore a shorter interval.
    </td>
    <td align="center" valign="top">
      <a href="docs/screenshots/en/bookmarks.png"><img src="docs/screenshots/en/bookmarks.png" width="228" alt="Phone bookmarks showing Ganymede and the observation of Jupiter’s moons on 7 January 1610"></a><br>
      <strong>Bookmarks offline</strong><br>Reopen a moon and its discovery after a reload.
    </td>
  </tr>
</table>

## Requirements

Use a modern browser to [open World Scale](https://worldscale.ru/). No account, location permission or database is required. To run it locally, use Node.js 24.x or ≥26 and npm. Browser tests and screenshot capture also need Chromium.

## Quick start

Run these commands from the repository root.

```sh
npm ci
npm run build
npm run preview
```

Open [Earth](http://127.0.0.1:4173/?lang=en) on the same device. With dependencies and a current build already in place, only the last command is needed. For development, run `npm run dev` and use the address printed by Vite. Development mode skips service worker registration.

**Try the journey from 1610 to Ganymede**

1. Press `/`, search for `Jupiter’s moons` and open the event dated 7 January 1610.
2. Select **Add bookmark**. Under **Explore distances**, select **Ganymede**. The scale centres on its orbit at **1,070,400 km** from Jupiter’s centre.
3. Open Ganymede, check the NASA/JPL image and add a second bookmark. Reload and open **Bookmarks**. Both entries appear together, as in the [phone screenshot](docs/screenshots/en/bookmarks.png).

Direct links also open [Space in English](http://127.0.0.1:4173/?lang=en#distances), [Earth in Russian](http://127.0.0.1:4173/?lang=ru) or [Space in Russian](http://127.0.0.1:4173/?lang=ru#distances). The `lang` parameter takes precedence over the saved choice, then the browser’s preferred languages. The fallback is Russian.

## Offline use

The first launch loads data for the current section. Global search and the library load any remaining indexes as needed. If one fails, you can still search loaded entries and export the local library. Section links are available while starting up. The offline panel shows estimated free space and the remaining download when the browser provides a quota estimate. Tabs share the same download.

For a full copy, open **View → Offline**, check the size, choose **Download for offline use** and wait for **Available offline** before disconnecting. You can pause and resume. Verified files survive an interrupted transfer. The panel verifies file contents and web resource types. It shows progress, the active and waiting versions and a reason if a download fails. **Copy diagnostics** excludes the page URL and your library. Updates reuse validated cached files. If files are missing, reconnect and select **Retry**. Choose **Update now** to save the view and reload open tabs. All five sections, search, the map, readings in both languages and local illustrations are cached. Additional Commons thumbnails and external sources need a connection. While offline, select an external link in the entry text to copy its address. A location map or topic diagram stands in for an unavailable image. Language and bookmarks use the browser’s `localStorage` for this origin.

Choose the core scales and local illustrations alone or add readings in one or both languages. To change packs, remove the offline copy and download the desired pack. Removal keeps your library and language settings.

[Install the PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) from a supporting browser’s menu. On iPhone, choose **Share → Add to Home Screen**. Close all tabs and app windows running the old version to let an update activate.

The installed app and its shortcuts use the manifest language until you select RU or EN manually. This saved choice takes precedence over the shortcut language. An explicit `?lang=` overrides both for that link without changing your preference.

## Checks

| Command | Coverage |
| --- | --- |
| `npm test -- src/language.test.ts` | Run one Vitest file. This example checks translations and shared data. |
| `npm run check:art` | Isolated illustration packer checks with test sheets in `.tmp/`. |
| `npm run check:sources` | Manual network check of JPL orbits, discovery years and NASA periods. Reports retrieval dates and differences for editorial review. Leaves the catalogue unchanged. |
| `npm test` | Run the fast offline tests for scales, catalogues, languages and map geometry. |
| `npm run build` | Run `tsc --noEmit`, build with Vite and generate the offline cache list and licences. The build also runs Oxlint via `npm run lint`. |
| `npm run test:browser` | Run Playwright against an existing build. Leave port 4175 free for its preview server. |
| `npm run test:full` | Run the fast tests, build and run Chromium scenarios covering installation criteria, offline reloads, gestures, filters, bookmarks and navigation between scales. |

If Chromium is missing, run `npm exec -- playwright install chromium`. On Windows you can keep the headless browser in `node_modules` instead of the shared cache. Run the following in PowerShell after `npm ci`. The [Playwright configuration](playwright.config.ts) detects the local copy.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
npm exec -- playwright install chromium --only-shell
```

## Architecture

| Layer | Responsibility |
| --- | --- |
| [App](src/App.tsx) · [Panels](src/Panels.tsx) · [Search](src/search.ts) · [Collections](src/library.tsx) · [Offline](src/offline.tsx) | React manages navigation, filters, search, details and saved entries. [Language](src/language.ts) switches labels and the PWA manifest. |
| [Gallery](src/Gallery.tsx) · [Historical bands](src/Parallel.tsx) · [Zoom](src/MicroZoom.tsx) · [Star tools](src/space/StarLab.tsx) | [Vite](vite.config.ts) builds a separate index for remote images and reading lengths by language. The gallery loads it on demand. Restart the dev server after editing the data blocks. |
| [Earth and Humanity](src/History.tsx) · [Space](src/Solar.tsx) | These views use [scale calculations](src/scale.ts) and [input handling](src/navigation.ts). The [vector map](src/map) loads on demand. |
| [Cell](src/Micro.tsx) · [Tables](src/MicroTables.tsx) | Eight chapters with 61 [topics and sources](src/data/micro.ts). Stable `micro/` keys preserve the topic in bookmarks and links. |
| [Catalogue](src/catalog.ts) · [Index loading](src/data/indexes.ts) · [Data](src/data) | TypeScript joins translations, dates, orbital data and cross-links by stable IDs. |
| [Entry point](src/main.tsx) · [Offline build](scripts/offline.mjs) | Vite packages [local assets](public). The build adds `dist/licenses.txt` and generates `dist/sw.js` from the [worker template](scripts/worker.js). |

## Data and limits

- The [cross section](src/Depth.tsx) includes 31 [landmarks and sources](src/data/depth.ts). Bookmark keys begin with `depth/`. Locations use a filtered [GMT grid](https://www.generic-mapping-tools.org/remote-datasets/earth-relief.html) at 0.25° spacing. The [diagrams](src/Trees.tsx) include 57 life branches and 33 technology nodes. The two languages share the same [data and links](src/data/trees.ts).

- **Cell** opens at the [cell](http://127.0.0.1:4173/?lang=en#micro) or an individual topic such as the [proton](http://127.0.0.1:4173/?lang=en#micro/proton). The sequence follows connections between ideas. Labels give physical dimensions where applicable. Every topic links to both language editions of Wikipedia.
- **Humanity** opens [a timeline with 50030 events in the full reference](http://127.0.0.1:4173/?lang=en#humanity) in 12 eras, from the earliest known apes to the present. The 22376 events shared with Earth use the same bookmark keys in both sections. [Catalogue notes in Russian](docs/history.md#человек) explain selection and dating.
- **Earth** in the full reference covers 23405 events in 52 subcategories from the protoplanetary disk to the device’s local date. Of these, 14630 have map coordinates, 11770 specify a day, 10388 specify a year only, 774 specify a month and 15 have approximate calendar dates. The catalogue includes 380 BCE entries and 218 fossil occurrences dated from individual deposits. [Period boundaries](src/data/periods.ts) follow the [ICS chart, December 2024](https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf). Geological dates are approximate. The map uses local [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) vectors.
- **Space** contains 60010 entries in the full reference including 10 exoplanets, 45432 stars, 8 planets, 5 dwarf planets, 486 moons, 10021 other minor planets, 9 comets, 5 spacecraft and 25 regions. It also covers 3943 galaxies, nebulae, clusters, groups, quasars, filaments, a void and the observable horizon. [Catalogue notes](docs/solar.md) cover sources, selection, precision and the limits of the 3D models. For objects without individual Wikipedia articles, cards link to a list or parent system in the selected language and offer a search by designation.

Horizontal position represents an orbital semi-major axis or a characteristic distance. Spacecraft positions use a fixed date. Icon sizes and vertical offsets are illustrative. The display cannot predict where an object is in the sky. The heliosphere, Oort Cloud and Sun’s gravitational sphere of influence have different physical boundaries.

## Artwork and credits

- [Codex](https://github.com/codex) and [Claude](https://github.com/claude) helped develop this project.
- ImageGen produced 28 panoramas and 87 event illustrations. See the [original prompts](docs/illustrations.md) and [Humanity prompts](docs/humanity-art.md). Landscapes, animals and spacecraft may differ from their real counterparts.
- ImageGen produced 45 [Cell illustrations](public/micro). [Sources and prompts](docs/micro.md) explain the use of symbolic colours and scales.
- The [Humanity index](src/data/humanity.json) uses Wikidata dates and identifiers. The [Russian](public/humanity/ru) and [English](public/humanity/en) cards contain either an abridged Wikipedia introduction with a revision link under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) or a short record based on [Wikidata](https://www.wikidata.org/wiki/Wikidata:RDF) under CC0. Recent centuries have the most records. Check individual dates against the linked sources.
- The [timeline index](src/data/timeline.json) ([catalogue structure](docs/history.md#как-устроен-каталог)) uses [Wikidata](https://www.wikidata.org/) and [Paleobiology Database](https://paleobiodb.org/) occurrence data. Shortened [Russian](public/history/ru) and [English](public/history/en) readings by Wikipedia contributors are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each card links to the revision used. Check the original sources for dating and interpretation.
- Wikimedia Commons images have individual licences. File links, authors and terms appear on the cards and in the [local](src/data/media.json) and [online](public/history/media) image records.
- [23 NASA images and mosaics](docs/photos.md) are stored in [public/photos](public/photos). The cards link to image records and credit their creators.
- [85 Hubble images](public/hubble) from [NASA’s Messier catalog](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/) have individual [credits](src/data/hubble.json). Some images show a detail of the object. Model illustrations are labeled separately.
- The [HYG v4.1](https://github.com/astronexus/HYG-Database) subset by David Nash and [OpenNGC](https://github.com/mattiaverga/OpenNGC) subset by Mattia Verga are adapted through field selection, rounding and coordinate conversion under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Planet and star field textures by INOVE come from [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The renderer projects maps onto spheres and adds lighting, Saturn’s rings and Earth’s clouds. Some maps are schematic. Normal builds use [bundled renders](public/planets). Only run `npm run art:planets` to regenerate them. Missing textures are downloaded.
- The Onest font, Lucide icons, React and supporting libraries ship locally with licence notices in `dist/licenses.txt`.

## Documentation

- [Earth and Humanity](docs/history.md) and [Space](docs/solar.md) explain dating, coordinates, orbital units and sources in Russian.
- [Static hosting and rollback](docs/hosting.md#english) covers HTTPS, caching and update checks.
- [Screenshot guide](docs/screenshots/README.md#english) reproduces the English and Russian galleries.
- [Agent guide](AGENTS.md) and [project rules](CLAUDE.md) describe the editing and verification workflow in Russian.
