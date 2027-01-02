# Build và nạp ESP32-S3 N16R8

## Bản 02/01/2027

Để thêm ô đặt phòng trên WebUI cũ, sao lưu cấu hình, model và âm báo tùy chỉnh trước khi nạp. Nạp `firmware.bin` đúng biến thể, chờ loa khởi động lại, rồi chọn **Filesystem** và nạp ảnh LittleFS đúng dung lượng. Ghi LittleFS thay thế các tệp trong phân vùng này. Nếu WebUI đã có ô đặt phòng, có thể giữ nguyên LittleFS.

**Riêng microWakeWord** · Xem `total_bytes` tại `/littlefs_list` trước khi nạp. Nếu bằng 8.257.536, dùng `littlefs.bin`. Nếu bằng 4.128.768, dùng `littlefs-0x3f0000.bin` trong cùng thư mục bin của microWakeWord. Nếu khác hai giá trị này, dừng và kiểm tra bảng phân vùng. Chỉ nạp một ảnh LittleFS.

Khi dùng VBot Server tương thích, bạn có thể nhận cuộc gọi Intercom bằng cách nhấn ngắn nút đánh thức khi có lời mời. Nhấn giữ để từ chối. Khi điều khiển nhạc qua WebSocket, loa gửi trạng thái phát, vị trí bài hát, bộ nhớ trống và mức tín hiệu Wi-Fi về máy chủ.

| Môi trường PlatformIO | Nhận diện từ khóa tại thiết bị | LittleFS |
| --- | --- | --- |
| **esp32s3-n16r8-microwakeword** (mặc định) | microWakeWord v2, 7 model tích hợp | 0x810000, 0x7E0000 byte |
| esp32s3-n16r8-wakenet | ESP-SR WakeNet9, model tại 0xC00000 | 0x810000, 0x3F0000 byte |
| esp32s3-n16r8 | Chế độ nhận diện qua máy chủ | 0x810000, 0x7E0000 byte |

## PlatformIO

```powershell
pio run
pio run -t buildfs
pio run -t upload --upload-port COM20
pio run -t uploadfs --upload-port COM20
```

`uploadfs` ghi lại toàn bộ phân vùng LittleFS. Sao lưu model tải lên và âm báo tùy chỉnh trước khi dùng lệnh này trên bo đang sử dụng. Với bản WakeNet, thêm `-e esp32s3-n16r8-wakenet` vào các lệnh và nạp `models/srmodels.bin` tại `0xC00000`.

Khi đổi giữa WakeNet và hai bản dùng LittleFS 0x7E0000 byte, sao lưu dữ liệu rồi nạp lại bảng phân vùng và LittleFS tương ứng. Dùng các địa chỉ trong [flash_download_tool_entries.txt](flash_download_tool_entries.txt) để nạp thủ công. Lấy `boot_app0.bin` từ `tools/partitions/` của gói Arduino-ESP32. Nạp tệp này khi cài mới hoặc cần đặt lại trạng thái OTA.

## GPIO mặc định

| Ngoại vi | GPIO |
| --- | --- |
| Mic I2S | BCLK 5, WS 4, SD 6 |
| DAC I2S | BCLK 15, LRC 16, DIN 7 |
| LED WS2812 | 48 |
| Nút | Mic 41, Vol+ 40, Vol− 39, Wake 42 |
| Encoder thay cho nút | CLK 41, DT 40, SW 42 |
| Bộ thu Bluetooth ngoài | BCLK 14, WS 21, DIN 47, TX 1, RX 2 |

GPIO22–25 không có trên chip. Firmware dành GPIO26–37 cho flash/PSRAM và loại GPIO0, 3, 45, 46 khỏi cấu hình ngoại vi vì đây là chân strapping. Nếu dùng USB tích hợp, dành GPIO19/20 cho cổng đó. GPIO39–42 trùng với chức năng JTAG ngoài khi dùng chế độ đó. Kiểm tra sơ đồ của bo trước khi dùng chân kiêm chức năng.

Nếu LittleFS báo lỗi khi boot, kiểm tra bảng phân vùng và sao lưu trước khi nạp lại ảnh filesystem. Firmware giữ nguyên dữ liệu flash khi mount thất bại.
