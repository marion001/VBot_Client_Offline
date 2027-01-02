# VBot Client cho Amazon Echo Dot · Beta 02/01/2027-16

> [!IMPORTANT]
> Từ Build 18 trở về trước, hãy tải bộ cài mới nhất trên [GitHub](https://github.com/marion001/VBot_Client_Offline/tree/main/SOCKET_CONNECTION/Echo_Dot) và chạy lại **`Install_VBot_Echo.bat`** qua ADB một lần để cài đầy đủ Bluetooth, kể cả khi đã cập nhật qua WebUI.

## Build 41

API v? MQTT b?o t?n ph?ng ??t loa. Tab Multiroom cho ph?p l?u nh?m tr?n tr?nh duy?t v? ch?nh ?m l??ng, ?? tr? ri?ng t?ng loa. WebUI b? sung bi?u ?? t?i nguy?n, b?o c?o ch?n ?o?n v? tr?nh ph?t thu nh?.

## Build 40

Trong Điều khiển, nhập Phòng đặt loa theo tên khu vực Home Assistant rồi lưu. Để trống để dùng phòng loa chủ. Cần VBot Server hỗ trợ client_room.

## Build 39

Thu hồi kết nối SSE đã đóng khi tải lại trang, giữ tối đa 8 kết nối đang hoạt động.

## Build 38

Sửa điều khiển Bluetooth sau khi hết bài, hẹn giờ dừng và báo âm lượng. Sao lưu cả trạng thái WiFi Manager.

## Build 37 · Nhắc trước ngày giỗ và sinh nhật

Vào **Skill → Nhắc ngày giỗ, sinh nhật và sự kiện**, chọn Sinh nhật hoặc Ngày giỗ. Chọn một hoặc nhiều mốc **1, 3, 7 ngày**, bật nhắc và lưu. Loa đọc vào giờ đã chọn theo múi giờ Skill, cả các ngày nhắc trước lẫn đúng ngày. Để trống năm nếu lặp hằng năm. Lịch âm được quy đổi trước khi tính số ngày. Lịch đã lưu vẫn chỉ nhắc đúng ngày cho tới khi bạn chọn thêm mốc. Cần cấu hình Google Cloud TTS, loa rảnh và đang ở chế độ VBot. Nếu trùng giờ, báo thức ưu tiên hơn lời nhắc.

## Build 36 · Điểm giờ tự động

Vào **Skill → Điểm giờ tự động**, bật công tắc, chọn giờ bắt đầu, giờ kết thúc, ngày trong tuần và cách phát, rồi lưu. Mặc định tắt. Loa phát mỗi giờ tròn theo múi giờ Skill, tính cả hai đầu mốc. Chọn 00:00 đến 23:00 để chạy cả ngày. Lịch qua đêm xét theo ngày thực tế của từng giờ. Báo thức được ưu tiên. Loa bỏ qua lượt khi bận hoặc bật Không làm phiền.

Chuông mặc định dùng Diem_Gio.mp3 của Phicomm R1, phát ngoại tuyến. Bật Thời tiết theo vị trí rồi lưu để xem trên đầu trang. Skill lưu tối đa 60 sự kiện âm hoặc dương lịch. Bỏ trống năm để lặp hằng năm. Lời nhắc dùng Google Cloud TTS. Khi trùng giờ, báo thức ưu tiên trước sự kiện, sau đó đến điểm giờ.

## Build 35 · Tiện ích

Mở **Skill** để chọn múi giờ cố định (mặc định UTC+7), xem ngày âm Việt Nam và ngày dương, đọc giờ bằng Google Cloud TTS hoặc tra cứu thời tiết. Tìm tên địa điểm hoặc nhập vĩ độ, kinh độ rồi lưu. Trình duyệt dùng Open-Meteo để tìm địa điểm và tra thời tiết. Múi giờ Skill áp dụng cho đồng hồ và 16 lịch, không đổi giờ hệ thống hay nhật ký.

Lịch cũ nằm ở vị trí 01. Chọn một vị trí, bật lịch, chọn giờ, ngày và nguồn rồi nhấn **Lưu lịch**. Để phát chuông khi không có Internet, chọn **Nhạc chuông tùy chỉnh**, tải tệp âm thanh lên kho nhạc trên loa rồi lưu lịch. Không xóa tệp đang dùng. Loa phát một lần ở âm lượng hiện tại khi ở chế độ VBot và đang rảnh. Hai lịch không thể trùng giờ trong cùng ngày. Múi giờ cố định không tự đổi giờ mùa hè.

## Build 34 · Hẹn giờ phát nhạc và thông báo

Từ Build 35, mở **Skill → Báo thức · Nhạc và thông báo** để quản lý tối đa 16 lịch theo múi giờ Skill.

Loa dùng âm lượng hiện tại và chạy ở chế độ VBot ngay cả khi đóng trình duyệt. Nếu loa bận, lượt đó sẽ bị bỏ qua. Đọc thông báo cần Google Cloud TTS. Radio cần liên kết HTTPS trực tiếp tới luồng MP3. Playlist cần máy chủ VBot và chỉ gồm bài từ YouTube, Zing hoặc thư viện máy chủ. Sau khi đổi tên playlist, chọn lại và lưu lịch.

## Build 33 · Âm thanh VBot

Trong **Nhạc, Bluetooth, Airplay, EQ**, mở **VBot Equalizer**. Chọn Mặc định để nghe âm thanh gốc, hoặc chọn một chế độ để bật EQ. Các thanh tự lưu. Bass Boost tăng âm trầm quanh 75 Hz. Loudness tăng độ lớn của tín hiệu. Ở mức 100%, mỗi hiệu ứng tăng tối đa 6 dB. Cường độ 0% giữ tín hiệu gốc, 100% dùng toàn bộ hiệu ứng. Giảm preamp nếu nghe gắt.

Mở **Chế độ EQ của tôi**, đặt tên và nhấn **Lưu mới**. Loa lưu tối đa 15 chế độ gồm 6 dải, preamp và 3 hiệu ứng. Dùng **Ghi đè** để cập nhật một chế độ. Custom HASS 1.31.0 hỗ trợ các thanh này qua MQTT.

EQ chỉ tác động lên PCM đi qua VBot. AirPlay 2 dùng đường âm thanh riêng của Gamer92000. EQ của Gamer92000 được giữ nguyên.

## Build 29 · Multiroom, đánh thức và giám sát

- Nếu quét mDNS không thấy loa nhận, Echo hỏi VBot Server qua HTTP cổng 5002 trên cùng mạng. Máy chủ cần trả về IPv4 của từng loa. Với bản cũ hoặc API yêu cầu xác thực, hãy thêm loa bằng IP.
- Dùng VBot Ultimate Card 1.27.0 để xem danh sách loa cùng trạng thái nhóm trong tab Multiroom qua MQTT.
- Nhật ký ghi “Đã được đánh thức” kèm nguồn kích hoạt. Nếu gọi Alexa khi phát nhạc vẫn chậm, trong Gamer92000 bật **Requests and wake words in detail** (`log_requests`). Tùy chọn này ghi thêm sự kiện vào nhật ký. VBot không tự bật tùy chọn này. Không cần bật `log_words`.
- Echo cảnh báo CPU cao hoặc RAM thấp kéo dài và theo dõi tình trạng phản hồi của LAN và WebUI.

## Build 28 · Thêm loa Multiroom bằng IP

Bật nhận Multiroom trên loa đích. Trên Echo, mở **Multiroom → Phát âm thanh Multiroom**. Nếu quét mDNS không thấy loa, nhập IPv4 của loa nhận cùng mạng, bấm **Thêm bằng IP** rồi **Phát Multiroom tới các loa đã chọn** để lưu nhóm. Chờ loa sẵn sàng rồi phát bài mới.

Khi thiếu kết quả mDNS, Echo kiểm tra từng IP đã chọn qua TCP 9850 và thử lại sau 15 giây. Mở **Nhật ký → Multiroom** để xem kết quả. Nếu mạng chặn kết nối giữa các thiết bị, thêm IP cũng không khắc phục được.

## Build 26 · Bluetooth và nhật ký Google STT

- Trong tab Nhạc, mở Bluetooth, chọn thiết bị đang kết nối rồi bấm **Học nút**. Nhấn nút trên thiết bị trong 20 giây, điền **Tên Nút**, chọn chức năng và lưu. Chỉ học được nút gửi lệnh AVRCP tới Echo.
- Chọn **Học lại** để chuyển tên và chức năng đã lưu sang nút khác trên cùng thiết bị. Bấm **Lưu** để xác nhận. Nếu nút mới đã có cấu hình, cả hai nút giữ nguyên.
- Khi Google REST trả lỗi, xem **Nhật ký → Google STT** để biết mã HTTP và hướng xử lý. Với `403 BILLING_DISABLED`, bật thanh toán cho dự án Google Cloud rồi thử lại sau vài phút.
- Khi tìm loa Multiroom, Echo gửi lại truy vấn mDNS và mở thêm cổng tạm để nhận phản hồi trực tiếp. Nếu thấy 0 thiết bị, kiểm tra hai loa cùng mạng con, mạng khách, cách ly Wi-Fi và multicast UDP 5353. Nếu chỉ thấy VBot, bật nhận Multiroom trên loa đích. Xem bộ lọc mDNS trong Nhật ký.
- Sửa lỗi bộ cài Windows từ chối nâng cấp một số bản đã ký, bao gồm Build 25.
- Đã bỏ nút Tệp trên loa. YouTube và Zing MP3 không còn dùng liên kết cũ với tệp nội bộ. Bạn vẫn có thể phát tệp từ bộ nhớ loa.

- Sau khi quét, đợi 4 giây, mở **Nhật ký → mDNS** và gửi các dòng mDNS để chẩn đoán. `live` là dịch vụ vừa phản hồi, `cached` là dữ liệu còn lưu. `dns_responses` đếm tất cả phản hồi mDNS, `live_services` chỉ đếm dịch vụ VBot vừa thấy. Nhật ký có địa chỉ IP nội bộ.

## Build 25 · Điều khiển nhạc trên Echo

- Kéo thanh **Âm lượng loa** dưới các nút phát nhạc. Mức âm lượng đồng bộ với tab **Điều khiển**.
- Bật hoặc tắt **Tải trọn bài trước khi phát** rồi chờ **Đã lưu trên loa**. Echo giữ lựa chọn sau khi khởi động lại. Giữ trang mở khi tải và khi phát hàng đợi ở chế độ này.
- **HTTP Range** đang thử nghiệm và mặc định tắt. Khi có công tắc, bật để thử tua xa hơn dải vàng. Echo chỉ hiện lựa chọn cho một số MP3 dưới 8 MiB có khung kích thước cố định và máy chủ quảng bá hỗ trợ đọc từng đoạn với ETag mạnh. Nếu máy chủ từ chối, hãy tua trong dải vàng.

## Build 24 · Tua nhạc và phát trực tiếp trên Echo

- Trong chế độ VBot, Echo vẫn phát tệp đã lưu trên loa khi mất kết nối VBot Server và tự thử kết nối lại.
- Trong **Nguồn nhạc**, chọn **Liên kết MP3 trực tiếp** và nhập địa chỉ HTTPS công khai của tệp bạn có quyền phát.
- Thanh xanh hiển thị phần đã phát. Dải vàng cho biết phần đã tải. Kéo quá dải vàng sẽ tua đến cuối phần đã tải ngay khi thả tay.
- Với YouTube, Zing MP3 và thư viện máy chủ, bạn vẫn cần VBot Server. Bật **Tải trọn bài trước khi phát** để tua toàn bài sau khi tải xong. Giữ trang mở trong lúc tải và khi phát hàng đợi ở chế độ này.

## Build 23 · Đồng bộ âm lượng Bluetooth hai chiều

Mở **Nhạc, Bluetooth, Airplay → Bluetooth**. Giảm âm lượng trên Echo và điện thoại rồi bật **Đồng bộ âm lượng Bluetooth hai chiều**. Với điện thoại hỗ trợ âm lượng tuyệt đối qua AVRCP, bạn có thể chỉnh âm lượng chung từ điện thoại hoặc Echo. Loa lưu lựa chọn này sau khi khởi động lại.

Mặc định công tắc tắt để bạn chỉnh riêng hai mức âm lượng. Cả hai chế độ đều dùng SBC.

## Build 22 · Nhận diện model Echo

WebUI dùng thông tin từ VBot_Client_Info để hiển thị tên loa trên tiêu đề, tab trình duyệt và mục thiết bị. Nếu chưa nhận diện được model, giao diện hiển thị **Amazon Echo**. Tên model không xác nhận khả năng tương thích phần cứng.

## Build 21 · Kết Nối Ra Loa Bluetooth Ngoài

Trong chế độ VBot, bật ghép đôi trên loa ngoài. Mở **Nhạc, Bluetooth, Airplay → Bluetooth → Kết Nối Ra Loa Bluetooth Ngoài**, tìm loa và nhấn **Kết nối** cạnh tên thiết bị. Dưới thanh điều khiển nhạc, chọn **Nguồn phát đầu ra** để chuyển giữa Echo và loa ngoài.

Bạn có thể phát nhạc từ điện thoại qua Echo tới loa Bluetooth. Bản này bỏ giới hạn âm lượng thử nghiệm. **Hạ âm lượng loa ngoài trước khi phát**, sau đó tăng dần. AirPlay 2 vẫn phát trên Echo.

## Build 20 · Tùy chọn Bluetooth

Trong **Nhạc, Bluetooth, Airplay → Bluetooth**, loa lưu riêng hai lựa chọn. Tự kết nối lại với thiết bị gần nhất mặc định tắt. Hiển thị tên khi chưa kết nối mặc định bật. Khi ẩn tên, chọn **Ghép đôi trong 2 phút** để tìm loa. Trong lịch sử ghép đôi, tên thiết bị đang kết nối có màu xanh lá.

## Build 19 · Nhận nhạc Bluetooth trên Amazon Echo 2

1. Tải cả thư mục Echo_Dot về Windows. Đặt Install_VBot_Echo.bat, VBot_Echo_Dot.zip và SHA256SUMS cùng thư mục. Giữ nguyên tên ZIP và không giải nén thủ công.
2. Dừng nhạc và rời Multiroom. Trên loa, mở Gamer92000 ở cổng 28931 → System → Debug access, nhấn nút ● để xác nhận. Chạy Install_VBot_Echo.bat rồi nhập IP của loa. Ghi lại đường dẫn sao lưu nếu có.
3. Khởi động lại loa sau khi cài và tắt Debug access. Mở cổng 8081 → Điều khiển, chọn kết nối tới VBot Assistant, nhập địa chỉ máy chủ và tên Client rồi lưu. Ở chế độ Gamer92000, loa dùng Bluetooth gốc.
4. Mở **Nhạc, Bluetooth, Airplay** → Bluetooth → Ghép đôi trong 2 phút. Trên điện thoại chọn tên Client hoặc VBot Assistant Echo kèm bốn ký tự cuối của địa chỉ Wi-Fi. Bắt đầu ở âm lượng thấp. Bộ nhận dùng SBC.
5. Theo mặc định, khi không có điện thoại kết nối, Echo hiển thị tên Bluetooth. Khi đã kết nối, loa ẩn tên khỏi danh sách tìm kiếm mới. Thiết bị đã lưu có thể vẫn hiện tên. Chỉ cho phép ghép đôi mới trong cửa sổ 2 phút. Xem tên, địa chỉ và trạng thái của tối đa 8 thiết bị ở mục Bluetooth. Chọn **Quên thiết bị** và xác nhận để xóa một thiết bị. Nếu cần kết nối lại, hãy quên loa trên điện thoại rồi ghép đôi lại.
6. Dùng thanh nhạc hoặc trình phát Home Assistant để chuyển bài, tạm dừng, phát tiếp và dừng. Dừng giữ kết nối. Chọn Ngắt điện thoại khi cần. Không hỗ trợ tua Bluetooth hoặc gọi điện. Xem Nhật ký → Bluetooth hoặc AirPlay 2 khi cần kiểm tra.

OTA cũ chỉ thay các ứng dụng, chưa cài bộ nhận và phần khởi chạy. Sau khi nâng cấp qua ADB, các gói OTA có chữ ký từ Build 19 có thể thay bộ nhận đã cài và giữ các thiết bị ghép đôi. Nếu Gamer92000 thay toàn bộ hassmic.conf, cần kiểm tra lại phần khởi chạy VBot.

Chỉ bật bộ nhận riêng trên Echo 2 (radar_puffin). Các model khác vẫn dùng Bluetooth gốc. AirPlay 2 cần plugin riêng trong Gamer92000.

## Build 18

Đồng bộ tối đa 20 playlist với VBot Ultimate Card, hiển thị trạng thái AirPlay 2 và bổ sung hiệu ứng nhạc. AirPlay 2 cần plugin trong Gamer92000.

**WiFi Manager trên Amazon Echo 2** cần trình khởi chạy mới. Nếu nâng cấp từ Build 17, chạy lại `Install_VBot_Echo.bat` qua ADB và khởi động lại dịch vụ satellite theo hướng dẫn. Cập nhật từ WebUI không thay trình khởi chạy.

## Build 17

Echo Build 17 · Nghe tiếp khi bật Hội thoại trong lúc phát nhạc. Dừng nhạc không đọc lời xác nhận. Cải thiện Google STT, thêm lịch khởi động lại và kiểm tra cấu hình khi nâng cấp qua ADB.

## Build 16

- Khi đổi âm lượng qua API, MQTT hoặc WebUI, Echo yêu cầu Gamer92000 phát tiếng tút nếu đã bật âm báo phím âm lượng. Loa giữ im lặng khi mức âm lượng không đổi, về 0 hoặc đang bật Không làm phiền.
- Trong **Nhạc → Bluetooth · AirPlay 2**, các tùy chọn Bluetooth hiển thị theo khả năng của firmware.
- Nếu bộ OTA cũ từ chối cập nhật trên firmware Gamer92000 khác bản đã thử, bật Debug access và chạy lại `Install_VBot_Echo.bat` qua ADB một lần với gói Build 16. Sau đó khởi động lại satellite và kiểm tra phiên bản. Bộ OTA mới phân biệt lỗi từ chối gói và khôi phục bản trước.

## Build 15

Cài mới không yêu cầu nhập mật khẩu. WebUI mở trên cổng 8081. Chỉ dùng trong mạng tin cậy vì bất kỳ ai truy cập được loa đều có thể thay đổi cấu hình. Để bảo vệ loa, mở **Thiết Bị/Nâng Cấp → Mật khẩu và đăng nhập**, nhập mật khẩu mới hai lần rồi chọn **Đặt mật khẩu và bật đăng nhập**. Cập nhật loa đã cài giữ nguyên thiết lập đăng nhập.

## Bản thử Build 14

Trong **Multiroom → Phát âm thanh Multiroom**, chọn loa nhận và bấm **Phát Multiroom tới các loa đã chọn** trước khi mở bài. Echo tự gửi cả nhạc và câu trả lời. Bấm **Dừng phát nhóm, chuyển nhạc về loa chủ** để ngừng chia sẻ. Echo đợi nhóm chuẩn bị xong rồi áp dụng thời điểm phát của gói đầu tiên. Độ trễ phần cứng có thể khác nhau giữa các loa.

## Bản thử Build 13

Từ Build 13, POST `/api/tts` trả HTTP 202 với `{"success":true}` khi loa nhận yêu cầu. Khi bị từ chối, xem trường `error` trong phản hồi, ví dụ `{"success":false,"error":"invalid_text"}`. Kiểm tra Nhật ký để biết loa đã đọc xong chưa.

Các lệnh TTS, âm lượng, mic, phát nhạc và Multiroom trong mạng LAN không cần khóa hay cookie kể cả khi bật đăng nhập WebUI. Mọi thiết bị cùng mạng có thể điều khiển loa. Chỉ dùng trong mạng tin cậy và không mở cổng 8081 ra Internet. Đăng nhập vẫn bảo vệ giao diện và các tác vụ quản trị.

Vào **Thiết Bị/Nâng Cấp → API VBot** để chọn lệnh mẫu cURL hoặc PowerShell. Với thông báo TTS, lưu khóa Google Cloud TTS trên loa trước. Có thể gửi văn bản UTF-8 tối đa 800 byte qua POST `/api/tts` hoặc MQTT `<tên client>/script/vbot_tts/set` với retain tắt.

Khi tua cùng một bài từ WebUI hoặc MQTT, Echo giữ phiên phát để tránh tắt LED. Để xem ảnh bìa trong Home Assistant, dùng VBot Custom Component 1.22.0 trở lên. Echo gửi ảnh bìa qua MQTT nếu nguồn nhạc có ảnh. Khi nhận Multiroom, thông tin nghệ sĩ, vị trí phát và thời lượng phụ thuộc vào loa chủ.

Trong tab **Nhạc**, chọn **Hẹn giờ dừng nhạc** để loa tự dừng sau 5–180 phút ngay cả khi đóng trình duyệt. Mục **Đã nghe trên trình duyệt này** lưu tối đa 20 bài. Khi phát lại bài hỗ trợ tua, bạn có thể chọn vị trí đã lưu.

Nếu loa khác chưa tìm thấy Echo trong Multiroom, bật nhận Multiroom trên Echo và quét lại từ loa chủ. Build 13 tự đọc lại địa chỉ MAC Wi-Fi khi thiếu mã nhận dạng lúc khởi động.

Trong tab **Nhạc**, mở **Bluetooth · AirPlay 2**, chọn **Liên kết Gamer92000** và nhấn nút dấu chấm trên loa khi có yêu cầu. Chỉ bật bộ nhận AirPlay khi đã cài plugin qua Gamer92000. Dấu sao lưu tối đa 50 bài yêu thích trong trình duyệt. Danh sách này không chứa tệp nhạc.

Cập nhật VBot Server có hỗ trợ `protocol_version` và `capabilities` trước khi cài Echo Build 14 để dùng đầy đủ lệnh mic, hàng đợi và hội thoại.

## Kiểm tra Echo trước khi cài

**Bộ cài Windows cho phép thử trên mọi model Echo đã root và có Gamer92000.** Chỉ Amazon Echo 2 XC56PY với Gamer92000 2026.12.28.012431 đã được kiểm thử. Với model hoặc bản khác, nhập `y` để tiếp tục, Enter hoặc `N` để hủy. Tải lại BAT và ZIP mới nhất, tránh dùng ZIP cũ cạnh BAT.

1. Tải riêng [Check_VBot_Echo.bat](https://raw.githubusercontent.com/marion001/VBot_Client_Offline/main/SOCKET_CONNECTION/Echo_Dot/Check_VBot_Echo.bat) trên Windows. Không cần Python hoặc ZIP. Nếu thiếu ADB, công cụ tải Android Platform-Tools từ Google.
2. Trong mạng LAN tin cậy, mở `http://IP-LOA:28931/#/system`, bật Debug access và xác nhận trên loa. Chạy BAT, nhập IPv4 của loa. Chỉ dùng với thiết bị của bạn đã có ADB qua cổng 5555.
3. Tắt Debug access sau khi kiểm tra. Mở `%LOCALAPPDATA%\VBotEcho` và xem tệp `Echo-*.json` trước khi chia sẻ. Nếu ADB offline, mở lại Debug access rồi chạy lại.
4. `research_only` là cảnh báo, bạn vẫn có thể cài thử. `matches_build4_precheck` chỉ cho biết các điều kiện sơ bộ phù hợp. Cần xác nhận thực tế mic, loa, LED và phím. Xem thêm [danh sách thiết bị Gamer92000](https://github.com/Gamer92000/echo-dot-assist#supported-echos).

Công cụ chỉ đọc thông tin kỹ thuật trên loa. Báo cáo gồm mã thiết bị, ABI, SDK, phiên bản, dấu hiệu cấu hình Wyoming, thành phần hiện có, đầu vào, khả năng phím và thiết bị âm thanh. Công cụ không ghi âm, không lưu nội dung cấu hình, mật khẩu, IP hay số serial vào báo cáo và không tự gửi dữ liệu.

## Amazon Echo 2

**VBot Client đã chạy ổn định trong các lượt kiểm thử thực tế trên Amazon Echo 2** (`radar_puffin`) với Gamer92000 OTA `2026.12.28.012431`. Đã thử kết nối VBot Server, hội thoại, điều chỉnh âm lượng, phát nhạc và nhận Multiroom. Kết quả này áp dụng cho mẫu loa và phiên bản OTA nêu trên.

Dùng Echo làm loa client của VBot Assistant qua Wi-Fi. Có thể chuyển về chế độ Gamer92000 trong tab **Điều khiển**.

**Điều kiện chạy** — Cần ADB root được chủ loa cho phép, môi trường [Gamer92000](https://github.com/Gamer92000/echo-dot-assist) có runas, hassmic và cấu hình khởi động phù hợp. Gói ARMv7 có thể không chạy trên loa khác. Kiểm tra mic, LED và phím sau cài. Giữ đường dẫn Backup. Bộ OTA từ Build 27 chỉ cảnh báo khi thiếu hoặc chưa xác nhận phiên bản Gamer92000. Nếu loa báo “Không đọc được phiên bản Gamer92000 hợp lệ”, hãy bật Debug access, chạy lại Install_VBot_Echo.bat từ bộ cài Build 27 trở lên qua ADB một lần rồi khởi động lại satellite. Mở Nhật ký → Cập nhật để kiểm tra. Các bước tải gói được lưu trong trình duyệt, loa lưu 24 bước cài đặt gần nhất.

[**Tải gói VBot Echo ARMv7**](./VBot_Echo_Dot.zip) · [SHA-256](./SHA256SUMS) · [English](./README_EN.md) · [Thông tin phiên bản](./Version.json)

> Bản thử nghiệm. Đã thử nâng cấp trên loa có VBot Q4. Quy trình cài lần đầu mới được kiểm tra điều kiện đầu vào, chưa chạy trọn vẹn trên loa chỉ có Gamer92000. Sao lưu trước khi thay đổi. Không mở ADB hay các cổng WebUI ra Internet.

## WiFi Manager · Đổi mạng Wi-Fi cho Echo

Trên loa hỗ trợ WiFi Manager, nếu không kết nối được mạng đã lưu sau 90 giây, Echo sẽ phát Wi-Fi tạm `VBot_Assistant_Echo_XXXX`. Bốn ký tự cuối tùy từng loa, ví dụ `VBot_Assistant_Echo_07A6`.

1. Kết nối điện thoại với Wi-Fi tạm của Echo bằng mật khẩu mặc định **vbot1234** (WPA2). Giữ kết nối khi điện thoại báo không có Internet.
2. Chọn **Đăng nhập mạng** hoặc mở [http://192.168.4.1/](http://192.168.4.1/) nếu trang không tự mở.
3. Chọn Wi-Fi mới hoặc nhập tên mạng ẩn, nhập mật khẩu của mạng đó rồi bấm **Kết nối loa**.

Chỉ thiết lập ở nơi tin cậy vì các loa dùng chung mật khẩu AP mặc định.

## Âm lượng tổng

Từ WebUI 31/12/2026-2 và bridge đi kèm, câu trả lời, TTS và nhạc VBot dùng mức âm lượng tổng của Echo. Thanh chỉnh riêng đã được bỏ. Cấu hình cũ vẫn đọc được và không làm giảm tín hiệu. Phần bù dB của Multiroom được giữ riêng. Người dùng bản trước cần chạy bộ cài Windows để cập nhật cả bridge.

## Cập nhật chương trình từ WebUI · Beta Build 26

**WebUI 02/01/2027-3** · Đã thử nâng cấp Build 1 → Build 2 trên Amazon Echo 2 bằng gói ký cục bộ. Đã thử cài lại Build 4 qua GitHub trên Echo 2. Việc cài mới trên loa chỉ có Gamer92000 vẫn cần kiểm thử thực tế.

| Tình trạng | Thực hiện |
|---|---|
| Chưa có VBot hoặc đang dùng Q4 chưa hỗ trợ OTA | Chạy bộ cài Windows bên dưới một lần. Sau khi thành công, khởi động lại satellite hoặc loa. |
| Đã có OTA | Vào **Thiết Bị/Nâng Cấp → Kiểm tra cập nhật**. Không cần mở ADB để nâng cấp chương trình thường kỳ. |
| Không biết loa đã có OTA chưa | Mở `http://IP-LOA:8081/api/ota`. Nếu trả về `enabled: true`, kiểm tra số `build`. Nếu gặp HTTP 404, dùng bộ cài Windows. |

1. Mở `http://IP-LOA:8081/` trên mạng LAN tin cậy. Chọn chế độ VBot, kết thúc hội thoại, dừng nhạc và rời phòng Multiroom.
2. Trong **Thiết Bị/Nâng Cấp**, nhấn **Kiểm tra cập nhật**. Trang tự kiểm tra sau 2 giây và chỉ hiện thông báo nếu có bản mới. **Cập nhật chương trình VBot Echo Dot** cài cả chương trình và WebUI, kể cả khi trùng build. Loa dùng bộ xác minh Build 2 cần chạy lại bộ cài Windows qua ADB một lần để cài lại cùng build. Từ Build 6, nếu GitHub có build thấp hơn, đọc kỹ số build và xác nhận trước khi hạ bản. Cần cài bộ xác minh Build 6 qua ADB một lần. Bản cũ có thể yêu cầu lại mật khẩu OTA.
3. Chọn cập nhật chương trình và xác nhận. Từ Build 5, OTA dùng quyền truy cập WebUI và không hỏi mật khẩu riêng. Khi tắt đăng nhập, bất cứ ai truy cập được trang cũng có thể cài lại gói đã ký và làm loa khởi động lại. Build 4 có thể hỏi mật khẩu lần cuối khi nâng lên Build 5. Cổng 8081 dùng HTTP. Không dùng Wi-Fi công cộng hoặc chuyển tiếp cổng ra Internet.
4. Trình duyệt tải `VBot_Echo_Dot.zip` và `VBot_Echo_Dot.zip.sig` từ GitHub rồi gửi đến loa. Giữ nguồn và kết nối mạng. Loa xác minh chữ ký, model, phiên bản nền và số build trước khi cài.
5. Sau khi trang tự tải lại, kiểm tra số build và thử đánh thức loa. Trạng thái `installed` xác nhận cài thành công. Nếu thấy `rejected`, kiểm tra phiên bản, dung lượng và gói tải. Nếu thấy `recovered`, kiểm tra build đang chạy trước khi thử lại. Không ngắt nguồn khi hiện `queued` hoặc `installing`.

Gói OTA thay `bridge`, `web`, `cloud` và `lan`. VBot tự khởi động lại và giữ cấu hình. Trang tích hợp trong gói thay thế giao diện đã tải riêng. Bộ cài giữ tạm các tệp chương trình cũ để phục hồi nếu khởi động lỗi. Không có bản sao WebUI riêng. OTA không thay Gamer92000, trình khởi chạy hoặc công cụ xác minh.

## Tương thích Gamer92000

Bản OTA hiện tại 2026.12.28.012431 · Đã kiểm thử trên Echo 2 2026.12.28.012431

Đây là mốc OTA khi đóng gói bản Beta 02/01/2027-3. Vào **Thiết Bị/Nâng Cấp → Tương thích Gamer92000** để đối chiếu. Bộ cài Windows hỏi xác nhận nếu OTA khác mốc này.

## Cài nhanh trên Windows 10/11

[**Tải Install_VBot_Echo.bat**](https://raw.githubusercontent.com/marion001/VBot_Client_Offline/main/SOCKET_CONNECTION/Echo_Dot/Install_VBot_Echo.bat)

1. Sao lưu cấu hình nếu đã có VBot. Dừng nhạc, rời phòng Multiroom và chọn chế độ VBot nếu đang dùng Q4.
2. Tải BAT bằng **Download raw file**. Để dùng gói có sẵn, đặt `VBot_Echo_Dot.zip` và `SHA256SUMS` cùng bản cạnh BAT. Muốn tự lấy bản mới trên GitHub, chỉ giữ BAT trong thư mục riêng. Nếu thiếu ZIP, bộ cài tự tải từ GitHub và kiểm tra SHA-256.
3. Nhấp đúp BAT, nhập **IP của loa** như `192.168.1.50`, nhấn Enter. Không thêm http hoặc cổng. Chế độ này tự cài hoặc nâng cấp sau khi kiểm tra.
4. Nếu ADB chưa kết nối, trang Gamer92000 mở ở cổng 28931. Bật **Debug access**, xác nhận bằng nút vật lý trên loa rồi quay lại cửa sổ cài đặt nhấn Enter.
5. Cài mới không cần nhập mật khẩu WebUI. Ghi lại đường dẫn Backup. Sau khi báo hoàn tất, khởi động lại satellite hoặc loa nếu được nhắc, mở `http://IP-LOA:8081/`, làm theo mục 5 rồi tắt Debug access.

BAT tìm Python 3.10+, thử cài Python 3.12 bằng WinGet nếu thiếu, tải ADB từ Google nếu cần. Tệp hỗ trợ được lưu ở `%LOCALAPPDATA%\VBotEcho`. Cần Internet cho thành phần chưa có. Nếu thiếu WinGet, cài Python theo mục 2 rồi chạy lại BAT.

Muốn kiểm tra trước mà chưa ghi lên loa, mở PowerShell tại thư mục chứa BAT và chạy lệnh sau.

~~~powershell
.\Install_VBot_Echo.bat --check
~~~

Các mục 1–4B bên dưới dành cho cách cài thủ công. Nếu BAT đã hoàn tất, chuyển thẳng đến mục 5.

## 1. Chọn cách nạp

| Tình trạng loa | Cách thực hiện |
|---|---|
| Mở được trang Gamer92000 ở cổng 28931, chưa cài VBot | Làm mục 2, 3 rồi **4A** |
| Đang chạy VBot Q4 ở cổng 8081 | Sao lưu, làm mục 2, 3 rồi **4B** |
| Chỉ có Alexa hoặc chưa biết mã loa | Dừng lại. Kiểm tra dự án Gamer92000 và mã thiết bị trước khi tiếp tục |
| Cổng 8081 mất sau khi nâng cấp Gamer92000 | Xem mục 8 trước khi thử cài lại |

## 2. Chuẩn bị máy tính và loa

1. Cắm nguồn ổn định. Máy tính, loa và VBot Server phải truy cập được nhau trong mạng LAN. Tránh Wi-Fi khách có cách ly thiết bị. Tìm IP của Echo trong danh sách DHCP trên router.
2. Nếu đã có VBot, vào **Thiết Bị/Nâng Cấp → Tương thích Gamer92000**, tải bản sao lưu. Ghi riêng địa chỉ máy chủ. Giữ bản gốc thông tin đăng nhập và JSON Google ở nơi an toàn.
3. Dừng nhạc và thoát phòng Multiroom. Khi nâng cấp Q4 hãy chọn chế độ VBot, chờ kết nối ổn định.
4. Cài [Python 3.10 trở lên](https://www.python.org/downloads/) và [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools). Trên Windows, thêm thư mục chứa adb.exe vào PATH rồi mở lại PowerShell.
5. Tải tệp ZIP phía trên và tệp SHA256SUMS vào cùng thư mục. Trong PowerShell tại thư mục tải xuống, chạy các lệnh sau. Nếu tải từ GitHub, dùng nút **Download raw file** để lấy đúng tệp.

~~~powershell
$zip = 'VBot_Echo_Dot.zip'
$expected = ((Get-Content .\SHA256SUMS -First 1) -split '\s+')[0]
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $expected) { throw 'Sai SHA-256. Hay tai lai goi.' }
Expand-Archive -LiteralPath $zip -DestinationPath .\EchoBeta
Set-Location .\EchoBeta
python --version
adb version
~~~

Nếu EchoBeta đã tồn tại, dùng một thư mục trống khác. Nếu Windows chỉ nhận lệnh py, thay python bằng py trong toàn bộ hướng dẫn. Các lệnh Python bên dưới chạy tại thư mục có **scripts**, **web-arm**, **vbot-lan** và **SHA256SUMS**.

## 3. Kết nối ADB

Ví dụ Echo có IP **192.168.1.50**, máy chủ VBot có IP **192.168.1.10**. Hãy thay bằng địa chỉ thật. Đừng dùng IP máy chủ cho lệnh adb.

1. Mở http://192.168.1.50:28931/#/system trên trình duyệt.
2. Bật **Debug access** và xác nhận bằng nút vật lý theo hướng dẫn trên loa. Chỉ mở khi cần. Nếu phiên hết hạn, mở lại và kết nối lại.
3. Trong cùng cửa sổ PowerShell, chạy lần lượt.

~~~powershell
$ip = '192.168.1.50'
$serial = "${ip}:5555"
adb connect $serial
adb devices
adb -s $serial shell getprop ro.product.device
adb -s $serial shell id -u
adb -s $serial shell cat /data/local/hassmic/ota/current/VERSION
adb -s $serial shell df /data
~~~

Chỉ tiếp tục khi thấy đúng loa ở trạng thái **device**, UID **0** và đủ dung lượng trống cho ứng dụng cùng bản sao lưu. Nếu chưa được cấp quyền, dừng lại. Không sửa mã thiết bị để vượt kiểm tra.

## 4A. Cài lần đầu trên nền Gamer92000

Kiểm tra trước, chưa ghi dữ liệu.

~~~powershell
python scripts/install_echo.py $serial
~~~

Chỉ chạy tiếp khi nhận **Ready. Use --apply for first installation.**

~~~powershell
python scripts/install_echo.py $serial --apply
~~~

- Cài mới không cần nhập mật khẩu. Có thể bật đăng nhập sau trong WebUI.
- Công cụ kiểm tra gói, chuyển tệp qua ADB, tạo thông tin đăng nhập, lưu cấu hình Gamer92000 cũ rồi bổ sung đoạn khởi chạy VBot. Ghi lại đường dẫn **Stage** và **Backup**.
- Khi thấy **Hook restored. Restart the satellite when ready.**, khởi động lại satellite từ giao diện Gamer92000 hoặc khởi động lại loa khi thuận tiện. Nếu có lỗi, giữ nguyên phiên và xem mục 8.
- Mở http://192.168.1.50:8081/ và đăng nhập. Lần đầu mặc định vẫn là Gamer92000. Chuyển sang mục 5.

## 4B. Nâng cấp từ VBot Q4

Không chạy 4A nếu đã có VBot. Kiểm tra trước.

~~~powershell
python scripts/upgrade_rooms.py $serial
~~~

Nếu hiện **Pending** cùng danh sách thành phần, chạy lệnh sau. Nếu hiện **Native Q4 Multiroom already installed**, bỏ qua lệnh này.

~~~powershell
python scripts/upgrade_rooms.py $serial --apply
~~~

Ghi lại các đường dẫn Backup được in ra. Khi thấy thông báo Restart satellite, khởi động lại satellite hoặc loa để kích hoạt trình cập nhật. Mở lại WebUI rồi kiểm tra /api/ota.

Giao diện được nhúng sẵn. Không cần tạo khóa ký hoặc chạy update_ui.py.

## 5. Kết nối máy chủ VBot Assistant

1. Trên máy chủ, bật **Streaming Audio Server** trong Config.php, lưu và khởi động lại VBot. Dùng bản máy chủ hỗ trợ stt_text và điều khiển Echo. Cổng WebSocket mặc định là 5003.
2. Trên trang Echo ở cổng 8081, vào **Điều khiển → Chế độ sử dụng → Kết nối tới máy chủ VBot Assistant**.
3. Nhập địa chỉ WebSocket, ví dụ **ws://192.168.1.10:5003**. Dùng IPv4 của máy chủ. Đặt tên riêng như **echo_phong_khach** gồm chữ không dấu, số và dấu gạch dưới, tối đa 48 ký tự.
4. Lưu và chờ loa kết nối lại. Xem nhật ký xác nhận cấu hình. Trên WebUI máy chủ mở VBot Client, kiểm tra đúng tên, mic, hội thoại và âm lượng.
5. Muốn trở về ESPHome/Wyoming, chọn **Gamer92000**, lưu rồi chờ dịch vụ chuyển chế độ. Trang gốc ở cổng 28931.

## 6. Thử sau khi nạp

| Thao tác | Kết quả cần kiểm tra |
|---|---|
| Mở http://192.168.1.50:8081/VBot_Client_Info | JSON nhận diện đúng loa và phiên bản |
| Nhấn Đánh thức hoặc nút chấm rồi hỏi “Mấy giờ rồi?” | Loa trả lời. Nếu bật hội thoại, im lặng lượt kế để trở lại chờ |
| Nói “Giảm âm lượng” rồi “Dừng phát” | Lệnh tác động lên đúng Echo, giữ nguyên âm lượng loa chủ |
| Đang nghe nhạc, nhấn chấm rồi im lặng | LED chuyển sang nghe, sau đó nhạc phát tiếp nếu nguồn hỗ trợ |
| Mở Nhạc, chọn nguồn, tìm tên bài và chọn kết quả | Hiển thị tên bài và trạng thái phát. Nguồn trực tuyến cần máy chủ tương thích |
| Bật nhận Multiroom, thêm Echo vào phòng từ loa chủ | Kiểm tra tên phòng, trạng thái nhận, thời gian và số gói bị mất |

**Giọng nói.** Nếu dùng Google Cloud STT/TTS trực tiếp, cấu hình từng mục với thông tin Google của bạn rồi lưu. Không gửi tệp khóa hoặc nhật ký chứa hội thoại lên GitHub. Nếu mic bị tắt bằng phần cứng, mở lại bằng nút mic trên loa.

**Nút nhấn.** Đặt thao tác chung trước rồi chọn từng trạng thái để ghi đè. Có 8 trạng thái với 12 vị trí cấu hình mỗi trạng thái. Tránh gán trùng nhấn đôi hoặc ba lần với chức năng gốc. Thử ở mức âm lượng thấp.

**Nhạc và phòng.** MP3 hợp lệ dưới 8 MiB có thể tua sau khi nhận đủ vào RAM. Khi thanh tua bị khóa, chờ tải xong hoặc điều khiển ở nguồn phát. Bắt đầu với 0 dB và 0 ms. Nếu Echo phát muộn, tăng bù trễ từng bước nhỏ. Với cùng nguồn và mã luồng, bộ nhận có thể tự nối lại trong 90 giây sau gói cuối nếu phòng chưa bị dừng.

## 7. Kết thúc và sao lưu

Vào **Thiết bị** để tải bản sao lưu cấu hình. Bản sao lưu chỉ gồm một số tùy chọn như tên, chế độ, WebSocket, hội thoại và âm lượng. Không gồm mật khẩu và khóa Google. Khi phục hồi, nhập bản sao lưu, kiểm tra máy chủ trong Điều khiển và lưu lại.

~~~powershell
adb disconnect $serial
~~~

Tắt Debug access trên trang Gamer92000. Lệnh disconnect chỉ ngắt máy tính hiện tại.

## 8. Xử lý lỗi và khôi phục

| Thông báo hoặc hiện tượng | Cách xử lý |
|---|---|
| adb không được nhận diện | Kiểm tra PATH, mở lại PowerShell và chạy adb version |
| offline / connection refused | Kiểm tra IP, mạng LAN, mở lại Debug access và xác nhận trên loa |
| Existing installation or incomplete directory | Không ghi đè. Nếu loa chạy Q4, xem 4B. Nếu cài dở, giữ đường dẫn Stage và kiểm tra trước khi thử lại |
| Unknown base / Unsupported Gamer92000 version | Dừng tại đây, ghi lại phiên bản và thông báo. Không bỏ kiểm tra |
| Leave the room first | Rời phòng từ máy chủ và chờ Echo ngừng nhận |
| Không có dịch vụ nút | Chọn chế độ VBot, chờ dịch vụ ổn định rồi kiểm tra lại |
| Không thấy WebUI | Kiểm tra lại IP sau khởi động, dùng HTTP cổng 8081 và kiểm tra hook bên dưới |
| stt_text được xác nhận như cấu hình | Cập nhật VBot Server hỗ trợ Echo rồi khởi động lại máy chủ |

**Sau nâng cấp Gamer92000**, kiểm tra lại mã máy, phiên bản và cấu trúc khởi động trước khi sửa. Lệnh kiểm tra sau dành cho loa đã cài đầy đủ.

~~~powershell
adb -s $serial shell /system/bin/sh /data/local/vbot-echo/recover-echo.sh check
~~~

Nếu báo **Missing VBot startup hook** và đúng bản Gamer92000 được hỗ trợ, chạy lệnh sau, ghi lại bản sao lưu rồi khởi động lại satellite. Nếu báo hook đã tồn tại, không chạy restore.

~~~powershell
adb -s $serial shell /system/bin/sh /data/local/vbot-echo/recover-echo.sh restore
~~~

**Nếu muốn quay lại sau nâng cấp Q4**, chỉ dùng đường dẫn Backup được in trong đúng lượt nâng cấp. Mở adb shell bằng lệnh dưới đây.

~~~powershell
adb -s $serial shell
~~~

Trên loa, thay tên thư mục ví dụ bằng tên bản sao lưu thật. Kiểm tra danh sách trước khi chép. Chỉ các thành phần đã thay mới có bản sao. Dừng nếu có lỗi.

~~~sh
cd /data/local/vbot-echo || exit 1
bak=rollback-rooms-THAY_BANG_MA_DA_LUU
ls -l "$bak" || exit 1
for f in bridge web lan; do
  [ -f "$bak/$f" ] || continue
  cp -p "$bak/$f" "$f.restore" && chmod 755 "$f.restore" && mv "$f.restore" "$f" || exit 1
done
sync
exit
~~~

Khởi động lại loa rồi kiểm tra lại mục 6. 

**Nếu cài lần đầu gặp lỗi sau khi đã thay cấu hình**, bản sao gốc có tên hassmic.conf.before-vbot.… trong /data/local/hassmic. Chỉ phục hồi đúng tệp ghi ở dòng Backup nếu chưa chỉnh sửa cấu hình khác sau đó. Trong adb shell, dùng các lệnh dưới đây rồi khởi động lại loa. Việc này trả lại cấu hình khởi động cũ và giữ dữ liệu VBot để kiểm tra.

~~~sh
cd /data/local/hassmic || exit 1
bak=hassmic.conf.before-vbot.THAY_BANG_MA_DA_LUU
test -s "$bak" && /system/bin/sh -n "$bak" || exit 1
cp "$bak" hassmic.conf.restore && chmod 644 hassmic.conf.restore && mv hassmic.conf.restore hassmic.conf || exit 1
sync
exit
~~~

Khi báo lỗi, cung cấp mã loa, phiên bản Gamer92000, bước đang thực hiện và dòng báo lỗi đã ẩn thông tin riêng tư. Xem giấy phép dự án nền trong LICENSE.echo-dot-assist đi kèm.

## MQTT và Home Assistant trên Echo

Mở WebUI của loa ở cổng 8081, vào **Điều Khiển** và bật **Kích hoạt MQTT**. Điền IP hoặc tên miền của broker, cổng TCP (mặc định 1883), tài khoản nếu cần và tên Client riêng cho mỗi loa. Bấm **Lưu cấu hình MQTT**. Để trống mật khẩu để giữ giá trị cũ hoặc chọn ô xóa. MQTT mặc định tắt. Chỉ dùng trong LAN tin cậy vì MQTT TCP và WebUI HTTP không mã hóa. Nên bật đăng nhập WebUI và giới hạn quyền tài khoản broker ở nhánh topic của loa.

Trong Home Assistant dùng cùng broker và custom VBot Assistant có hồ sơ Amazon Echo. Chọn thiết bị được phát hiện hoặc thêm thủ công với IP loa, cổng 8081 và đúng tên Client MQTT. Nếu đổi tên Client, cập nhật mã thiết bị tương ứng trong Home Assistant. Chọn chế độ VBot và kết nối máy chủ để sử dụng đánh thức, hội thoại và chuyển bài. Nút mic phần cứng vẫn có quyền ưu tiên.

Loa báo online/offline, âm lượng, mic, hội thoại, trạng thái giọng nói, trình phát và Multiroom. Có thể phát tiếp, tạm dừng, dừng, chuyển bài và yêu cầu đồng bộ. Lệnh MQTT chỉ điều khiển loa này. Ví dụ gửi 35 tới <client>/number/volume/set với retain tắt và đọc <client>/number/volume/state. Không dùng retain cho lệnh điều khiển.

Để trống tên Client để dùng tên mặc định theo 4 ký tự cuối của MAC Wi-Fi, ví dụ VBot_Client_Echo_07A6.

[Home Assistant · VBot Custom Component](https://github.com/marion001/VBot_Offline_Custom_Component)

## Nâng cấp từ Build 6 và điều khiển qua Home Assistant

OTA đã ký trên cổng 8081 cập nhật bridge, web, cloud và lan. Trình khởi chạy của Build 6 không thay launch.sh qua OTA. Để dùng hai nút khởi động lại, chạy Install_VBot_Echo.bat qua ADB một lần với gói mới, sau đó khởi động lại satellite. Nếu đã cập nhật OTA lên Build 7, bộ cài vẫn đối chiếu trình khởi chạy. Giữ nguyên các tệp trong settings.

Với custom 1.21.1, chọn Echo trong VBot Ultimate Card. Các tab Media, Multiroom, Điều Khiển và Trạng Thái sử dụng entity theo thiết bị. Các nút có thể hiển thị Không rõ khi chưa từng nhấn. Ngôn ngữ Google STT chỉ áp dụng khi bật Google STT. Khi dùng WebUI mở, bất kỳ ai truy cập được trang đều có thể xem mật khẩu MQTT và yêu cầu khởi động lại. Nên bật đăng nhập WebUI.

## Đọc thông báo trực tiếp trên Echo

Trong chế độ VBot, kết nối loa tới máy chủ và lưu khóa Google Cloud TTS trong tab Giọng nói. Có thể giữ âm thanh máy chủ cho hội thoại. Thông báo trực tiếp dùng giọng Google Cloud TTS đã lưu trên loa, gửi văn bản đến Google và có thể phát sinh phí. Thử bằng nút **Đọc trên loa**.

- MQTT dùng topic `<tên client MQTT>/script/vbot_tts/set`, payload văn bản UTF-8 tối đa 800 byte, retain=false. Home Assistant dùng cùng topic. Kết quả nhận lệnh ở `<tên client MQTT>/command/result`.
- API dùng POST /api/tts, nội dung text/plain UTF-8 tối đa 800 byte. Nếu bật đăng nhập WebUI, cần cookie phiên hợp lệ. Thay IP trong cả hai địa chỉ.

```bash
curl -i http://192.168.14.118:8081/api/tts -H 'Origin: http://192.168.14.118:8081' -H 'X-VBot-UI: 1' -H 'Content-Type: text/plain; charset=utf-8' --data-binary 'Kiểm tra thông báo'
```

HTTP 202 nghĩa là đã nhận lệnh. Xem Nhật ký để kiểm tra bước tạo âm thanh. HTTP 409 khi bận hoặc chưa xác nhận được chế độ Không làm phiền đã tắt, 422 khi thiếu khóa và 503 khi không liên lạc được với dịch vụ giọng nói. Không tự phát lại lệnh cũ khi kết nối lại.

Khi nhận thông báo TTS qua API hoặc MQTT, Echo tạm dừng nhạc của VBot và phát tiếp khi đọc xong. Nếu bạn đã tạm dừng nhạc từ trước hoặc chọn Dừng, loa giữ nguyên lựa chọn. Khi nhận nhạc Multiroom, loa từ chối thông báo để tránh làm lệch nhịp.
