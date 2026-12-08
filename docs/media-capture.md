# Capturing project media

## Replace or record a demo GIF on Windows

The repository includes a generated mock-data preview at `assets/demo.gif`.
To replace it with an actual screen recording:

1. Install and open [ScreenToGif](https://www.screentogif.com/).
2. Start the Nodal dashboard locally with `npm run dev`, or open the live demo.
3. In ScreenToGif, choose **Recorder**, frame the dashboard, and record a clear
   5–10 second sequence. Show a scan and the resulting inventory or alert change.
4. Stop the recording, remove idle frames, and crop unnecessary screen areas.
5. In the editor, choose **Save as → GIF**. Reduce dimensions/frame rate or
   color count if needed so the final file is under 5 MB.
6. Save it as `assets/demo.gif` and preview it before committing.

README Markdown:

```markdown
![Nodal dashboard demo](assets/demo.gif)
```

## Photograph a wiring setup

The ESP32/M6E Nano sketch is a starter and has not been hardware-tested. Once a
prototype has been assembled against the exact reader's datasheet:

1. Place the board, reader, antenna, power supply, and tags on a clean,
   non-reflective surface. Keep model labels and connections visible.
2. Use bright, even light, avoid flash glare, and photograph from above at a
   slight angle. Focus on the wiring and keep unrelated screens or personal
   information out of frame.
3. Do not photograph real tag IDs, credentials, Wi-Fi details, or private
   inventory records. Use a synthetic test tag.
4. Crop and resize the photo, then export JPEG at roughly 80% quality. Aim for
   less than 1 MB while keeping labels legible.
5. Save as `hardware/wiring-photo.jpg`. Add a caption naming the exact
   hardware tested.

README Markdown:

```markdown
![Nodal RFID wiring prototype](hardware/wiring-photo.jpg)
*Tested with [exact board] and [exact reader module].*
```
