# ESP32-S3 N16R8 microWakeWord v2 (On-Device Hotword)

## Bản 02/01/2027

Mở **Cấu Hình Máy Chủ Socket VBot** → **Phòng đặt loa** ngay dưới **Tên Client**. Nhập tên phòng tối đa 40 ký tự rồi lưu. Khi kết nối, loa gửi `client_room` tới VBot Server. Nếu để trống, loa dùng phòng mặc định khi máy chủ đã bật tính năng này. Phòng nêu trong câu lệnh được ưu tiên.

**Riêng microWakeWord** · Xem `total_bytes` tại `/littlefs_list` trước khi nạp. Nếu bằng 8.257.536, dùng `littlefs.bin`. Nếu bằng 4.128.768, dùng `littlefs-0x3f0000.bin` trong cùng thư mục bin của microWakeWord. Nếu khác hai giá trị này, dừng và kiểm tra bảng phân vùng. Chỉ nạp một ảnh LittleFS.

Khi dùng VBot Server tương thích, bạn có thể nhận cuộc gọi Intercom bằng cách nhấn ngắn nút đánh thức khi có lời mời. Nhấn giữ để từ chối. Khi điều khiển nhạc qua WebSocket, loa gửi trạng thái phát, vị trí bài hát, bộ nhớ trống và mức tín hiệu Wi-Fi về máy chủ.

ESP32-S3 N16R8 microWakeWord v2 · Đánh thức trên loa. [Tải firmware](bin/firmware.bin) · [Thông tin OTA](Version.json) · [Hướng dẫn nạp](../README_FLASH.md)

Nếu loa đang chạy đúng biến thể `ESP32S3_N16R8_MicroWakeWord`, chọn **Firmware** trong trang OTA và tải lên `firmware.bin`. Để thêm ô đặt phòng trên WebUI cũ, sao lưu cấu hình, model và âm báo tùy chỉnh trước khi nạp. Nạp `firmware.bin` đúng biến thể, chờ loa khởi động lại, rồi chọn **Filesystem** và nạp ảnh LittleFS đúng dung lượng. Ghi LittleFS thay thế các tệp trong phân vùng này. Nếu WebUI đã có ô đặt phòng, có thể giữ nguyên LittleFS. Khi đổi biến thể, hãy kiểm tra bảng phân vùng và model theo hướng dẫn nạp.

Cập nhật VBot chủ trước khi thử. Ở chế độ kết nối máy chủ, nói “Đặt âm lượng 40%”, “Tăng âm lượng” hoặc “Giảm âm lượng”. Mỗi lần tăng hoặc giảm thay đổi 10 điểm phần trăm trên loa nhận lệnh. Khi yêu cầu nhạc, radio hoặc podcast, loa nhận đường dẫn từ VBot và tự phát.

Phiên bản mặc định dành cho board **ESP32-S3 N16R8** (16MB QIO Flash, 8MB Octal PSRAM) tích hợp nhận diện từ khóa đánh thức ngoại tuyến trực tiếp trên chip bằng **microWakeWord v2 (TensorFlow Lite Micro + ESP-NN SIMD)**.

- **Environment PlatformIO**: `esp32s3-n16r8-microwakeword`
- **Target**: `ESP32S3_N16R8_MicroWakeWord`
- **Flash Size**: 16 MB, Flash Mode `QIO`
- **PSRAM**: 8 MB OPI (`qio_opi`)
- **Bảng phân vùng**: `partitions_vbot_ota_16mb.csv` (LittleFS ~8 MB tại `0x810000`)
- **7 từ khóa tích hợp sẵn**: `Ê cu` (mặc định), `Chào bạn`, `Em ơi`, `Hey VBot`, `OK VBot`, `Vê Bót ơi`, `Okay Nabu`
- **Khả năng mở rộng**: Cho phép tải lên tối đa **5 từ khóa tùy chỉnh** (`.tflite` + `.json`) trực tiếp qua WebUI và chỉnh riêng `probability_cutoff` / `sliding_window_size`.

---

## 1. Nạp ban đầu bằng Espressif Flash Download Tool

Mở phần mềm **Flash Download Tool** (chọn `ChipType: ESP32-S3`, `WorkMode: develop`):

| File nạp trong thư mục `bin/` | Địa chỉ Flash (Offset) | Ghi chú |
|---|:---:|---|
| `bootloader.bin` | `0x0000` | Bootloader ESP32-S3 (KHÔNG nạp tại `0x1000`) |
| `partitions.bin` | `0x8000` | Bảng phân vùng 16MB OTA |
| `boot_app0.bin` | `0xe000` | Điều hướng boot partition OTA |
| `firmware.bin` | `0x10000` | Firmware chính VBot Client (microWakeWord v2) |
| `littlefs.bin` | `0x810000` | Giao diện WebUI & file âm thanh hệ thống (~8MB) |

**Cấu hình Flash:**
- **SPI SPEED**: `80MHz`
- **SPI MODE**: `QIO`
- **FLASH SIZE**: `128Mbit` / `16MB`

---

## 2. Nạp ban đầu bằng `esptool.py`

```bash
esptool.py -p COM20 -b 921600 --before default_reset --after hard_reset --chip esp32s3 write_flash --flash_mode dio --flash_size 16MB --flash_freq 80m \
  0x0000 bin/bootloader.bin \
  0x8000 bin/partitions.bin \
  0xe000 bin/boot_app0.bin \
  0x10000 bin/firmware.bin \
  0x810000 bin/littlefs.bin
```

---

## 3. Cấu hình chân GPIO an toàn cho ESP32-S3 N16R8

> **LƯU Ý QUAN TRỌNG:** ESP32-S3 N16R8 sử dụng Flash và PSRAM 8-line (OPI). Các chân **GPIO26 đến GPIO37** được dùng nội bộ cho bộ nhớ, **không đấu nối ngoại vi vào các chân này**.

| Thiết bị / Ngoại vi | Chân tín hiệu | GPIO mặc định |
|---|---|:---:|
| **WS2812 LED** | DATA | `GPIO48` |
| **Nút nhấn thường** | Micro / Vol+ / Vol- / Wake | `41` / `40` / `39` / `42` |
| **Rotary Encoder** | CLK / DT / SW | `41` / `40` / `42` |
| **Micro I2S (INMP441)** | SCK (BCLK) / WS (LRC) / SD (DIN) | `5` / `4` / `6` |
| **Loa DAC (MAX98357A)** | BCLK / LRC / DIN | `15` / `16` / `7` |
| **Bluetooth I2S & UART** | BCLK / WS / DIN / TX / RX | `14` / `21` / `47` / `1` / `2` |
