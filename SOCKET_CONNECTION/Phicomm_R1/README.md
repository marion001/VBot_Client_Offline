# VBot Phicomm R1 Android Client

- **Phiên bản phát hành hiện tại:** `02/01/2027` (versionCode 52) · [Hướng dẫn bản 52](R1_02-01-2027.md) · [Bản 51](R1_30-12-2026.md)
- **Phòng đặt loa** nằm trong Cấu Hình Chung Client / Server. Chọn **Nhập tên phòng thủ công** để dùng với VBot Server hoặc **Không đặt phòng** để dùng phòng mặc định của máy chủ.
- **Tên gói cài đặt:** `PhicommR1_VBotClient.apk` (`com.vbot_client.phicommr1`)
- **Thiết bị mục tiêu:** Loa thông minh Phicomm R1 (Android 5.1.1 / RK3229)

Ứng dụng Android Client dành riêng cho loa thông minh **Phicomm R1**, hỗ trợ hoạt động song song 2 chế độ (**VBot Server qua WebSocket** hoặc **Xiaozhi AI**), tích hợp **AirPlay 1 (`12_11_2026-5.6.3`)**, **Spotify Connect**, nhận đồng bộ âm thanh đa phòng **Multiroom Audio Receiver**, kết nối **Home Assistant qua MQTT**, xử lý đánh thức **Snowboy Offline** và quản trị toàn diện qua giao diện **WebUI nội bộ (Tiếng Việt / English)** tại cổng `8081`.

---

### Điều khiển theo loa nhận lệnh

Trong chế độ **VBot Server**, bản 45 nhận mức âm lượng và đường dẫn phát nhạc qua WebSocket. Cần cập nhật cả VBot chủ. Xem [câu lệnh thử](R1_27-12-2026.md) và [thông tin OTA](Version.json). Bản cài qua ADB và [APK tải trực tiếp](apk/PhicommR1_VBotClient.apk) dùng cùng một tệp.

## 1. Các tính năng nổi bật (Phiên bản `02/01/2027`)

- **Chế độ hoạt động kép (Dual Working Mode)**:
  - **Chế độ Nội Bộ Phicomm R1 (`local` — Loa Thông Minh AI Độc Lập, không cần Server ngoài)**: Mở khóa khi bật **STT Phicomm R1**, cho phép chọn 1 trong 2 nguồn (tự ẩn/hiện cấu hình tương ứng): **Google Cloud STT** (`filesDir/google_cloud_stt_sa.json` quyền `0600`, dùng chung JSON TTS hoặc API Key) hoặc **Groq Whisper STT miễn phí** (`whisper-large-v3-turbo` / `whisper-large-v3`, dùng chung danh sách API Key ở mục Trợ Lý AI Groq, tích hợp chống ảo giác Whisper), kết hợp Adaptive Noise-Floor VAD tự kết thúc câu sau ~0.8s, **Chế độ Hội Thoại** liên tục có lưu ngữ cảnh phiên và **Cache TTS cục bộ 0ms** (LRU 60 file / 6 MB) giúp phản hồi quen thuộc phát tức thì và tiết kiệm quota TTS. Gồm 3 tầng xử lý tối ưu tốc độ & token:
    - **Tầng 1 (0 token, tức thì)**: File JSON lệnh nội bộ tiếng Việt có dấu chỉnh sửa trực tiếp trên WebUI, **đặt Báo thức & Nhắc việc đếm ngược bằng giọng nói** (*"Đặt báo thức 6 giờ 30 sáng mai"*, *"Nhắc tôi tắt bếp sau 15 phút"*, *"Hủy nhắc việc"*) + **Điều khiển Home Assistant WebSocket (`/api/websocket`) toàn diện** tốc độ ~20–50ms (URL nội bộ LAN -> dự phòng External, `long_token` lưu riêng `0600`, **Biệt Danh Thiết Bị Alias JSON**, hỏi cảm biến 0ms tự dịch đơn vị °C/%/W/kWh, điều chỉnh điều hòa/độ sáng/rèm/kịch bản, gom nhóm theo phòng *"Tắt hết đèn phòng ngủ"*, lắng nghe `state_changed` realtime tự báo *"đã bật/tắt sẵn rồi"* ở 0ms và nhớ ngữ cảnh *"tắt đi cho tôi"*).
    - **Tầng 2 (Groq AI Multi-Key & 14 Function Calling Tools)**: Nhập nhiều API Key mỗi dòng (mặc định che 20 ký tự cuối + icon con mắt), tự xoay vòng sang key kế tiếp khi gặp `HTTP 429` và tự reset Blacklist qua ngày mới, mặc định **`openai/gpt-oss-20b`** kèm nút tải model trực tiếp từ Groq, **14 Function Calling Tools** (loa, báo thức, nhắc việc & Home Assistant) siêu tiết kiệm token và lưu ngữ cảnh 6 lượt trong phiên.
    - **Tầng 3 (Tùy chọn)**: Dự phòng **Home Assistant Assist (`conversation/process`)** qua WebSocket.
  - **VBot Assistant Client**: Giao tiếp WebSocket thời gian thực với Loa chủ / VBot Server (`ws://<host>:<port><path>`), đồng bộ trạng thái, thu mic PCM 16kHz và phát phản hồi trợ lý; hỗ trợ thêm tùy chọn **Nguồn STT Phicomm R1 (Google Cloud STT)** gửi văn bản trực tiếp sang HTTP API VBot Server (cổng `5002`).
  - **Xiaozhi AI Client (`v2.2.6`)**: Kết nối trực tiếp máy chủ Xiaozhi với mã hóa Opus (`JNI libopus`), giải mã OPUS native của hệ thống Android (**`MediaCodec` `OMX.google.opus.decoder`**), bộ đệm `AudioTrack` ~256ms và luồng ưu tiên `THREAD_PRIORITY_AUDIO` cho âm thanh phản hồi mượt mà.
