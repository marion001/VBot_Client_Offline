# VBot Echo Dot · 31/12/2026

## Amazon Echo 2

VBot Client ran reliably during hands-on tests on Amazon Echo 2 (`radar_puffin`) with Gamer92000 OTA `2026.12.28.012431`. Tests covered server connectivity, conversation, volume, music and Multiroom reception.

Upgrade for an existing Q4 radar_puffin installation with Gamer92000 echo-dot-assist (tested 2026.12.28.012431). Not a factory installer. See README.md for Vietnamese.

## Upgrade
Open port 8081 → Device → Gamer92000 compatibility. Check services and download the configuration. Stop playback, leave the room, select VBot mode and authorize Debug access. Extract the archive. Use Python 3.10+, Android platform-tools, and PyNaCl. Replace SERIAL with the adb devices identifier and IP with the Echo address.

    python scripts/upgrade_rooms.py SERIAL
    python scripts/upgrade_rooms.py SERIAL --apply


Only known Q4 bridge, web and lan builds are upgraded. The application embeds the UI. Separate UI updates are optional and require an enrolled PC and Node.js. For UI rollback run python scripts/update_ui.py --host IP --rollback. For native recovery copy the saved executables back from the printed rollback-rooms directory over ADB, preserve executable permissions and restart the speaker.

## Button states
Choose General and assign gestures. Select individual states to override, then save once. Inherit uses General. Default keeps the native function. State is sampled on the first press. Hardware actions still run. Avoid duplicate track changes when native multi-press is enabled.

## Verify
- An accepted play request skips the immediate follow-up. Wake Echo again for another request. The log shows the title after the first audio frame is sent to Wyoming.
- Import the backup in Device, review the server in Controls and save. Only mode, client name, socket, conversation, recording, retry, reply volume and MP3 settings are included.
- Test per-source search history, shuffle, repeat and queue on a compatible server.
- Enable room reception and add Echo from the coordinator. Green progress is read-only in a room. Start at 0 dB and 0 ms. Positive output offset advances playback.
- Wake during playback, pause locally and resume at the live room position. Check other speakers and LED after conversation.
- Monitor late and missing frames. Buffer depth is not acoustic skew. Check both WebSocket and room membership after a server restart. Rejoin if the coordinator resets to LOCAL.
## First installation on Gamer92000

Only for radar_puffin running echo-dot-assist 2026.12.28.012431. Extract the package and use Python 3.10+, PyNaCl and owner-authorized ADB. Replace SERIAL with the identifier from adb devices.

    python scripts/install_echo.py SERIAL
    python scripts/install_echo.py SERIAL --apply

The first command checks compatibility. The second prompts for a new password and refuses existing installations. Keep the printed backup path for hassmic.conf. Restart the satellite after success and open port 8081. Gamer92000 remains the default. On failure inspect the staging directory and restore the original configuration from that backup before restarting. Fresh installation has not been tested on a blank device.

## Playback and controls

Eight states inherit or override twelve gestures each. Avoid assigning double or triple taps in both native and VBot controls. Hardware mic mute takes precedence. Compatible servers expose mic and conversation controls after Echo reports them.

Valid online MP3 files below 8 MiB support seeking once fully buffered in RAM. Live streams do not. Multiroom conceals isolated 5 ms gaps and can rejoin the same sender and stream within 90 seconds of the last packet unless explicitly stopped.
