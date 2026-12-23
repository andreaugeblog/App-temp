# Registro Mensual

Web app in Spanish (the user writes in Italian; the app text stays Spanish).

- Source: `registro/index.html` (also published as a claude.ai artifact).
- Installable build: `docs/`, generated with `python3 tools/build_pwa.py` and served by GitHub Pages
  from branch `ccr-64117285-gwxcjw`, folder `/docs`.

## Rule: every version must keep the data of the previous one

People update the installed app without exporting first, so a new version must never lose or
scramble what an older version saved (localStorage on the phone, the db on claude.ai, and files
made with Exportar).

- Never rename or drop a stored key. When the data shape changes, read the old shape and convert
  it forward (see `fixedCells()`, `rows3()` with `leg`, `withBuiltIn()`, `startDay()`).
- New fields need a default for data that does not have them yet.
- Importar must still accept files exported by older versions.
- The app keeps a copy of all stored data from before an update under
  `registro-mensile-v1:backup`; bump `APP_VERSION` in the boot code when the data shape changes.
- Before publishing, run the upgrade test against at least the previous published commit:
  `node tools/compat_test.js <previous-commit>` (playwright; must print `OK`).

# Il mio supermercato (game)

Separate from Registro Mensual: a 3D supermarket management game in `supermercato/`, texts in Italian,
plain scripts with no build step. Also published as a claude.ai artifact from the same files.

- `js/data.js` catalogue, land and balance, `js/sim.js` simulation (no DOM), `js/art.js` 2D drawings for menus and textures,
  `js/models.js` 3D shapes, `js/world.js` scene and camera (three.js r149 in `lib/`), `js/ui.js` panels, input, saves.
- The shop floor is `S.map` (rows of "0"/"1"), the warehouse width is `S.ww`, land bought is `S.lots`; `areaPlan()` checks and prices building work.
- Test: `node supermercato/test/sim_test.js` must print `OK`.
- Saves live in localStorage `supermercato:v1` (and in the artifact's private db). New versions must open old saves:
  add missing fields in `migrate()`, never rename product ids or stored keys, and keep `test/salvataggio_v1.json` and
  `test/salvataggi_v1_livelli.json` (rectangular shops of the 2D version) as they are.