- **Phát & Nhận âm thanh đa phòng — Multiroom Audio (Coordinator, Receiver & Sync Calibration)**:
  - **Loa Nhận (Receiver)**: Nhận luồng âm thanh đồng bộ **PCM 48kHz** thời gian thực từ **Loa chủ VBot / R1 (Coordinator)** trong mạng LAN (TCP `9850`, UDP Audio/Sync `9851`–`9852`), tự quảng bá mDNS (`vbot-<device_id>.local`), tinh chỉnh bù độ trễ riêng (`-150 ms` đến `+150 ms`) bằng thanh trượt trực quan & nút chỉnh nhanh `-10 / -5 / 0 / +5 / +10 ms`.
  - **Loa Phát Nhóm (Coordinator)**: Phát đồng bộ nhạc (bao gồm **Nhạc nội bộ, Radio, YouTube, Zing MP3, AirPlay 1 và Spotify Connect** không cần root!) từ R1 tới các loa R1/VBot khác trong LAN; tự xóa danh sách nhóm cũ khi khởi động lại app; quét loa LAN ổn định (`NsdManager` tuần tự + mDNS PTR trực tiếp); thanh trượt âm lượng từng loa (mặc định `20%`, áp dụng khi nhả tay); chỉnh bù trễ `ms` riêng cho từng loa (`-300 ms` đến `+300 ms`); lưu/áp dụng Preset nhóm loa 1 chạm; tự dừng phát khi xóa loa nhận; hiển thị đúng trạng thái đang phát nhạc & tuân thủ chặn mic/hotword khi phát nhạc.
  - **Công cụ Cân Trễ & Đo Phân Tích Đồng Bộ (Sync Calibration)**: Nút **Phát nhịp Tích-Tích** (`600ms/nhịp`) giúp chỉnh bù trễ theo tai thường trực tiếp; **Đo độ trễ mạng** (RTT min/TB/max, Jitter, gói trễ/mất) và **Đo phân tích tự động bằng Mic loa** (phát xung kiểm chuẩn 2000 Hz, tính độ lệch thực tế ±ms & độ tin cậy %, hỗ trợ nút 1 chạm áp dụng mức bù trễ khuyến nghị mà không xung đột Mic).
