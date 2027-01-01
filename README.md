# VBot Client Offline

## Amazon Echo Dot Gen 2 · VBot Client Beta

[**Mở thư mục Echo_Dot và hướng dẫn cài đặt**](./SOCKET_CONNECTION/Echo_Dot/) · [Bộ cài Windows (.bat)](./SOCKET_CONNECTION/Echo_Dot/Install_VBot_Echo.bat)

Dành cho Echo 2 `radar_puffin` chạy Gamer92000 **2026.12.28.012431**. Tải file BAT bằng **Download raw file**, mở trên Windows và nhập IP loa. Xác nhận Debug access trên loa khi được yêu cầu. Cài mới không yêu cầu mật khẩu. Chỉ dùng trong mạng tin cậy và bật đăng nhập trong **Thiết Bị/Nâng Cấp** để bảo vệ WebUI.

## Phicomm R1

[Mở hướng dẫn Phicomm R1](./SOCKET_CONNECTION/Phicomm_R1/README.md) để cài bằng bộ công cụ ADB trên Windows hoặc tải APK riêng.

## ESP32-S3

Hệ thống Client thông minh dành riêng cho **VBot Assistant (Loa Chủ)**, tập trung tối ưu hóa toàn diện cho **ESP32-S3 N16R8 (16MB QIO Flash, 8MB Octal PSRAM)** qua chuẩn **WebSocket (Socket Connection)**, tích hợp nhận diện từ khóa đánh thức ngoại tuyến (**microWakeWord v2** & **WakeNet9**), AirPlay 1, DLNA, module thu Bluetooth A2DP âm thanh nổi, giao diện WebUI hiện đại và đồng bộ hoàn toàn với **Home Assistant**.

