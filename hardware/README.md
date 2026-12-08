# Hardware prototype notes

The web dashboard still uses simulated scans. A starter firmware sketch now
targets the ESP32 DevKit and ThingMagic M6E Nano over UART; it has not yet been
tested on physical hardware and does not send data to the dashboard. See
[firmware setup and exact connections](../firmware/README.md).

![Isometric ESP32 and M6E Nano connection layout](connection-layout.svg)

## Selected starter hardware

The selected code target is an ESP32 DevKit (ESP32-WROOM-32) with a ThingMagic
M6E Nano UHF reader and its UART carrier/breakout. SparkFun SEN-14066 is a
known breakout but is marked retired; verify availability before buying.
Arbitrary UHF readers are not protocol-compatible with this firmware.

Use passive UHF EPC Gen2 tags matching the lawful reader region, a regulated
5 V / 2 A reader supply, USB power for the ESP32, and jumper wires. The onboard
antenna is enough for initial short-range tests; an external antenna is
optional and requires compatible connectors and regulatory review.

## UART/power connection summary

| Reader breakout | ESP32 DevKit | Important limitation |
|---|---|---|
| UART TX | GPIO 16 / RX2 | Cross TX/RX; confirm the breakout labels |
| UART RX | GPIO 17 / TX2 | ESP32 GPIO is not 5 V tolerant |
| GND | GND | Tie reader supply ground and ESP32 ground together |
| Rated 5 V input | Separate regulated 5 V / 2 A supply | Never use ESP32 3.3 V to power the reader |

Verify UART logic voltage and the exact power input on the carrier's datasheet
before connecting. The starter firmware selects India region and low read
power; edit the region constant for the legal location and model.

## Photo

When a real, tested prototype exists, follow [the photo instructions](../docs/media-capture.md)
and save a clean, synthetic-data-only photo as `hardware/wiring-photo.jpg`.
