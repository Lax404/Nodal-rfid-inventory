#include <Arduino.h>
#include <string.h>
#include "SparkFun_UHF_RFID_Reader.h"

namespace {
constexpr int RFID_RX_PIN = 16;  // ESP32 RX2 <- reader TX
constexpr int RFID_TX_PIN = 17;  // ESP32 TX2 -> reader RX
constexpr uint32_t RFID_BAUD = 115200;
constexpr uint32_t REPORT_INTERVAL_MS = 3000;
constexpr size_t MAX_EPC_BYTES = 32;
constexpr size_t RECENT_TAG_CAPACITY = 64;

// Change these to match the reader's installation.
constexpr uint8_t RFID_REGION = REGION_INDIA;
constexpr char READER_ID[] = "RDR-01";
constexpr char READER_ZONE[] = "Warehouse A";

HardwareSerial& rfidSerial = Serial2;
RFID rfidModule;

struct RecentTag {
  char epc[MAX_EPC_BYTES * 2 + 1] = {};
  uint32_t lastReportedAt = 0;
};

RecentTag recentTags[RECENT_TAG_CAPACITY];
size_t nextRecentTag = 0;

void beginRfidSerial(uint32_t baud) {
  rfidSerial.begin(baud, SERIAL_8N1, RFID_RX_PIN, RFID_TX_PIN);
}

bool setupRfidModule() {
  rfidModule.begin(rfidSerial, ThingMagic_M6E_NANO);
  beginRfidSerial(RFID_BAUD);
  delay(100);

  while (rfidSerial.available() > 0) {
    rfidSerial.read();
  }

  rfidModule.getVersion();
  if (rfidModule.msg[0] == ERROR_WRONG_OPCODE_RESPONSE) {
    rfidModule.stopReading();
    delay(1500);
  } else {
    beginRfidSerial(115200);
    rfidModule.setBaud(RFID_BAUD);
    beginRfidSerial(RFID_BAUD);
    delay(250);
  }

  rfidModule.getVersion();
  if (rfidModule.msg[0] != ALL_GOOD) {
    return false;
  }

  rfidModule.setRegion(RFID_REGION);
  rfidModule.setTagProtocol();
  rfidModule.setAntennaPort();
  rfidModule.setReadPower(500);  // 5.00 dBm; start low while testing.
  return true;
}

void formatEpc(const uint8_t* bytes, uint8_t length, char* output) {
  static constexpr char HEX[] = "0123456789ABCDEF";
  for (uint8_t index = 0; index < length; ++index) {
    output[index * 2] = HEX[bytes[index] >> 4];
    output[index * 2 + 1] = HEX[bytes[index] & 0x0F];
  }
  output[length * 2] = '\0';
}

bool shouldReport(const char* epc, uint32_t now) {
  for (RecentTag& tag : recentTags) {
    if (tag.epc[0] != '\0' && strcmp(tag.epc, epc) == 0) {
      if (static_cast<uint32_t>(now - tag.lastReportedAt) < REPORT_INTERVAL_MS) {
        return false;
      }
      tag.lastReportedAt = now;
      return true;
    }
  }

  RecentTag& slot = recentTags[nextRecentTag];
  strncpy(slot.epc, epc, sizeof(slot.epc) - 1);
  slot.epc[sizeof(slot.epc) - 1] = '\0';
  slot.lastReportedAt = now;
  nextRecentTag = (nextRecentTag + 1) % RECENT_TAG_CAPACITY;
  return true;
}

void reportTag() {
  const uint8_t epcLength = rfidModule.getTagEPCBytes();
  if (epcLength == 0 || epcLength > MAX_EPC_BYTES ||
      static_cast<size_t>(31 + epcLength) > MAX_MSG_SIZE) {
    Serial.println(F("# Ignored tag with unsupported EPC length"));
    return;
  }

  char epc[MAX_EPC_BYTES * 2 + 1];
  formatEpc(&rfidModule.msg[31], epcLength, epc);
  const uint32_t now = millis();
  if (!shouldReport(epc, now)) {
    return;
  }

  Serial.printf(
      "{\"readerId\":\"%s\",\"tagId\":\"%s\",\"zone\":\"%s\","
      "\"rssiDbm\":%d,\"observedAtMs\":%lu}\n",
      READER_ID, epc, READER_ZONE, rfidModule.getTagRSSI(),
      static_cast<unsigned long>(now));
}
}  // namespace

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println(F("# Nodal M6E Nano reader booting"));

  if (!setupRfidModule()) {
    Serial.println(F("# Reader did not respond; check UART, power, and region"));
    while (true) {
      delay(1000);
    }
  }

  rfidModule.startReading();
  Serial.println(F("# Reader ready; JSONL tag events follow"));
}

void loop() {
  if (!rfidModule.check()) {
    return;
  }

  const uint8_t response = rfidModule.parseResponse();
  if (response == RESPONSE_IS_TAGFOUND) {
    reportTag();
  } else if (response == ERROR_CORRUPT_RESPONSE) {
    Serial.println(F("# Reader returned a corrupt response"));
  } else if (response == RESPONSE_IS_HIGHRETURNLOSS) {
    Serial.println(F("# High antenna return loss; check antenna connection"));
  }
}