> ⚡ **Nạp Firmware trực tiếp trên trình duyệt (Web Flasher):**  
> 👉 [**Mở VBot Web Flasher (GitHub Pages)**](https://marion001.github.io/VBot_Client_Offline/) *(hỗ trợ Chrome / Edge qua USB, dùng thẳng các file `.bin` trong kho này)*

---

## 1. Cấu Trúc Thư Mục Dự Án

* 🌐 [**index.html**](index.html) & [**flasher/**](flasher/): Trang Web Flasher (ESP Web Tools) nạp trực tiếp firmware qua cổng USB từ GitHub Pages.
* 📁 [**SOCKET_CONNECTION/**](SOCKET_CONNECTION/): Bộ cài, firmware và tài liệu cho Echo, Phicomm R1 và ESP32. Xem [tổng quan kết nối](SOCKET_CONNECTION/README.md) và [giao thức WebSocket](SOCKET_CONNECTION/README_Socket.md).

### ESP32-S3 và bộ thu Bluetooth

  * [`ESP32S3_N16R8_MicroWakeWord`](SOCKET_CONNECTION/ESP32S3_N16R8_MicroWakeWord/) *(Khuyên dùng / Mặc định)*: ESP32-S3 N16R8 tích hợp **microWakeWord v2** (7 từ khóa nhúng sẵn + 5 slot tùy chỉnh, ESP-NN SIMD, LittleFS ~8MB).
  * [`ESP32S3_N16R8_WakeNet`](SOCKET_CONNECTION/ESP32S3_N16R8_WakeNet/): ESP32-S3 N16R8 tích hợp **ESP-SR WakeNet9** + AEC/NS/AGC (4 từ khóa mặc định + 5 slot `.bin` tùy chỉnh).
  * [`ESP32S3_N16R8`](SOCKET_CONNECTION/ESP32S3_N16R8/): Bản tiêu chuẩn dùng hotword trên máy chủ VBot, tối ưu gọn nhẹ với LittleFS ~8MB.
  * 🎵 [**Bluetooth_ESP32_RECEIVER/**](SOCKET_CONNECTION/Bluetooth_ESP32_RECEIVER/): **Module bộ thu âm thanh Bluetooth A2DP Sink (ESP32 Thường)** kết nối qua I2S Slave và UART với ESP32-S3, kèm file nạp `.bin` và sơ đồ đấu nối chi tiết.
  * [SOURCE/ESP32](SOCKET_CONNECTION/SOURCE/ESP32/) chứa mã nguồn PlatformIO và WebUI. Xem [hướng dẫn nạp](SOCKET_CONNECTION/README_FLASH.md).

### Phicomm R1

Trong [SOCKET_CONNECTION/Phicomm_R1/](SOCKET_CONNECTION/Phicomm_R1/), xem [README.md](SOCKET_CONNECTION/Phicomm_R1/README.md) trước khi cài. Trên Windows, giải nén trọn bộ công cụ rồi chạy **Update_R1.bat**.

| Tệp hoặc thư mục | Công dụng |
| --- | --- |
| [adb_tools.zip](SOCKET_CONNECTION/Phicomm_R1/adb_tools.zip) | Bộ công cụ ADB đóng gói cho Windows. |
| [adb_tools_VBot_Client_PhicommR1_Auto_Install/](SOCKET_CONNECTION/Phicomm_R1/adb_tools_VBot_Client_PhicommR1_Auto_Install/) | Bộ công cụ đã giải nén, gồm `Update_R1.bat`, ADB, APK, tệp gỡ ứng dụng và hai thư mục `firmware/`, `ota/`. |
| [apk/PhicommR1_VBotClient.apk](SOCKET_CONNECTION/Phicomm_R1/apk/PhicommR1_VBotClient.apk) | Ứng dụng Android để cài thủ công. |
| [tunnels/](SOCKET_CONNECTION/Phicomm_R1/tunnels/) | Cloudflared và Tailscale cho Android ARM. |
| [Version.json](SOCKET_CONNECTION/Phicomm_R1/Version.json) · [R1_30-12-2026.md](SOCKET_CONNECTION/Phicomm_R1/R1_30-12-2026.md) | Thông tin phiên bản và tài liệu R1 ngày 30/12/2026. |

### Amazon Echo · VBot Echo Dot

Trong [SOCKET_CONNECTION/Echo_Dot/](SOCKET_CONNECTION/Echo_Dot/), đọc [hướng dẫn tiếng Việt](SOCKET_CONNECTION/Echo_Dot/README.md) hoặc [English](SOCKET_CONNECTION/Echo_Dot/README_EN.md). Khi cài lần đầu, bật **Debug access** trong Gamer92000 và xác nhận bằng nút **●** trên loa.

| Tệp | Công dụng |
| --- | --- |
| [Check_VBot_Echo.bat](SOCKET_CONNECTION/Echo_Dot/Check_VBot_Echo.bat) | Kiểm tra thông tin loa trước khi cài. |
| [Install_VBot_Echo.bat](SOCKET_CONNECTION/Echo_Dot/Install_VBot_Echo.bat) | Cài hoặc cập nhật từ Windows bằng địa chỉ IP của Echo. |
| [VBot_Echo_Dot.zip](SOCKET_CONNECTION/Echo_Dot/VBot_Echo_Dot.zip) · [VBot_Echo_Dot.ui](SOCKET_CONNECTION/Echo_Dot/VBot_Echo_Dot.ui) | Gói chương trình và tệp giao diện WebUI. |
| [Version.json](SOCKET_CONNECTION/Echo_Dot/Version.json) | Thông tin phiên bản dùng để kiểm tra cập nhật. |
| [VBot_Echo_Dot.zip.sig](SOCKET_CONNECTION/Echo_Dot/VBot_Echo_Dot.zip.sig) · [SHA256SUMS](SOCKET_CONNECTION/Echo_Dot/SHA256SUMS) | Chữ ký của gói ZIP và danh sách mã kiểm tra SHA-256. |
| [README_BUILD_RELEASE.md](SOCKET_CONNECTION/Echo_Dot/README_BUILD_RELEASE.md) | Hướng dẫn build, ký, đóng gói và phát hành cho người phát triển. |

---

## 2. Các Tính Năng Nổi Bật (Phiên bản 13/12/2026-3)

1. **Module Thu Bluetooth A2DP & Điều Khiển Toàn Diện**:
   - Nhận nhạc chất lượng cao từ điện thoại/PC qua ESP32 thường, truyền tín hiệu số PCM sang ESP32-S3 qua **I2S Slave RX** (44.1kHz Stereo).
   - Truyền metadata bài hát (**Title, Artist, Album**), tên thiết bị kết nối (**Peer Device Name**) và các lệnh điều khiển (**Play, Pause, Next, Prev, Disconnect**) qua UART hai chiều.
   - Tab điều khiển **Bluetooth Control** trên WebUI với giao diện trực quan và phản hồi tức thì.
   - Cơ chế giải phóng phần cứng thông minh: Tự động trả lại I2S cho Microphone INMP441 và WakeNet khi người dùng tạm dừng nhạc (Pause/Stop) trên điện thoại hoặc ngắt kết nối. Giữ luồng phát âm thanh liên tục không ngắt quãng qua các nốt lặng và đoạn chuyển bài.
   - Tab WebUI riêng **Cấu Hình GPIO Bluetooth ESP32**: Cấu hình động toàn bộ chân I2S Master, UART và 4 nút bấm cứng cho chip ESP32 Thường trực tiếp từ WebUI của ESP32-S3 qua kết nối UART mà không cần nạp lại code.

2. **Kết Nối Âm Thanh Không Dây Đa Nền Tảng (Apple AirPlay 1 & DLNA / UPnP)**:
   - **Apple AirPlay 1 (AirTunes Receiver) - Bản Tối Ưu Toàn Diện**:
     - Tự động xuất hiện trong **Trung tâm điều khiển (Control Center)** của iPhone, iPad, Mac và các ứng dụng phát nhạc của Apple qua giao thức mDNS Bonjour (`_raop._tcp`, `_airplay._tcp`).
     - Truyền phát âm thanh chuẩn kỹ thuật số không nén (ALAC/PCM 44.1kHz 16-bit Stereo) với độ trung thực cao.
     - **Khử triệt để bão gói gửi lại (Retransmission Storm Elimination)**: Thuật toán lọc dải sequence ngăn chặn việc gửi trùng lặp hàng trăm yêu cầu retransmit, chống nghẽn sóng Wi-Fi 2.4GHz.
     - **Tương thích hoàn hảo với chế độ DTIM Sleep khi khóa màn hình iPhone**: Tối ưu bộ đệm jitter 512 gói và thời gian chờ thích ứng lên tới 280ms, loại bỏ hoàn toàn hiện tượng tụt hay giật âm thanh khi khóa màn hình iOS.
     - **Chuyển giao thông minh (Zero Collision)**: Tự động nhường quyền I2S DAC và Mic khi người dùng gọi "VBot ơi" hoặc bấm nút Wakeup; tự động khôi phục phát nhạc và bơm đầy lại bộ đệm tức thì (~2s) khi Trợ lý ảo kết thúc hội thoại.
     - Đồng bộ thanh trượt âm lượng 2 chiều giữa thiết bị Apple và loa VBot, nháy LED hiệu ứng theo nhạc.
   - **DLNA / UPnP MediaRenderer (DMR)**:
     - Tự động nhận diện trên mạng Wi-Fi cục bộ (LAN) qua giao thức SSDP Discovery.
     - Tương thích hoàn hảo với các thiết bị Android, Windows PC ("Cast to Device"), Smart TV, NAS và Home Assistant (BubbleUPnP, MusicBee, Windows Media Player, v.v.).
     - Hỗ trợ phát trực tiếp các định dạng âm thanh phổ biến: MP3, AAC, FLAC, WAV kèm đầy đủ lệnh điều khiển Play, Pause, Stop, tua bài và Volume.
   - **Tùy chọn Bật/Tắt Độc Lập**: Cho phép kích hoạt hoặc tắt riêng biệt từng dịch vụ AirPlay / DLNA trực tiếp trên WebUI.

3. **Nhận Diện Giọng Nói Offline (WakeNet9 On-Device)**:
   - Xử lý nhận diện từ khóa đánh thức hoàn toàn Offline (~0ms độ trễ), không tốn băng thông Wi-Fi và hoạt động độc lập khi ở trạng thái chờ.
   - Hỗ trợ nạp và quản lý trực tiếp tới **5 từ khóa tùy chỉnh** thông qua WebUI.

4. **Cấu Hình Phần Cứng Linh Hoạt (Tab GPIO)**:
   - Tab **Cấu Hình GPIO (LED, MIC, Bluetooth, Audio)** hỗ trợ cấu hình tùy biến mọi chân GPIO: LED WS2812, nút bấm, rotary encoder, Microphone I2S, DAC Loa MAX98357 và Bluetooth I2S & UART.

5. **Đồng Bộ Hoàn Hảo Với Home Assistant**:
   - Tự động xuất bản các cảm biến trạng thái Bluetooth, thiết bị kết nối, trạng thái phát và tên bài hát lên MQTT.
   - Điều khiển media_player chuẩn Home Assistant (`script/media_control/set` và `script/bluetooth_control/set`).

---

## 3. Liên Kết Hữu Ích

* [Tài Liệu Hướng Dẫn Cài Đặt SOCKET_CONNECTION](SOCKET_CONNECTION/README.md)
* [Hướng Dẫn Nạp Flash Cho Tất Cả Các Dòng Chip](SOCKET_CONNECTION/README_FLASH.md)
* [Hướng Dẫn Module Bluetooth ESP32 RECEIVER](SOCKET_CONNECTION/Bluetooth_ESP32_RECEIVER/README.md)
* [Trang Chính VBot Assistant (Loa Chủ)](https://github.com/marion001/VBot_Offline)


<img width="1857" height="1224" alt="ESP32S3_N16R8_BLE_bb" src="https://github.com/user-attachments/assets/8f708e2d-6396-4505-819a-ab9960e56c03" />