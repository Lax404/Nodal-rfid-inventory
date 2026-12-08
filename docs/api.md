# API status

Version 1.0.0 does not implement a server or HTTP API. The React app simulates
reader events in browser memory and persists dashboard state in `localStorage`.
The standalone page also runs entirely in the browser.

The starter ESP32 firmware writes JSON lines to USB serial, with a monotonic
`observedAtMs` value. No process currently forwards those lines to the
dashboard. A future adapter should add a server timestamp and map the serial
record to the API contract below.

## Future integration boundary

A future reader adapter could send normalized, synthetic-safe event records to
a backend. A possible shape (illustrative only; not an implemented endpoint):

```json
{
  "readerId": "reader-demo-01",
  "tagId": "SYNTHETIC-EPC-0001",
  "zone": "Warehouse A",
  "observedAt": "2026-01-01T12:00:00Z",
  "rssiDbm": -48
}
```

Before implementing an API, define authentication, replay/idempotency,
identifier privacy, event validation, retention, and error behavior. Do not
send production tag identifiers to a public demo endpoint.
