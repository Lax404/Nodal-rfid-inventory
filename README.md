<p align="center">
  <img src="assets/logo.svg" alt="Nodal RFID Inventory" width="520">
</p>

<h1 align="center">Nodal RFID Inventory</h1>

<p align="center"><strong>Every tagged asset. One quieter, clearer picture.</strong></p>

<p align="center">
  <a href="https://github.com/Lax404/nodal-rfid-inventory/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-6f7d5d.svg"></a>
  <img alt="React and TypeScript" src="https://img.shields.io/badge/React-TypeScript-5b8fa8.svg">
  <img alt="Demo status" src="https://img.shields.io/badge/status-simulation--first-d28c58.svg">
  <a href="https://github.com/Lax404/nodal-rfid-inventory/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/Lax404/nodal-rfid-inventory?style=social"></a>
</p>

> **Scope:** The dashboard and standalone page use mock RFID events and browser storage. A starter ESP32 sketch is provided for one specific UHF reader, but it has not been hardware-tested or connected to the dashboard. There is no backend or database yet.

## Try the live demo

[![Open the Nodal live demo](https://img.shields.io/badge/TRY%20THE%20LIVE%20DEMO-Open%20Nodal-242a20?style=for-the-badge)](https://lax404.github.io/nodal-rfid-inventory/)

The live site is the React dashboard. There is also a self-contained HTML demo at [`demo/index.html`](demo/index.html) that runs without installing dependencies.

## What it does

| | Capability | Current behavior |
|---|---|---|
| 📦 | Inventory | Browse, create, edit, delete, and export mock assets |
| 📡 | Reader mesh | Simulate scans, pause/resume sweeps, and adjust mock reader settings |
| 🚨 | Low-stock & missing alerts | Highlight mock assets below their threshold or not recently seen |
| 📊 | Stock chart | See on-hand units by item and watch the chart update with demo scans |
| 🧾 | Audit & history | Reconcile seeded assets and inspect generated event history |
| 💾 | Local persistence | Save dashboard changes in the current browser with `localStorage` |
| 🧭 | Warehouse view | Explore a visual overview and zone-level inventory |

## Demo GIF

![Nodal dashboard demo](assets/demo.gif)

This short animation is a mock-data preview, not a screen recording from a physical reader. To replace it with a real screen capture, see [Capturing project media](docs/media-capture.md).

## Hardware photo

No physical wiring photo is available yet. After you assemble and verify the prototype, save a photo as `hardware/wiring-photo.jpg`. The current wiring is an implementation guide for the selected module, not a claim that the hardware has been tested. Add:

```markdown
![Nodal RFID wiring prototype](hardware/wiring-photo.jpg)
*Proposed reader prototype — replace this caption with the exact board and reader model after testing.*
```

The isometric connection layout below shows the starter pin mapping. It is an
illustration, not a photograph of tested hardware.

![Isometric ESP32 and M6E Nano connection layout](hardware/connection-layout.svg)

## How it works

The solid path is what the current UI simulates. Dashed boxes are future integration points.

1. **Browser demo:** choose a sample item and receive or dispatch a unit. The
   inventory table, stock chart, low-stock alert, and recent-event list update;
   the browser saves this demo state locally.
2. **Hardware starter:** a passive UHF EPC Gen2 tag reflects the reader's RF
   signal. The M6E Nano decodes its EPC and reports it over UART. The ESP32
   sketch filters duplicate reports for three seconds and prints a JSON line
   over USB serial.
3. **Not connected yet:** a future backend/serial bridge must ingest those
   lines before physical scans can update the web dashboard. Do not treat the
   current UI's simulated scan as a physical read.

```mermaid
flowchart LR
  A[Mock RFID tag event] --> B[Simulated reader sweep]
  B --> C[React inventory state]
  C --> D[Browser localStorage]
  C --> E[Dashboard, alerts and history]
  F[Physical EPC Gen2 tag] -. planned .-> G[UHF reader and adapter]
  G -. planned .-> H[Backend service]
  H -. planned .-> I[(Database)]
  I -. planned .-> E
```

## Quick start

Requires Node.js 20+ and npm.

1. Clone the repository:
   ```powershell
   git clone https://github.com/Lax404/nodal-rfid-inventory.git
   cd nodal-rfid-inventory
   ```
2. Install dependencies:
   ```powershell
   npm ci
   ```
3. Start the dashboard:
   ```powershell
   npm run dev
   ```
   Open the local URL Vite prints. To run only the no-build demo, open `demo/index.html` in a browser.

## Repository map

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/pages.yml
│   └── pull_request_template.md
├── assets/                 # Logo and generated demo GIF
├── demo/index.html         # Single-file interactive simulation
├── docs/                   # Architecture, setup, API, and media guidance
├── firmware/               # ESP32/M6E Nano starter sketch and instructions
├── hardware/               # Wiring notes and future photos
├── src/                    # React dashboard, state, and mock data
├── .env.example
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json
└── README.md
```

## Setup, wiring, API and FAQ

<details>
<summary>Setup and local development</summary>

See [the setup guide](docs/setup.md). This project currently needs only Node.js/npm. `.env.example` is reserved for a future API connection and is not read by this simulator.

</details>

<details>
<summary>Hardware requirements and wiring (starter code, not yet tested on hardware)</summary>

The firmware starter targets an **ESP32 DevKit + ThingMagic M6E Nano UHF reader** using the SparkFun reader library. The SparkFun SEN-14066 breakout is retired, so check availability first. This sketch is not compatible with an arbitrary UHF module.

| Required component | Qty. | Notes |
|---|---:|---:|
| ESP32 DevKit (ESP32-WROOM-32) | 1 | USB data cable for flashing |
| ThingMagic M6E Nano UART reader breakout | 1 | SparkFun SEN-14066 is retired; source a compatible M6E Nano carrier |
| Passive UHF EPC Gen2 tags | 1+ | Must match the module's region/frequency |
| Regulated 5 V, 2 A reader supply | 1 | Power the reader separately from ESP32 3.3 V |
| Jumper wires / headers | 3+ | UART TX/RX crossed; common GND |
| SparkFun reader Arduino library | 1 | Install with Arduino IDE Library Manager |

Allow roughly **$16–42 USD** for the ESP32, tags, power supply, and wiring,
excluding the reader, shipping, and taxes. The reader board is retired, so its
availability and price vary; see the [hardware setup](firmware/README.md)
before purchasing.

The reader is the major cost and its board is discontinued, so a current total estimate would be misleading. The onboard antenna is sufficient for a short-range bench test. Do not use an RC522: it is 13.56 MHz and cannot read UHF EPC Gen2 tags.

See [hardware wiring and firmware setup](firmware/README.md) for the ESP32 GPIO mapping, power/logic cautions, and upload steps. Set the reader region to the legal operating region before enabling RF.

</details>

<details>
<summary>API</summary>

There is no backend or HTTP API in version 1.0.0. The firmware currently emits JSONL to USB serial; it does not update the dashboard. The current UI state is generated in `src/seed.ts` and maintained by `src/state/useInventory.ts`; the standalone HTML demo has its own inline mock data. See [API status](docs/api.md) for the proposed future boundary.

</details>

<details>
<summary>FAQ</summary>

**Does the web dashboard connect to a real RFID reader?** Not yet. The starter ESP32 sketch can emit tag reads as JSON lines over USB serial, but a backend bridge and dashboard integration are still roadmap work.

**Where is my dashboard data stored?** The React app stores edits in the current browser's `localStorage`. Reset the demo from the sidebar to restore the seed data. The standalone demo also uses browser-local storage.

**Is a database required?** No database is included or required for the current simulator.

**Can I use a real tag UID in an issue or screenshot?** Avoid publishing real identifiers or operational data. Use synthetic values in public examples.

</details>

## Roadmap

- [x] Build an interactive dashboard simulation with mock inventory and reader events
- [x] Add a standalone no-backend HTML demo
- [x] Configure GitHub Pages deployment through Actions
- [ ] Test the ESP32/M6E Nano starter on real hardware and verify the local RF region
- [ ] Implement and document a hardware-to-service adapter
- [ ] Add a backend API and persistent database
- [ ] Add integration tests using synthetic tag identifiers

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and keep simulated or proposed features clearly labeled.

## License

Released under the [MIT License](LICENSE).

## Author

Made by [Lax404](https://github.com/Lax404). If this project is useful, consider [starring the repository](https://github.com/Lax404/nodal-rfid-inventory/stargazers).

For GIF and wiring-photo capture instructions, see [docs/media-capture.md](docs/media-capture.md). For publishing and repository settings, see [docs/setup.md](docs/setup.md).
