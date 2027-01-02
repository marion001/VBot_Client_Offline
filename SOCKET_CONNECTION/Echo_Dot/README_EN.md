# VBot Echo Dot · 02/01/2027-16

> [!IMPORTANT]
> If upgrading from Build 18 or earlier, download the latest installer from [GitHub](https://github.com/marion001/VBot_Client_Offline/tree/main/SOCKET_CONNECTION/Echo_Dot) and run **`Install_VBot_Echo.bat`** once via ADB to complete Bluetooth setup, even after a WebUI update.

## Build 41

The API and MQTT report the speaker room. Multiroom supports browser-saved groups and individual speaker volume and delay. The WebUI adds resource charts, diagnostic reports and a mini player.

## Build 40

Set Speaker room under Control to a Home Assistant area. Leave blank to use the server room. Requires server support for client_room.

## Build 39

Reclaim disconnected SSE clients on page reload while retaining the eight-client limit.

## Build 38

Fix Bluetooth controls after local playback, sleep timer and volume reporting. Include WiFi Manager state in backups.

## Build 37 · Birthday and memorial reminders

Under **Skill → Family reminders**, select one or more offsets of 1, 3 or 7 days before a birthday or memorial. Enable and save. The event-day reminder remains active. All reminders use the same Skill time. Leave year blank for annual recurrence. Existing events remain unchanged. Requires Google Cloud TTS and an idle speaker in VBot mode. Alarms take priority.

## Build 36 · Hourly chime

Under **Skill → Hourly chime**, choose hours, weekdays and speech or a local ringtone, then save. Off by default. Both endpoints are included. Overnight windows use the actual weekday of each hour. Alarms take priority. Skips when busy or in Do Not Disturb.

The default Phicomm R1 chime plays offline. Enable and save weather to see it in the header. Skill supports 60 lunar or solar reminders with Google Cloud TTS. Leave year empty for annual reminders. Alarms take priority over reminders, then hourly chimes.

## Build 35 · Skill

Open **Skill** to set a fixed UTC offset, browse the offline Vietnamese lunar calendar, speak the time using Google Cloud TTS or check weather by place or coordinates via Open-Meteo. The offset affects the clock and 16 schedules only. It does not adjust automatically for daylight saving. The original schedule is in slot 01. Select a slot, enable it, choose time, days and source, then save. For offline alarms, upload a ringtone to the local library and keep the file there. Playback runs once at the current volume when idle in VBot mode. Overlapping schedules are rejected.

## Build 34 · Music and announcement schedule

From Build 35 onward, use **Skill → Alarms · Music and announcements** for up to 16 schedules in the Skill time zone.

Runs in VBot mode at the current volume with the browser closed. Busy speakers skip the occurrence. Announcements require Google Cloud TTS. Radio requires a direct HTTPS MP3 stream. Playlists require VBot Server and only YouTube, Zing or server library tracks. Select the playlist again and save after renaming it.

## Build 33 · VBot audio

Open **Music, Bluetooth, AirPlay, EQ** and select **VBot Equalizer**. Default bypasses processing. Bass Boost adds up to 6 dB around 75 Hz and Loudness adds up to 6 dB of gain. Effect mix ranges from dry at 0% to fully processed at 100%. Reduce preamp gain if needed.

Slider changes apply automatically. Save up to 15 named presets including all six bands, preamp and three effects. Use Overwrite to replace a saved curve. Home Assistant custom component 1.31.0 supports these controls over MQTT.

EQ applies to PCM routed through VBot. AirPlay 2 plays through the separate Gamer92000 plugin stream.

## Build 29 · Multiroom, wake events and monitoring

- If mDNS finds no receiver, Echo queries the local VBot Server on HTTP port 5002. The server must return receiver IPv4 addresses. For older servers or APIs requiring authentication, add receivers by IP.
- VBot Ultimate Card 1.27.0 displays receivers and group status over MQTT.
- Wake events include the trigger source. For slow music interruption, optionally enable **Requests and wake words in detail** (`log_requests`) in Gamer92000. This adds diagnostic events. VBot leaves the setting unchanged. Keep `log_words` off.
- Echo monitors LAN and WebUI responsiveness and reports sustained CPU or memory pressure.

## Build 28 · Add a Multiroom receiver by IP

Enable Multiroom reception on the target speaker. If mDNS discovery misses it, open Multiroom, enter its IPv4 address on the same subnet, select **Add by IP**, then **Send to selected speakers** to save the group. Wait until ready and start a new track.

Echo checks selected addresses missing from mDNS over TCP 9850 and retries after 15 seconds. See **Logs → Multiroom**. Devices must be allowed to communicate on the LAN.

## Build 26 · Bluetooth and Google STT logs

- In Music, open Bluetooth, select a connected device and choose **Learn**. Press an AVRCP button within 20 seconds, enter the **Button name**, select an action and save.
- Choose **Relearn** to move a saved name and action to another button on the same device. Confirm with **Save**. Existing assignments cannot be overwritten by relearning.
- Check **Logs → Google STT** for HTTP errors from Google REST. For `403 BILLING_DISABLED`, enable billing on the Google Cloud project and retry after a few minutes.
- Multiroom retries mDNS queries and requests direct replies. If no devices appear, check the local subnet, guest network, wireless isolation and UDP multicast on port 5353. If only VBot appears, enable Multiroom reception on the destination.
- Fixed Windows installer recognition of older signed releases including Build 25.
- YouTube and Zing MP3 results no longer offer the Local file button or use previous file mappings. Local playback remains available.

- Wait four seconds after scanning and open **Logs → mDNS**. Entries include LAN IPs, fresh (`live`) and cached services. `dns_responses` counts all mDNS responses. `live_services` counts fresh VBot services only.

## Build 25 · Music controls on Echo

- Adjust **Speaker volume** below the playback buttons. The Controls tab shows the same level.
- Change **Load the full track before playing** and wait for **Saved on Echo**. The speaker keeps this preference across restarts. Keep the page open during transfer and queue playback in this mode.
- Experimental **HTTP Range** seeking is off by default. The switch appears for eligible MP3 files under 8 MiB with fixed-size frames when the server advertises byte ranges and a strong ETag. Enable it to seek beyond the yellow bar. If the server declines, seek within the yellow bar.

## Build 24 · Seeking and direct playback

- In VBot mode, local tracks keep playing while Echo reconnects to VBot Server.
- Choose **Direct MP3 link** and enter the public HTTPS URL of an MP3 file you have permission to play.
- Green shows playback progress. Yellow shows buffered audio. Dragging beyond yellow seeks to the end of the buffer on release.
- YouTube, Zing MP3 and the server library still require VBot Server. Select **Load the full track before playing** to seek anywhere after loading. Keep the page open during transfer and for queue playback in this mode.

## Build 23 · Bluetooth volume sync

Open **Music, Bluetooth, AirPlay → Bluetooth**. Lower the volume on both devices before enabling **Bluetooth volume sync (AVRCP)**. Phones supporting AVRCP absolute volume can share the Echo volume level. The setting persists across restarts.

The switch defaults to off for separate volume controls. Both modes use SBC.

## Build 22 · Echo model detection

The page heading, browser tab and device panel use the model reported by VBot_Client_Info. Unknown models display **Amazon Echo**. Model detection does not establish hardware compatibility.

## Build 21 · External Bluetooth speaker

In VBot mode, put the speaker in pairing mode. Open **Music, Bluetooth, AirPlay → Bluetooth**, scan and connect to the selected speaker. Use the output selector below the playback controls to switch between Echo and the speaker. Phone audio can pass through Echo to the speaker. **Start at low volume** because the trial volume cap has been removed. AirPlay 2 stays on Echo.

## Build 20 · Bluetooth preferences

Automatic reconnect to the last device defaults to off. Visibility while disconnected defaults to on. Pair temporarily makes a hidden speaker visible for two minutes. Connected devices appear in green in the pairing history.

## Build 19 · Bluetooth receiver on Amazon Echo 2

Keep Install_VBot_Echo.bat, VBot_Echo_Dot.zip and SHA256SUMS together on Windows. Stop playback and leave Multiroom. Open Gamer92000 on port 28931, enable Debug access under System, press the action button and run the BAT with the speaker IP. Save the backup path, restart the speaker and turn off debugging.

On port 8081 choose VBot mode, configure the server and Client name, then open **Music, Bluetooth, AirPlay** → Bluetooth → Pair for 2 minutes. Select the Client name or VBot Assistant Echo plus the last four Wi-Fi address digits on your phone. Start quietly. Use the player or Home Assistant for previous, pause, play, next and stop. Stop retains the connection. Seeking and calls are not supported by this receiver. Check Logs for Bluetooth and AirPlay 2 events.

By default the speaker is discoverable while disconnected. New pairings require the two-minute pairing window. The Bluetooth panel shows up to eight paired devices. Forget removes one pairing after confirmation. Forget the speaker on your phone before pairing again.

Subsequent signed OTA packages can update the installed receiver while keeping pairings. Only radar_puffin enables this receiver. Other models and Gamer92000 mode retain the original Bluetooth service. AirPlay 2 requires a separate plugin.

## Build 18

Sync up to 20 playlists with VBot Ultimate Card. AirPlay 2 playback status requires the Gamer92000 AirPlay 2 plugin.

**WiFi Manager on Amazon Echo 2** requires the new launcher. When upgrading from Build 17, run `Install_VBot_Echo.bat` over ADB and restart satellite as instructed. WebUI updates do not replace the launcher. After 90 seconds offline, connect to `VBot_Assistant_Echo_XXXX` with the default WPA2 password **vbot1234** and open http://192.168.4.1/ to choose a network. Use only in a trusted location.

## Build 17

Conversation mode now continues during music. Stop ends playback silently. Improved Google STT, scheduled restarts and configuration checks during ADB upgrades.

## Build 16

- Volume changes via API, MQTT or WebUI request the Gamer92000 key tone when enabled. Unchanged volume, zero volume and Do Not Disturb stay silent.
- Bluetooth settings under **Music → Bluetooth · AirPlay 2** depend on firmware support.
- If the old updater rejects another Gamer92000 firmware version, enable Debug access and run `Install_VBot_Echo.bat` once with Build 16 via ADB. Restart satellite and verify the version. The new updater distinguishes rejected packages from rollbacks.

## Build 15

Fresh installs open port 8081 without a password. Anyone with access can change settings. Use a trusted LAN. To enable sign-in, go to **Device → Password and sign-in**, enter a new password twice and choose **Set password and enable sign-in**. Upgrades keep existing login settings.

## Build 14 preview

Select receivers in Multiroom and enable sending before starting a track. Echo shares both music and replies until you stop sending. Local music waits for receiver setup and the first scheduled packet. Hardware latency may still differ across speakers.

## Build 13 preview

Starting with Build 13, POST `/api/tts` returns HTTP 202 with `{"success":true}` when the request is accepted. Rejected requests include an error, for example `{"success":false,"error":"invalid_text"}`. Check Logs for playback completion.

TTS, volume, microphone, media and Multiroom controls work on the local network without cookies or keys even when WebUI sign-in is enabled. All devices on this network can control the speaker. Use only a trusted LAN and do not expose port 8081. Sign-in still protects the interface and administrative actions.

Open **Device → VBot API** for cURL and PowerShell examples. Save a Google Cloud TTS key on Echo before sending announcements. Send up to 800 UTF-8 bytes to POST `/api/tts` or MQTT `<client ID>/script/vbot_tts/set` with retain off.

Seeking within a track from the WebUI or MQTT keeps the playback session open to prevent the LED from turning off. For cover art in Home Assistant, use VBot Custom Component 1.22.0 or later. Echo sends artwork over MQTT when available. Multiroom artist, position and duration depend on the coordinator.

In **Music**, set a sleep timer for 5–180 minutes. The timer runs on the speaker even after you close the browser. This browser remembers up to 20 recent tracks. Start a seekable track to jump to its saved position.

If another speaker cannot find Echo, enable Multiroom reception and scan again. Build 13 reads the Wi-Fi MAC address again when the device ID is missing at startup.

Open Music → Bluetooth · AirPlay 2. Link Gamer92000 and press the action button when prompted. Install the AirPlay receiver separately from the Gamer92000 plugin catalog. Favorites store up to 50 track references in this browser.

Update VBot Server with support for `protocol_version` and `capabilities` before installing Echo Build 14 for microphone, queue and follow-up controls.

## Check your Echo before installation

**Experimental installation on any rooted Gamer92000 Echo.** Only Echo 2 XC56PY with 2026.12.28.012431 has been tested. Use the latest BAT and ZIP. For other device models enter `y` to proceed or press Enter to cancel. Requires the expected startup layout and ARMv7 runtime. Audio, keys or lights may fail. Save the backup path. The Build 27 updater treats unknown Gamer92000 versions as warnings. If an older updater blocks installation, enable Debug access, rerun Install_VBot_Echo.bat from Build 27 or later over ADB once and restart satellite. See Logs → Updates. Download events stay in the browser. The speaker stores the last 24 installation steps.

1. Download [Check_VBot_Echo.bat](https://raw.githubusercontent.com/marion001/VBot_Client_Offline/main/SOCKET_CONNECTION/Echo_Dot/Check_VBot_Echo.bat) on Windows. No Python or ZIP required. Missing ADB tools are downloaded from Google.
2. On a trusted LAN, enable Debug access at `http://SPEAKER-IP:28931/#/system` and confirm on your own speaker. Run the BAT and enter the IPv4 address. Requires ADB on port 5555.
3. Disable Debug access afterwards. Review `%LOCALAPPDATA%\VBotEcho\Echo-*.json` before sharing. The read-only probe reports hardware and software capabilities, including input masks and audio nodes. No recordings, passwords, IP, serial or configuration contents are included. Nothing is uploaded.
4. `research_only` is advisory. Even `matches_build4_precheck` requires real microphone, speaker, LED and button tests. [Upstream device list](https://github.com/Gamer92000/echo-dot-assist#supported-echos).

## Amazon Echo 2

VBot Client ran reliably during hands-on tests on Amazon Echo 2 (`radar_puffin`) with Gamer92000 OTA `2026.12.28.012431`. Tests covered server connectivity, conversation, volume, music and Multiroom reception.

Upgrade for an existing Q4 installation with Gamer92000 echo-dot-assist (tested 2026.12.28.012431). Not a factory installer. See README.md for Vietnamese.

## Native updates · Beta Build 26 / WebUI 02/01/2027-3

The Echo 2 completed a Build 1 to Build 2 upgrade using a locally served signed package. Build 4 was reinstalled from GitHub on Echo 2. A first installation on a clean Gamer92000 device still requires hardware testing.

**Existing Q4 speakers** — Back up settings, stop music, leave Multiroom and select VBot. Use [the Windows installer](./Install_VBot_Echo.bat) once with authorized Debug access. Alternatively, run `python scripts/upgrade_rooms.py SERIAL` from the extracted ZIP, review the result, then repeat with `--apply`. Save the printed backup paths. Restart the satellite or speaker after migration. Confirm that `http://SPEAKER-IP:8081/api/ota` reports `enabled: true`.

**Later updates** — Use a trusted LAN. End voice and playback sessions and leave Multiroom. Open Device → Check for updates. The page checks automatically after two seconds. Update VBot Echo Dot installs both software and WebUI, including the same build. Build 2 verifiers require a one-time Windows installer refresh over ADB for same-build reinstalls. Build 6 allows an explicitly confirmed downgrade to the signed GitHub build after a one-time ADB verifier upgrade. Older builds may prompt for the OTA password again. Build 5 uses WebUI access for OTA. If sign-in is disabled, anyone with access to this page can reinstall a signed package and restart VBot. Build 4 may still request a password during migration. Keep the page open and power connected. The browser downloads the ZIP and its signature from GitHub. Echo verifies the package, replaces bridge, web, cloud and lan, and restarts VBot. Check the build and the installed state after reconnection. If rejected or recovered, inspect the running build before retrying.

User settings are retained. The bundled page replaces any active UI overlay. The launcher, verifier and Gamer92000 are outside native OTA.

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

Requires root ADB and the expected echo-dot-assist layout. Extract the package and use Python 3.10+ and owner-authorized ADB. Replace SERIAL with the identifier from adb devices.

    python scripts/install_echo.py SERIAL
    python scripts/install_echo.py SERIAL --apply

The first command checks compatibility. The second skips password setup and refuses existing installations. Keep the printed backup path for hassmic.conf. Restart the satellite after success and open port 8081. Gamer92000 remains the default. On failure inspect the staging directory and restore the original configuration from that backup before restarting. Fresh installation has not been tested on a blank device.

## Playback and controls

Eight states inherit or override twelve gestures each. Avoid assigning double or triple taps in both native and VBot controls. Hardware mic mute takes precedence. Compatible servers expose mic and conversation controls after Echo reports them.

Valid online MP3 files below 8 MiB support seeking once fully buffered in RAM. Live streams do not. Multiroom conceals isolated 5 ms gaps and can rejoin the same sender and stream within 90 seconds of the last packet unless explicitly stopped.

## MQTT and Home Assistant

Open Controls on port 8081. Enable MQTT, enter the broker host, TCP port (default 1883), optional credentials and a unique client ID, then save. Leave the password blank to keep it or select Clear. Disabled by default. Use a trusted LAN, WebUI login and per-device broker permissions. MQTT TCP and HTTP are unencrypted.

Use the same broker in Home Assistant and install the VBot integration with the Amazon Echo profile. Discover the speaker or add its address on port 8081 and the same client ID. Use VBot mode for wake, conversation and track navigation. Volume, microphone, media controls, voice and Multiroom status are exposed. Do not retain commands.

Leave the client ID blank to use the last four Wi-Fi MAC digits, for example VBot_Client_Echo_07A6.

[Home Assistant · VBot Custom Component](https://github.com/marion001/VBot_Offline_Custom_Component)

## Upgrading from Build 6

Signed OTA updates bridge, web, cloud and lan. Build 6 cannot replace launch.sh over OTA. To enable the two restart controls, run Install_VBot_Echo.bat once over ADB with this package, then restart satellite. Keep settings intact. Use VBot Assistant 1.21.1 for the Echo entities. Enable WebUI login to protect MQTT password viewing and restart actions.

Direct speech uses Google Cloud TTS credentials on Echo in VBot mode. POST UTF-8 text (800 bytes max) to /api/tts with Origin, X-VBot-UI: 1 and the current login session, or publish plain text to <client>/script/vbot_tts/set without retain. Music pauses for speech and resumes afterward unless stopped or already paused. Active Multiroom reception takes priority.
