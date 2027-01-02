# ESP32-S3 N16R8

## Bản 02/01/2027

Mở **Cấu Hình Máy Chủ Socket VBot** → **Phòng đặt loa** ngay dưới **Tên Client**. Nhập tên phòng tối đa 40 ký tự rồi lưu. Khi kết nối, loa gửi `client_room` tới VBot Server. Nếu để trống, loa dùng phòng mặc định khi máy chủ đã bật tính năng này. Phòng nêu trong câu lệnh được ưu tiên.

Ảnh `littlefs.bin` yêu cầu `total_bytes` tại `/littlefs_list` bằng 8.257.536 byte. Nếu dung lượng khác, hãy kiểm tra bảng phân vùng trước khi nạp.

Khi dùng VBot Server tương thích, bạn có thể nhận cuộc gọi Intercom bằng cách nhấn ngắn nút đánh thức khi có lời mời. Nhấn giữ để từ chối. Khi điều khiển nhạc qua WebSocket, loa gửi trạng thái phát, vị trí bài hát, bộ nhớ trống và mức tín hiệu Wi-Fi về máy chủ.

ESP32-S3 N16R8 tiêu chuẩn · Đánh thức qua máy chủ. [Tải firmware](bin/firmware.bin) · [Thông tin OTA](Version.json) · [Hướng dẫn nạp](../README_FLASH.md)

Nếu loa đang chạy đúng biến thể `ESP32S3_N16R8`, chọn **Firmware** trong trang OTA và tải lên `firmware.bin`. Để thêm ô đặt phòng trên WebUI cũ, sao lưu cấu hình, model và âm báo tùy chỉnh trước khi nạp. Nạp `firmware.bin` đúng biến thể, chờ loa khởi động lại, rồi chọn **Filesystem** và nạp ảnh LittleFS đúng dung lượng. Ghi LittleFS thay thế các tệp trong phân vùng này. Nếu WebUI đã có ô đặt phòng, có thể giữ nguyên LittleFS. Khi đổi biến thể, hãy kiểm tra bảng phân vùng và model theo hướng dẫn nạp.

Cập nhật VBot chủ trước khi thử. Ở chế độ kết nối máy chủ, nói “Đặt âm lượng 40%”, “Tăng âm lượng” hoặc “Giảm âm lượng”. Mỗi lần tăng hoặc giảm thay đổi 10 điểm phần trăm trên loa nhận lệnh. Khi yêu cầu nhạc, radio hoặc podcast, loa nhận đường dẫn từ VBot và tự phát.

- Environment: `esp32s3-n16r8`
- Flash: 16 MB, chế độ QIO
- PSRAM: 8 MB OPI
- Memory type: `qio_opi`
- Bảng phân vùng: `partitions_vbot_ota_16mb.csv`
- LittleFS: `0x810000`
- Bootloader ESP32-S3: `0x0000`

## Nạp bằng Espressif Flash Download Tool

```text
0x0000    bootloader.bin
0x8000    partitions.bin
0x10000   firmware.bin
0x810000  littlefs.bin
```

Chọn chip `ESP32-S3`, flash size `16MB` và flash mode `QIO`. Hãy xóa toàn bộ flash trước khi sửa lỗi `Invalid image block`. Không ghi bootloader tại `0x1000`.

Nếu log báo `rst:0x8 (TG1WDT_SYS_RST)` ngay sau khi Wi-Fi kết nối, hãy dùng bản firmware mới nhất. Task FastLED của ESP32-S3 đã được tăng stack và chuyển xuống cuối quá trình khởi tạo để tránh panic/double exception trên core 0.

ESP32-S3 không có GPIO22 đến GPIO25. Trên module N16R8, GPIO26 đến GPIO37 còn được flash/OPI PSRAM sử dụng và không được dùng cho nút hoặc I2S. Firmware tự chuyển cấu hình ESP32 cũ sang bộ chân S3 an toàn:

| Chức năng | GPIO |
|---|---:|
| LED WS2812 | 48 |
| Nút Mic / Volume+ / Volume- / Wake | 41 / 40 / 39 / 42 |
| Rotary CLK / DT / SW | 41 / 40 / 42 |
| Mic SCK/BCLK / WS / SD | 5 / 4 / 6 |
| MAX98357 BCLK / LRC / DIN | 15 / 16 / 7 |


<img width="468" height="743" alt="Image" src="https://github.com/user-attachments/assets/289ec094-edcc-4819-a648-43f4e0aa1751" />