- **Nhận diện từ khóa đánh thức (Hotword WakeUP — microWakeWord v2 & Snowboy)**:
  - Hỗ trợ 4 chế độ ngay trong mục **Cấu Hình Chung Client / Server**: `microWakeWord v2 (Khuyên Dùng, mặc định khi cài mới)`, `Sử dụng ở Server` (VBot), `Snowboy (Độ Nhiễu Cao)` và `Không sử dụng` (nút cứng/API).
  - **microWakeWord v2 (Offline trên loa, dùng được cho cả VBot Server & Xiaozhi AI)**: sử dụng thư viện native `libmicrowakeword_frontend.so` (biên dịch từ source C++ cho ARMv7 Android 5.1.1) + **TensorFlow Lite Streaming** (`VAR_HANDLE`, tắt XNNPACK ổn định tuyệt đối trên RK3229, CPU ~7%, PSS ~19.4 MB, tự reset trạng thái sau khoảng ngắt `> 600ms`). Đóng gói sẵn **9 model** (`e_cu.tflite` bản nâng cấp mặc định bật, `hey_vbot.tflite`, `ok_vbot.tflite`, `vbot_oi.tflite`, `chao_ban.tflite`, `okay_nabu.tflite`, `hey_jarvis.tflite`, `hey_mycroft.tflite`, `alexa.tflite`), chỉnh riêng **Ngưỡng Cutoff (`0.20–0.99`)** & **Window (`1–20`)**, có **icon con mắt xem file `.json` cấu hình**, nút **Đặt lại mặc định theo JSON**, tải lên cặp `.tflite` + `.json` tùy chỉnh và tự động gập/mở gọn gàng các thẻ cấu hình VBot/Xiaozhi & microWakeWord/Snowboy theo lựa chọn.
  - **Thời Tiết - Vị Trí (Open-Meteo & MCP Xiaozhi)**: tích hợp công tắc **Sử dụng** ngay trên tiêu đề thẻ (bật/tắt cả công cụ MCP `self.weather.get` trên Xiaozhi AI), tìm vị trí, nút **Lấy Vị Trí Hiện Tại** theo IP loa, hiển thị dự báo 3 ngày căn đều và nút **Đọc Thời Tiết Trên Loa** (chỉ đọc thời tiết hôm nay).
  - **Truy Cập Từ Xa (Cloudflare Tunnel / Tailscale Funnel — Không cần Root)**: cho phép truy cập WebUI/API loa từ xa qua Internet không cần mở port Router; **chỉ cho phép bật 1 trong 2** (mặc định **Tắt** tiết kiệm RAM), tải binary ARMv7 chuyên biệt cho Android 5.1.1 theo yêu cầu từ `tunnels/` để giữ APK nhẹ **~14 MB** (tự ẩn nút tải khi đã cài sẵn). Hỗ trợ Cloudflare Quick Tunnel / Named Tunnel Token (có hướng dẫn & tự lọc `eyJ...`) và Tailscale Funnel (tự cấp chứng chỉ HTTPS Let's Encrypt, đăng nhập Auth Key hoặc link ngay trên WebUI).
  - **Snowboy (dự phòng)**: quản lý đa mô hình `.pmdl`, `.umdl` (bật/tắt từng model, chỉnh độ nhạy riêng, tải lên/tải xuống/xóa model tùy chỉnh từ WebUI).
- **Bộ lọc thu âm Software MicDSP & VAD**:
  - Tự động kích hoạt chuỗi xử lý tín hiệu số phần mềm (**HPF 85Hz, khử vọng AEC, lọc nhiễu nền NS, cân bằng âm lượng AGC**) kết hợp **VAD** chống gửi khoảng lặng và công cụ kiểm tra Mic trực tiếp trên WebUI.
- **Giải trí, AirPlay 1, Spotify Connect, Âm thanh & Equalizer 6 dải tần**:
  - **AirPlay 1 (VBot AirPlay `12_11_2026-5.6.3`)**: Phát nhạc từ iPhone / iPad / Mac qua Wi-Fi (`shairport-sync` ARMv7 liên kết tĩnh chạy nội bộ trong APK: loa chưa root chạy AirPlay 1 cổng `5000`, loa đã root tự động chạy AirPlay 2). Tự kiểm tra & hỗ trợ tắt `EchoService` (`com.phicomm.speaker.player`) gây xung đột AirPlay 1 / DLNA và tốn ~155 MB RAM.
  - **Spotify Connect**: Phát nhạc trực tiếp từ ứng dụng Spotify trên điện thoại/máy tính qua Wi-Fi (`go-librespot v0.10.7` ARMv7 tĩnh, không cần root, hỗ trợ `96 / 160 / 320 kbps`, yêu cầu tài khoản Spotify Premium theo giao thức Spotify Connect). **Mặc định Tắt** để tiết kiệm 100% RAM nền; có công tắc **Bật / Tắt ngay trên WebUI (`:8081`)** và qua **Home Assistant (`spotify_active`)**, tự tạm dừng/giảm âm khi gọi Wakeup hoặc đọc TTS.
  - **Kho Nhạc Offline (`/sdcard/VBotMusic`) & Cảnh báo dung lượng**: Lưu trữ nhạc `.mp3` trực tiếp trên phân vùng `/mnt/internal_sd` (kiểm tra tự động phân vùng và luôn bảo vệ chừa trống tối thiểu `700 MB`), hiển thị thanh dung lượng `/sdcard` kèm **cảnh báo sắp đầy** ở cả Thông tin hệ thống và Kho nhạc, hỗ trợ **tìm lọc nhanh không dấu đệ quy cả các thư mục con theo đúng thư mục hiện hành trên thanh đường dẫn**, tạo/đổi tên/xóa thư mục, tải lên nhiều file `.mp3` kèm thanh tiến trình `%`, **tải xuống trực tiếp file âm thanh** (streaming 8KB không tốn RAM), **chọn nhiều bài nhạc (kể cả từ kết quả tìm kiếm xuyên thư mục) đưa thẳng vào Playlist bất kỳ hoặc phát các bài đã chọn**, phát từng bài hoặc phát đệ quy toàn bộ thư mục con. Các công cụ MCP tìm kiếm nhạc trên Xiaozhi tự động **ưu tiên phát nhạc Offline tại Local trước** khi tìm Zing MP3 / YouTube.
  - Phát nhạc trực tiếp từ **URL âm thanh, YouTube (`NewPipeExtractor v0.27.1` vá SABR + OkHttp TLS + ưu tiên M4A/AAC cho Android 5.1.1, tìm kiếm & quản lý Playlist kèm ô lọc nhanh không dấu và nút đẩy bài Lên đầu / Lên / Xuống), Zing MP3**.
  - **Đài Radio Online (VOV1, VOV2, VOV3, VOV Giao Thông HN/HCM...)** tích hợp bộ chuyển tiếp luồng nội bộ (`local_stream_proxy`) tương thích hoàn toàn với Android 5.1 và cho phép thêm/sửa kênh tùy ý.
  - Tự động lưu và khôi phục vị trí nghe dở cho **Nhạc, Truyện / Podcast dài (>3 phút)**.
  - **Quản lý Nhiều Mạng Wi-Fi (Multi-WiFi), Wi-Fi Ưu Tiên & Đổi Tên Wi-Fi AP (Hotspot) Giữ Hậu Tố**: Quản lý danh sách các mạng Wi-Fi đã kết nối/đã lưu ngay trên WebUI, chọn **Wi-Fi kết nối ưu tiên #1** và áp dụng kết nối ngay hoặc xóa mạng cũ; hỗ trợ quét mạng Wi-Fi (kèm icon loading) và kết nối cả khi đang ở chế độ Hotspot (`192.168.43.1:8081`); khi mất kết nối mạng chính, loa **tự động dò và chuyển sang Wi-Fi ưu tiên / Wi-Fi đã lưu mạnh nhất** trước khi phải bật Hotspot dự phòng (`30–180s`), đồng thời tự dò lại Wi-Fi đã lưu mỗi `3 phút` trong lúc phát Hotspot (không ngắt khi có người đang mở WebUI trong `60s` gần nhất). Cho phép **đổi tiền tố tên Wi-Fi AP phát ra** (mặc định **`VBot_Phicomm_R1`**, ví dụ `VBot_Phicomm_R1_XXXX`) nhưng **luôn giữ nguyên hậu tố cố định cuối tên** để dễ phân biệt giữa nhiều loa Phicomm R1.
  - **Bộ chỉnh âm Equalizer 6 dải tần số & Nhớ mức Âm Lượng Riêng cho từng nguồn phát (Per-Source Volume)**: EQ kèm Preset, Bass Boost, Loudness và Preamp (áp dụng đồng bộ cho Media, Spotify Connect và Multiroom); tính năng **Nhớ mức âm lượng riêng theo từng nguồn** (`YouTube / Local`, `Radio`, `Bluetooth`, `Spotify`, `AirPlay`, `Multiroom`) tự ghi nhớ mức âm lượng quen thuộc của mỗi nguồn và tự động kéo êm về đúng mức khi chuyển nguồn phát.
  - Hỗ trợ **DLNA / UPnP MediaRenderer** và **Bluetooth A2DP** (kèm danh sách quản lý thiết bị Bluetooth đã ghép đôi: xem trạng thái, ngắt kết nối và xóa thiết bị ngay trên WebUI).
- **Tiện ích Gia đình, Giọng đọc AI TTS, Múi giờ & Lịch Âm - Dương Offline**:
  - Hỗ trợ **Google Cloud Text-to-Speech (WaveNet / Neural2 / Standard / Chirp 3 HD)**, **Microsoft Edge Neural TTS** (miễn phí không cần API Key: Hoài My Nữ, Nam Minh Nam và 14 giọng quốc tế) và **Google Translate TTS** (mặc định khi cài mới, tự dự phòng khi lỗi mạng).
  - **Google Cloud TTS** hỗ trợ xác thực qua **File Service Account `.json`** (lưu bảo mật riêng trên loa quyền `0600`, **tuyệt đối không nằm trong APK** và không xuất khi Clone Config; hỗ trợ **Tải lên / Xem / Sửa / Xóa** trực tiếp trên WebUI kèm nút mở tài liệu hướng dẫn tạo file JSON) hoặc **Google Cloud API Key**; tích hợp sẵn **59 giọng đọc** (**40 giọng Tiếng Việt**: 30 giọng `Chirp 3: HD`, `Neural2`, `WaveNet`, `Standard` cùng các giọng quốc tế), nút **Tải danh sách giọng mới nhất trực tiếp từ Google Cloud API**, và nút **Nghe thử** ngay trên trình duyệt WebUI (dùng file mẫu công khai của Google không cần JSON/API Key, hỗ trợ cả Edge AI & Google Translate TTS).
  - Chọn **Múi giờ** ngay trên thanh header WebUI (mặc định `UTC+7 Việt Nam`), áp dụng đồng bộ cho Đọc giờ, Điểm giờ chẵn, Báo thức, Không làm phiền (DND) và Lịch Âm.
  - Tính toán **Lịch Âm - Dương, Can Chi, Tiết Khí và Giờ Hoàng Đạo** hoàn toàn Offline trên thiết bị; tự động đọc lịch mỗi sáng với 3 chế độ chọn (**Chỉ Đọc Lịch Dương**, **Chỉ Đọc Lịch Âm**, **Đọc Cả Lịch Âm Và Lịch Dương**), nhắc trước 1 ngày và nhắc đúng sáng **Mùng 1 / Ngày Rằm**.
  - **Nhắc Ngày Giỗ, Sinh Nhật & Sự Kiện Cá Nhân (Lịch Âm / Dương)** *(mục riêng)*: Cho phép thêm danh sách ngày giỗ, ngày lễ gia đình (Lịch Âm — tự xử lý tháng thiếu 29 ngày & tự quy đổi ngày Dương lịch tương ứng kèm đếm ngược) hoặc sinh nhật, kỷ niệm (Lịch Dương); chọn mốc tự nhắc **Trước 3 ngày / Trước 1 ngày / Đúng ngày** theo giờ đặt, tự đọc bằng **Nguồn giọng đọc TTS** đang chọn trên WebUI, tùy chọn âm lượng **Mặc Định Theo Hệ Thống** hoặc **Thiết Lập Mức Âm Lượng Riêng**, hỗ trợ đọc thử, đọc tổng hợp sự kiện sắp tới và sao lưu/khôi phục JSON.
  - **Báo thức thông minh đa tác vụ** tích hợp sẵn chuông báo thức mặc định **`reng_reng_reng.mp3`** và chuông điểm giờ mặc định **`Diem_Gio.mp3`** (có thể liệt kê & nghe thử 1 lần ngay trên WebUI, hoặc tải lên Nhạc chuông MP3 tùy chỉnh, Đọc TTS, Mở Đài Radio, Phát Playlist), hỗ trợ **Tăng dần âm lượng (Gentle Wake 16s)**, cấu hình **thời lượng phát chuông theo từng lịch** (mặc định `90` giây, tự lặp lại chuông đến khi hết giờ), **lặp lại theo thứ `T2–CN`**, **nhấn 1 lần phím cứng bên trên loa để dừng phiên chuông Báo thức / Điểm giờ / Cảnh báo HA**, **Điểm chuông báo giờ chẵn tùy chọn khung giờ `00–23h`** (đọc gọn *"Bây giờ là X giờ"*), **Hẹn giờ tắt nhạc giảm dần âm lượng (Sleep Timer)**, khung giờ **Không làm phiền (DND)** và **Chế độ Đêm tự động (Night Mode)** (giới hạn âm lượng, hạ Bass EQ & tắt LED chờ).
  - Quản lý thư viện **Nhạc chuông MP3 tùy chỉnh**, phát **Cảnh báo thông minh** (`doorbell`, `security`, `fire`, `warning`, `chime`, `alarm`), **Đàm thoại nội bộ (Intercom)** và **Broadcast TTS / Intercom đồng bộ toàn bộ loa R1 trong LAN**; tất cả các mục **Báo thức, Cảnh báo, Đàm thoại nội bộ & Lịch Âm** đều có tùy chọn âm lượng **Mặc Định Theo Hệ Thống** hoặc **Thiết Lập Mức Âm Lượng Riêng**.
  - **Lịch Tự Khởi Động Lại Định Kỳ & Watchdog 24/7**: Cho phép đặt lịch tự **Restart App** (hỗ trợ mọi loa) hoặc **Reboot thiết bị** (cần quyền Root/Hệ thống) theo giờ và các ngày trong tuần (`T2–CN`), tùy chọn chỉ chạy khi loa đang rảnh, và **luôn khởi động im lặng 100%** (tự tắt âm thanh khởi động, đọc IP & âm kết nối) để tránh làm phiền ban đêm; kèm **Watchdog `AlarmManager` 5 phút** tự khôi phục service nếu bị hệ thống dừng, **Watchdog RAM 24/7** tự khôi phục `shairport-sync` / `go-librespot` và dọn tệp tạm, **WebUI `ServerSocket` tự re-bind**, **`WifiLock` hiệu năng cao (`WIFI_MODE_FULL_HIGH_PERF`)** chống ngủ Wi-Fi, và **`android:vmSafeMode="true"`** chống crash `GCDaemon SIGSEGV` trên Android 5.1.1.
  - **Logs Cat Hệ Thống (`/sdcard/VBotLogs`)**: Mặc định tắt cho cài mới (bật trực tiếp trên WebUI khi cần debug), tự động lưu xoay vòng tối đa **5 file** (`VBot_R1_HHmmss_ddMMyyyy.log`, mặc định **3 MB/file**, trần **200 MB**, giữ trống tối thiểu `300 MB`), ghi lại `AppLog`, crash `UncaughtException` và `logcat` (`*:W DEBUG:I`), hỗ trợ **Xem nhanh, Sao chép, Tải xuống và Xóa file** trên WebUI.
  - **Giao diện WebUI tối ưu gọn gàng & Song ngữ 100% VI/EN**: Đồng bộ toàn diện giao diện Tiếng Việt / English (kể cả tooltip & các danh sách động), tích hợp thanh **Tìm kiếm nhanh toàn trang** ngay trên header (gõ có dấu hoặc không dấu, gợi ý thả xuống tìm cả mọi mục đang thu gọn và tự bung + cuộn tới đúng vị trí), thu gọn mặc định các mục nâng cao (có mũi tên tam giác `▸`/`▾` chỉ báo mở rộng), chuyển mục **Test LED** xuống dưới **Cấu Hình Wi-Fi**, nút **Donate** (QR modal), và hỗ trợ **Clone Config 1 chạm** đồng bộ cấu hình sang loa R1 khác trong LAN (giữ nguyên tên loa, MAC, Wi-Fi & mật khẩu).
- **Tùy biến Nút nhấn cứng đỉnh loa & Hiệu ứng LED**:
  - Gán hành động độc lập cho **Nhấn 1 lần, Nhấn đúp, Nhấn 3 lần, Nhấn giữ** (Gọi trợ lý, Dừng/Tạm dừng nhạc & Multiroom, Đọc giờ, Đọc Lịch Âm, Bật/Tắt Mic, Bật/Tắt LED chờ, Mở Radio...).
  - Công tắc **Bật LED Khi Chờ** áp dụng ngay trên WebUI, MQTT hoặc nút cứng; khi tắt, các trạng thái nền gồm chờ, mic tắt, tạm dừng và mất kết nối gửi lệnh tắt LED, còn trạng thái nghe/nói/xử lý vẫn có thể hiển thị. Trên Phicomm R1, LED chính được điều khiển qua `msgcenter`; `lights_test` chỉ tác động đèn viền và hiệu ứng này chỉ chạy khi đang phát nhạc.
- **Đồng bộ toàn diện với Home Assistant (MQTT Auto-Discovery)**:
  - Tự động tạo đầy đủ thực thể điều khiển Media, Âm lượng, Mic, LED, Wakeword, Equalizer, Đài Radio, Báo thức, Lịch Âm, Multiroom và thông số phần cứng (CPU, RAM, Nhiệt độ, Wi-Fi).
- **Cập nhật ứng dụng 1 chạm & Sao lưu cấu hình**:
  - Kiểm tra phiên bản mới từ GitHub (`Version.json`) và hỗ trợ **Tự động tải & cài đặt cập nhật APK trực tiếp trên WebUI** (hoặc cập nhật qua ADB), kèm sao lưu / khôi phục toàn bộ cấu hình JSON.

---

## 2. Giao diện WebUI & Khôi phục mật khẩu WebUI

Truy cập trên trình duyệt cùng mạng LAN tại địa chỉ:

```text
http://<IP_LOA>:8081
```

### Xem lại mật khẩu đăng nhập WebUI khi quên

- **Cách nhanh nhất:** Chạy `Update_R1.bat` trong thư mục `adb_tools_VBot_Client_PhicommR1_Auto_Install` và chọn mục **`6. Xem Mat Khau dang nhap WebUI VBot Client da luu`**.
- **Hoặc chạy lệnh ADB thủ công** (thay `<ip>` bằng địa chỉ IP của loa):

```powershell
adb connect <ip>:5555
adb -s <ip>:5555 shell run-as com.vbot_client.phicommr1 cat shared_prefs/vbot_r1.xml | findstr "webUiAuthEnabled webUiUsername webUiPassword"
```

Hoặc xem toàn bộ file cấu hình:

```powershell
adb -s <ip>:5555 shell run-as com.vbot_client.phicommr1 "cat /data/data/com.vbot_client.phicommr1/shared_prefs/vbot_r1.xml"
```

---

## 3. API HTTP nội bộ (Không cần đăng nhập)

Thay `IP_LOA` bằng địa chỉ IP của loa Phicomm R1. Các endpoint dưới đây có thể gọi trực tiếp từ mạng LAN (Home Assistant, Node-RED, Script...) mà không cần phiên đăng nhập WebUI:

### 3.1 Đọc văn bản tiếng Việt (TTS — Microsoft Edge Neural AI & Google TTS)

`POST /tts` — tham số: `text`, `engine` (`edge` hoặc `google`), `voice` (`vi-VN-HoaiMyNeural`, `vi-VN-NamMinhNeural`...), `lang` (mặc định `vi-VN`), `speed` (mặc định `1.0`).

```bash
# Đọc bằng giọng AI Microsoft Edge Neural (Hoài My / Nam Minh)
curl -X POST \
  --data-urlencode "text=Xin chào gia đình, chúc một ngày tốt lành!" \
  -d "engine=edge" \
  -d "voice=vi-VN-HoaiMyNeural" \
  -d "speed=1.0" \
  "http://IP_LOA:8081/tts"

# Hoặc gọi nhanh theo cấu hình nguồn & giọng đọc đang lưu trên WebUI
curl -X POST "http://IP_LOA:8081/tts?text=ch%C3%A0o+b%E1%BA%A1n&speed=1.0"
```

### 3.2 Phát chuông cảnh báo thông minh kèm lời đọc

`POST /alert` — tham số: `type` (`doorbell`, `chime`, `alarm`, `warning`, `security`, `fire`), `message`, `volume` (`10`–`100`), `repeats` (`1`–`5`), `ringtone` (ID/tên file MP3 tùy chọn).

```bash
curl -X POST \
  -d "type=doorbell" \
  --data-urlencode "message=Có khách đang bấm chuông ngoài cổng" \
  -d "volume=85" \
  "http://IP_LOA:8081/alert"
```

### 3.3 Phát URL âm thanh, YouTube hoặc Zing MP3

`POST /play_audio` — dùng chung trường `audioSource`:

```bash
# Phát URL MP3/AAC/M3U8 trực tiếp
curl -X POST --data-urlencode "audioSource=https://example.com/audio.mp3" "http://IP_LOA:8081/play_audio"

# Phát YouTube
curl -X POST --data-urlencode "audioSource=https://www.youtube.com/watch?v=VIDEO_ID" "http://IP_LOA:8081/play_audio"

# Phát Zing MP3
curl -X POST --data-urlencode "audioSource=https://zingmp3.vn/bai-hat/..." "http://IP_LOA:8081/play_audio"
```

### 3.4 Điều khiển phát & Truy vấn thông tin thiết bị

```bash
# Tạm dừng / Tiếp tục / Dừng phát
curl -X POST "http://IP_LOA:8081/pause_audio"
curl -X POST "http://IP_LOA:8081/continue_audio"
curl -X POST "http://IP_LOA:8081/stop_audio"

# Lấy thông tin trạng thái & định danh thiết bị (JSON)
curl "http://IP_LOA:8081/VBot_Client_Info"
```

---

## 4. Hướng dẫn cài đặt & Cập nhật APK (`PhicommR1_VBotClient.apk`)

### Cách 1: Cập nhật tự động ngay trên WebUI (Khuyên dùng khi đã cài đặt từ trước)
1. Mở `http://<IP_LOA>:8081` → mục **Kiểm Tra Cập Nhật**.
2. Nhấn **Kiểm Tra Phiên Bản Mới**, sau đó nhấn **Tự Động Tải & Cập Nhật Ngay** để loa tự tải `PhicommR1_VBotClient.apk` và nâng cấp tại chỗ.

### Cách 2: Sử dụng công cụ tự động `Update_R1.bat` trên Windows (Khuyên dùng khi cài mới)
1. Tải và giải nén trọn bộ thư mục `adb_tools_VBot_Client_PhicommR1_Auto_Install`.
2. Chạy file `Update_R1.bat`:
   - Chọn **`5. Cai dat / Cap nhat VBot Client (Socket) + Cap quyen Nut nhan`**, nhập địa chỉ IP của loa (ví dụ `192.168.1.50`). Công cụ sẽ tự động ẩn các app gốc gây xung đột của Phicomm, đẩy và cài đặt `PhicommR1_VBotClient.apk`, cấp quyền `WRITE_SECURE_SETTINGS`, kích hoạt dịch vụ nút nhấn cứng đỉnh loa (`VBotKeyAccessibilityService`) và khởi chạy ứng dụng.
   - Chọn **`8. Cap lai quyen Nut nhan cung dinh loa`** bất cứ khi nào cần kích hoạt lại riêng quyền nút nhấn mà không cần cài lại APK.

### Cách 3: Cài đặt thủ công qua lệnh ADB

```powershell
# 1. Kết nối tới loa qua ADB mạng LAN
adb connect <ip>:5555

# 2. (Khi cài lần đầu) Ẩn các ứng dụng gốc gây xung đột mic/âm thanh của Phicomm
adb -s <ip>:5555 shell /system/bin/pm hide com.phicomm.speaker.device
adb -s <ip>:5555 shell /system/bin/pm hide com.phicomm.speaker.otaservice
adb -s <ip>:5555 shell /system/bin/pm hide com.phicomm.speaker.productiontest
adb -s <ip>:5555 shell /system/bin/pm hide com.phicomm.speaker.bugreport
adb -s <ip>:5555 shell /system/bin/pm hide com.phicomm.speaker.player
adb -s <ip>:5555 shell settings put secure install_non_market_apps 1

# 3. Đẩy gói APK lên loa và cài đặt / cập nhật
adb -s <ip>:5555 push apk\PhicommR1_VBotClient.apk /data/local/tmp/vbot.apk
adb -s <ip>:5555 shell /system/bin/pm install -r /data/local/tmp/vbot.apk
adb -s <ip>:5555 shell rm /data/local/tmp/vbot.apk

# 4. Cấp quyền hệ thống & kích hoạt nút nhấn cứng trên đỉnh loa
adb -s <ip>:5555 shell pm grant com.vbot_client.phicommr1 android.permission.WRITE_SECURE_SETTINGS
adb -s <ip>:5555 shell settings put secure enabled_accessibility_services com.vbot_client.phicommr1/com.vbot_client.phicommr1.VBotKeyAccessibilityService
adb -s <ip>:5555 shell settings put secure accessibility_enabled 1

# 5. Khởi chạy VBot Client
adb -s <ip>:5555 shell am start -n com.vbot_client.phicommr1/.MainActivity
```

---

## 5. Hướng dẫn gỡ cài đặt VBot Client khỏi loa Phicomm R1

### Cách 1: Chạy công cụ tự động trên Windows (Khuyên dùng)
1. Mở thư mục `adb_tools_VBot_Client_PhicommR1_Auto_Install`.
2. Chạy file **`Uninstall _R1_VBot.bat`** và nhập địa chỉ IP của loa (ví dụ `192.168.1.50`). Script sẽ tự động kết nối ADB, dừng tiến trình nền (`force-stop`) và gỡ sạch gói `com.vbot_client.phicommr1`.

*(Nếu trước đó loa đang cài `ai_box_plus` và cần gỡ trước khi cài VBot Client, chạy file **`Uninstall _R1_AIBOX.bat`** trong cùng thư mục.)*

### Cách 2: Gỡ thủ công qua lệnh ADB

```powershell
# 1. Kết nối tới loa qua ADB mạng LAN
adb connect <ip>:5555

# 2. Dừng ứng dụng đang chạy và gỡ cài đặt hoàn toàn
adb -s <ip>:5555 shell am force-stop com.vbot_client.phicommr1
adb -s <ip>:5555 uninstall com.vbot_client.phicommr1

# 3. (Tùy chọn) Xóa thư mục nhạc Offline trên bộ nhớ chia sẻ nếu muốn giải phóng thêm dung lượng
adb -s <ip>:5555 shell rm -rf /sdcard/VBotMusic
```

---

## 6. Cấu trúc thư mục phát hành `Phicomm_R1`

- `apk/PhicommR1_VBotClient.apk`: Gói cài đặt chính thức phiên bản `02/01/2027` (dùng cho cài mới thủ công và cập nhật OTA trực tiếp từ WebUI).
- `tunnels/`: Chứa 2 gói binary ARMv7 tĩnh chuyên biệt cho Android 5.1.1 (`cloudflared-android-arm.gz` 9.1 MB & `tailscale-android-arm.gz` 8.7 MB) để loa tự tải xuống khi người dùng bật Cloudflare Tunnel hoặc Tailscale Funnel.
- `adb_tools_VBot_Client_PhicommR1_Auto_Install/`: Bộ công cụ tự động trên Windows gồm `Update_R1.bat`, `Uninstall _R1_VBot.bat`, `Uninstall _R1_AIBOX.bat`, `PhicommR1_VBotClient.apk` mới nhất, `adb.exe`, gói nâng cấp Firmware OTA và các gói hỗ trợ hệ thống R1 (`unisound.apk`, `autodlna.apk`, `new_EchoService.apk`).
- `adb_tools.zip`: Bộ công cụ `adb` độc lập cho Windows khi chỉ cần chạy dòng lệnh thủ công.
- `Version.json`: Thông tin phiên bản (`build_date`: `02/01/2027`) và mô tả chi tiết bản cập nhật phục vụ kiểm tra OTA.

<img width="1902" height="1092" alt="Image" src="https://github.com/user-attachments/assets/363614f6-bc84-40e4-9ab7-e616e1a3532c" />


