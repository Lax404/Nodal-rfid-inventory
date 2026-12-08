# ESP32 UHF reader firmware

This starter sketch targets a specific UHF EPC Gen2 reader so its serial
protocol is not guesswork:

- ESP32 DevKit (ESP32-WROOM-32) using its `Serial2` UART
- ThingMagic M6E Nano on a UART breakout, such as SparkFun SEN-14066
- SparkFun's `SparkFun Simultaneous RFID Tag Reader Library`

**Availability note:** SparkFun lists the SEN-14066 board as retired. Check
availability before buying. The sketch is not drop-in compatible with an
arbitrary UHF UART reader; another reader may use a different command protocol.
References: [SparkFun library and examples](https://github.com/sparkfun/SparkFun_Simultaneous_RFID_Tag_Reader_Library),
[M6E Nano hookup guide](https://learn.sparkfun.com/tutorials/simultaneous-rfid-tag-reader-hookup-guide),
and [SEN-14066 product status](https://www.sparkfun.com/products/14066).

The sketch emits one JSON line per EPC at most every 3 seconds, for example:

```json
{"readerId":"RDR-01","tagId":"E2000017221101441890ABCD","zone":"Warehouse A","rssiDbm":-48,"observedAtMs":123456}
```

Lines beginning with `#` are diagnostic messages. This firmware currently
outputs to the USB serial monitor only; it does not connect to the web
dashboard or send data over Wi-Fi.

## Parts

- ESP32 DevKit board and a USB data cable
- M6E Nano UHF reader breakout with an onboard antenna, or its compatible
  ThingMagic M6E Nano module and a suitable carrier
- Passive UHF EPC Gen2 tags that support the reader's configured region
- Regulated 5 V, 2 A supply for the RFID breakout
- Jumper wires and headers for the UART connections
- Optional antenna only if supported by the exact reader/carrier and local RF
  regulations

The ESP32, tags, supply, and wiring are roughly **$16–42 USD**, excluding the
reader, shipping, and taxes. The reader is discontinued and its current
availability/price varies, so a total estimate would be misleading.

The reader is a high-current RF device. Do not power it from the ESP32 3.3 V
pin. Start at the sketch's low 5 dBm setting, keep the supplied antenna
connected, and follow the reader's thermal, RF-exposure, and local-frequency
rules.

## Wiring

Use the reader breakout's UART pins (check its silkscreen/datasheet) and
provide a common ground:

| Reader breakout | ESP32 DevKit | Notes |
|---|---|---|
| UART TX | GPIO 16 / RX2 | Reader-to-controller data |
| UART RX | GPIO 17 / TX2 | Controller-to-reader data |
| GND | GND | Shared signal reference |
| 5 V supply input | Separate regulated 5 V, 2 A source | Do not use the 3.3 V pin; follow the breakout's power-input label |

Power the ESP32 from USB. Tie the reader supply ground to ESP32 ground. Verify
the UART logic voltage before connecting: ESP32 GPIO is **not 5 V tolerant**;
use a suitable level shifter if the reader's UART TX can output 5 V. Do not
connect the reader's 5 V power pin to ESP32 GPIO.

The selected region defaults to `REGION_INDIA` in the sketch. Change it to the
reader's supported region that is legal where the device will operate. Do not
increase RF power or install a higher-gain external antenna without confirming
the reader datasheet and local regulations.

## Install, flash, and test

1. Install Arduino IDE 2 and the Espressif ESP32 board package.
2. In **Library Manager**, install **SparkFun Simultaneous RFID Tag Reader
   Library** by SparkFun.
3. Open `esp32-m6e-nano/esp32-m6e-nano.ino`, choose the matching ESP32 board
   and COM port, and upload.
4. Open Serial Monitor at **115200 baud**. You should see `# Reader ready`.
   Present an EPC Gen2 tag and look for a JSON event line.
5. Keep real EPC values out of screenshots, issue reports, and public test logs.

If the reader does not respond, power off first, verify RX/TX are crossed, check
the reader's logic voltage and external power, confirm its UART baud, antenna
connection, and region. Do not leave continuous full-power scans unattended.
