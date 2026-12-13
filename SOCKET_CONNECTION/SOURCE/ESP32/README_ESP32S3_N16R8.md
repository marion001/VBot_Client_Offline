# ESP32-S3 N16R8

[Xem cách build, nạp và nối GPIO](README_FLASH.md). Xem [tính năng và microWakeWord v2](README.md).

## Tính năng WakeNet9 On-Device và Quản Lý Hotword

ESP32-S3 N16R8 được tích hợp công nghệ nhận diện giọng nói đánh thức tại biên **WakeNet9**:

### Ưu điểm nổi bật:
- **Nhận diện trên chip**: ESP32-S3 phát hiện từ khóa bằng WakeNet. Kết nối WebSocket với máy chủ VBot vẫn cần để mở phiên thu lệnh.
- **Tiết kiệm băng thông**: Ở chế độ WakeNet, client gửi âm thanh lệnh sau khi đánh thức.
- **Các chế độ đánh thức**:
  1. *WakeNet (trên thiết bị)*.
  2. *Sử Dụng Hotword Ở Máy Chủ VBot* (Server Stream "VBot ơi").
  3. *Không Sử Dụng* (Chỉ đánh thức bằng nút nhấn hoặc API).

### Tab riêng biệt trên WebUI: `Cấu Hình Hotword WakeUP`
- Truy cập IP của thiết bị trên trình duyệt (ví dụ: `http://192.168.14.147`).
- Chuyển sang tab **`Cấu Hình Hotword WakeUP`**:
  - **Chế độ Hotword / Đánh thức**: Bật/tắt hoặc chọn chế độ.
  - **Từ khóa WakeNet**: Chọn từ khóa hoạt động.
  - **Bảng Quản Lý Hotword On-Device**:
    - **4 Hotword mặc định**: *Hi Lily*, *Alexa*, *Sophia*, *Jarvis* (Cố định, khóa bảo vệ, không thể xóa).
    - **Tối đa 5 Hotword tùy chỉnh**: Hiển thị tên, key nhận diện, dung lượng và nút **Xóa**.
    - **Form nạp Hotword**: Cho phép chọn file `.bin` và nhập tên gợi nhớ để nạp trực tiếp qua trình duyệt.

### Thư viện 18 mô hình WakeNet9 đã đóng gói sẵn:
Trong thư mục [`models/wakenet_bin_models/`](models/wakenet_bin_models/) có sẵn 18 mô hình `.bin` để bạn tải lên bất kỳ lúc nào:
*Alexa, Astrolabe, BlueChip, Computer, Hey Ily, Hey Ivy, Hey Kira, Hey Wanda, Hey Willow, Hi Andy, Hi ESP, Hi Jason, Hi Joy, Hi Lily, Hi M Five, Jarvis, Mycroft, Sophia*.

Chi tiết xem tại [`models/README.md`](models/README.md).

### Đóng gói mô hình tùy chỉnh mới:
Dùng tool [`scripts/pack_custom_hotword.py`](scripts/pack_custom_hotword.py):
```powershell
python scripts/pack_custom_hotword.py -d "duong_dan_thu_muc_model" -o "models/wakenet_bin_models/ten_model.bin" -n "wn9_ten_model"
```

---

