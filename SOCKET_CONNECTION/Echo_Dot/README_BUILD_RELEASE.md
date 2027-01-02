# VBot Echo Dot · Build, ký, đóng gói và phát hành

Dành cho người bảo trì mã nguồn. Người cài loa xem [hướng dẫn sử dụng](README.md). Kho phát hành chứa chương trình đã biên dịch. Để build lại cần cây mã nguồn đầy đủ và khóa ký do người phát hành quản lý.

**Mốc tham chiếu** · Beta Build 10 · Phiên bản `01/01/2027-2` · WebUI `01/01/2027-4` · Amazon Echo 2 (`radar_puffin`) · Gamer92000 `2026.12.28.012431`. Đây là ví dụ cho quy trình, không phải số phiên bản cố định cho các lần sau.

## 1. Nhận biết thư mục và tệp

| Vị trí | Mục đích |
|---|---|
| `Desktop\VBot_Echo_Dot` | Mã nguồn. Bắt đầu các lệnh tại đây |
| `dist\staging` | Tệp trung gian của lần đóng gói thử |
| `dist\candidate` | Gói thử có chữ ký và tài liệu để kiểm tra trước phát hành |
| `dist` | ZIP, chữ ký, WebUI và SHA256SUMS do lần chạy chính thức tạo |
| `Desktop\VBot_Client_Offline\SOCKET_CONNECTION\Echo_Dot` | Thư mục công khai trong kho Git, nhánh `main` |
| `%USERPROFILE%\.vbot-echo\ui.key` | Khóa ký riêng trên Windows. Tuyệt đối không đưa vào kho Git, ZIP hoặc loa |

Dùng **PowerShell trên Windows** cho Python, đóng gói và Git. Các lệnh Linux bên dưới chạy qua WSL. Mở lại khối này sau khi đổi cửa sổ PowerShell.

```powershell
$ErrorActionPreference = 'Stop'
$src = Join-Path $env:USERPROFILE 'Desktop\VBot_Echo_Dot'
$repo = Join-Path $env:USERPROFILE 'Desktop\VBot_Client_Offline'
$rel = Join-Path $repo 'SOCKET_CONNECTION\Echo_Dot'
Set-Location -LiteralPath $src
function Assert-EchoCommand {
    if ($LASTEXITCODE -ne 0) { throw "Lenh that bai, ma $LASTEXITCODE. Dung phat hanh." }
}
git -C $repo status --short
git -C $repo branch --show-current
```

Nếu Desktop đã chuyển sang ổ khác, sửa hai biến đầu. `scripts/package_rooms.py` tự tính đường dẫn đích từ thư mục cha của mã nguồn. Giữ hai thư mục dự án cạnh nhau. Kiểm tra các thay đổi Git đang có trước khi ghi đè.

## 2. Chuẩn bị máy build lần đầu

- Windows có Git, Python 3.10 trở lên và WSL Debian hoặc Ubuntu. Cần ADB khi thử trên loa thật.
- Trong WSL cần Go theo `cloud/go.mod` (mốc Build 6 cần Go 1.25 trở lên) và trình biên dịch chéo ARM hard-float. Kiểm tra bằng `go version` trong WSL. Nếu Go chưa có trong PATH, dùng [hướng dẫn Go](https://go.dev/doc/install) hoặc thêm đường dẫn toolchain đã cài vào PATH.
- Kiểm tra `ca-certificates.crt` ở gốc mã nguồn. Tệp này được Git bỏ qua. Nếu thiếu, lấy bộ CA tin cậy của hệ thống build, không dùng khóa riêng thay thế.

```powershell
python --version
python -m pip install PyNaCl
Assert-EchoCommand
wsl -e sudo apt-get update
Assert-EchoCommand
wsl -e sudo apt-get install -y build-essential gcc-arm-linux-gnueabihf libc6-dev-armhf-cross curl ca-certificates file
Assert-EchoCommand
wsl -e bash scripts/build-deps.sh
Assert-EchoCommand
if (!(Test-Path .\ca-certificates.crt)) {
    wsl -e cp /etc/ssl/certs/ca-certificates.crt ./ca-certificates.crt
    Assert-EchoCommand
}
python -c "from pathlib import Path; from nacl.signing import SigningKey; k=SigningKey((Path.home()/'.vbot-echo/ui.key').read_bytes()); print('Public key',k.verify_key.encode().hex())"
Assert-EchoCommand
```

`build-deps.sh` chuẩn bị libsodium ARMhf và libmicrohttpd tĩnh tại `~/echo-deps`. Chỉ chạy lần đầu hoặc khi cần tạo lại thư viện. Nếu Debian thay đường dẫn gói, kiểm tra phiên bản trong script và Makefile trước khi thay đổi. Giữ tệp shell dùng LF.

**Quản lý khóa.** Lệnh trên chỉ in khóa công khai. So sánh với khóa công khai trong `scripts/package_rooms.py`, `src/ota.h` và `cloud/ota/main.go`. Khi chuyển PC, khôi phục khóa gốc từ bản sao lưu riêng được bảo vệ. Tạo khóa mới tùy tiện sẽ khiến loa hiện có từ chối gói. Không dán nội dung `ui.key` vào terminal, ảnh chụp, log hoặc tài liệu.

## 3. Tăng phiên bản trước khi build

| Tệp | Nội dung cần đối chiếu |
|---|---|
| `Version.json` | `version`, `client_build`, `ota_build`, `ui_version`, `description` |
| `src/ota.h` | `#define OTA_BUILD 6` phải bằng số nguyên `ota_build` |
| `web/vbot.html` | `id="uiVersion"` phải khớp `ui_version`. Khi đổi ngày, cập nhật cả ngày hiển thị và thuộc tính `datetime` |
| `src/client_info.h` | Ngày phiên bản do `/VBot_Client_Info` trả về |
| `src/bridge.c` | Chạy embed_echo.py để tạo src/echo_version.h từ Version.json. Dùng client_build dạng echo-7 theo ota_build. Máy chủ đọc capabilities và protocol_version để chọn tính năng. |
| `README_VI.md`, `README_EN.md` | Hướng dẫn hai ngôn ngữ, thay đổi và giới hạn kiểm thử |
| `Install_VBot_Echo.bat` trong thư mục phát hành | Cập nhật ngày ở tiêu đề khi cần. BAT này được quản lý trực tiếp ở kho phát hành |

Trường `version` nhận ngày dạng `DD/MM/YYYY` hoặc `DD/MM/YYYY-1` khi phát hành thêm trong ngày. Chạy `python embed_echo.py` để tạo lại ngày hiển thị, mã C và Go. Đuôi ngày không thay thế số `ota_build`.

Ví dụ từ Build 6 sang Build 7 cùng ngày, đặt `ota_build` và `OTA_BUILD` thành 7, đổi WebUI thành `31/12/2026-11` ở cả hai nơi. Nếu sang ngày mới, dùng ngày thực tế phát hành. Mỗi lần muốn thông báo bản mới trên loa cần **tăng số build**, kể cả khi chỉ sửa giao diện.

Giữ tên cố định `VBot_Echo_Dot.zip`. Các trường `model`, `gamer92000`, `ui_api`, `ota_api` liên quan tới xác minh và tương thích. Chỉ đổi khi đã cập nhật đồng bộ trình cài đặt, bộ xác minh và kiểm thử lại. Kiểm tra danh sách phiên bản cũ được phép nâng cấp trong `scripts/upgrade_rooms.py` khi đổi các tệp thực thi.

## 4. Build đầy đủ

Chạy tại gốc mã nguồn. Luôn nhúng HTML trước khi biên dịch web. Ép build lại để tránh sót thay đổi trong tệp header.

```powershell
python -X utf8 embed_echo.py
Assert-EchoCommand
wsl -e make -B -j2 web-arm vbot-bridge-arm
Assert-EchoCommand
wsl -e make check
Assert-EchoCommand
wsl -e make -B -j2 test-buttons test-arm test-tts
Assert-EchoCommand
```

`make check` chạy kiểm thử nhận dữ liệu trên máy build. Ba mục `test-*` chỉ biên dịch chương trình kiểm thử ARM. Chạy chúng trong môi trường kiểm thử ARM phù hợp. Không đưa các tệp này vào ZIP.

Khối sau chạy Go trong WSL, kể cả khi toolchain nằm trong thư mục cache của Go. Lưu ý `scripts/cloud-build.sh` chỉ build cloud và LAN, đồng thời chạy tidy và gofmt. Khối dưới đây build đủ ba thành phần Go mà không tự sửa mã nguồn.

```powershell
$goBuild = @'
set -eu
if ! command -v go >/dev/null; then
  for bin in "$HOME"/go/pkg/mod/golang.org/toolchain*/bin; do
    if [ -x "$bin/go" ]; then export PATH="$bin:$PATH"; fi
  done
fi
cd cloud
go version
go test -race -count=1 ./...
export CGO_ENABLED=0 GOOS=linux GOARCH=arm GOARM=7
go build -trimpath -ldflags=-s -o ../vbot-cloud .
go build -trimpath -ldflags=-s -o ../vbot-lan ./lan
go build -trimpath -ldflags=-s -o ../vbot-ota ./ota
'@
$goBuild.Replace("`r","") | wsl -e bash -s
Assert-EchoCommand
wsl -e file vbot-bridge-arm web-arm vbot-cloud vbot-lan vbot-ota
Assert-EchoCommand
```

Kiểm tra cả năm tệp đều là ELF ARM 32-bit. Không đóng gói nhầm chương trình x86-64 dùng để thử trên PC.

| Tệp build | Tên trên loa | Chức năng |
|---|---|---|
| `vbot-bridge-arm` | `bridge` | Wyoming, WebSocket, điều khiển hội thoại |
| `web-arm` | `web` | WebUI cổng 8081, phím và API |
| `vbot-cloud` | `cloud` | STT, TTS, xử lý dịch vụ đám mây |
| `vbot-lan` | `lan` | Multiroom |
| `vbot-ota` | `ota` | Xác minh chữ ký và quản lý giao dịch cài đặt |

## 5. Nén ZIP và ký bản thử

```powershell
wsl make bt-lab
python -X utf8 scripts/package_rooms.py --candidate
Assert-EchoCommand
python -m zipfile -t dist/candidate/VBot_Echo_Dot.zip
Assert-EchoCommand
python -m zipfile -l dist/candidate/VBot_Echo_Dot.zip
Assert-EchoCommand
```

Công cụ dùng ZIP DEFLATE và danh sách tệp cho phép. Tệp `Version.json` và các chương trình nằm ngay ở gốc ZIP. Bên trong có `SHA256SUMS` cho từng tệp. Bên ngoài có `SHA256SUMS` cho cả ZIP. PyNaCl tự ký Ed25519 cho ZIP và gói UI. Giới hạn hiện tại là 16 MiB cho ZIP cộng 64 byte chữ ký và 192 KiB cho gói UI.

Không dùng Send to ZIP hoặc nén cả thư mục dự án. Không thêm khóa Google Cloud, bản sao lưu, mật khẩu, `settings`, tệp kiểm thử hoặc khóa ký. Nếu thay đổi bất cứ byte nào sau khi ký, phải đóng gói lại. Đừng chạy script thiếu cả hai tham số, vì chế độ không tham số không tạo bộ phát hành có chữ ký.

## 6. Kiểm thử trước phát hành

- Chạy `Check_VBot_Echo.bat` để nhận diện loa. Chỉ dùng ADB đã được chủ loa cấp quyền. Dừng phát nhạc, rời Multiroom và giữ nguồn ổn định.
- Nếu cần cài thử bản cục bộ, giải nén ZIP mới vào thư mục trống. Từ thư mục đã giải nén, thay `IP_LOA` bằng IPv4 thật, chạy `adb connect IP_LOA:5555` rồi `python scripts/upgrade_rooms.py IP_LOA:5555` để kiểm tra loa đã cài. Chỉ thêm `--apply` sau khi kiểm tra đúng thiết bị. Loa cài mới dùng `scripts/install_echo.py`. Ghi lại đường dẫn backup.
- Nếu trình cài yêu cầu, khởi động lại satellite hoặc loa. Tắt Debug access sau khi dùng. Mở `http://IP_LOA:8081/`, tải lại bằng Ctrl + F5. Kiểm tra `/api/ota`, `/VBot_Client_Info`, kết nối VBot, mic, âm lượng, phím, hội thoại và Multiroom.
- Từ Build 5, OTA dùng quyền truy cập WebUI. Nếu tắt đăng nhập, mọi người vào được trang đều có thể yêu cầu cài gói hợp lệ. Chỉ mở trong LAN tin cậy.
- OTA qua WebUI thay `bridge`, `web`, `cloud`, `lan` và giao diện nhúng. Đổi `ota`, `launch.sh` hoặc cơ chế khởi động cần cập nhật qua ADB. Muốn hạ build có xác nhận cần bộ xác minh Build 6. Khi GitHub còn bản cũ, không xác nhận hạ bản trong lúc thử.
- Build 6 được cài thử trên Echo 2. Những model khác vẫn cần kiểm tra trên phần cứng thật.

## 7. Đồng bộ sang thư mục phát hành

**Điểm dễ nhầm** · `--candidate` lấy metadata và README từ mã nguồn. `--release` lại đọc `Version.json`, `README.md`, `README_EN.md` ngay tại thư mục phát hành. Vì vậy phải đồng bộ ba tệp này **trước** khi chạy `--release`. Xem Git diff trước để giữ các chỉnh sửa tài liệu riêng ở kho phát hành.

```powershell
Set-Location -LiteralPath $src
if (!(Test-Path "$rel\Install_VBot_Echo.bat")) { throw 'Sai thu muc phat hanh' }
Copy-Item .\Version.json "$rel\Version.json" -Force
Copy-Item .\README_VI.md "$rel\README.md" -Force
Copy-Item .\README_EN.md "$rel\README_EN.md" -Force
Copy-Item .\scripts\Install_VBot_Echo.bat "$rel\Install_VBot_Echo.bat" -Force
Copy-Item .\scripts\Uninstall_VBot_Echo.bat "$rel\Uninstall_VBot_Echo.bat" -Force
Copy-Item .\README_BUILD_RELEASE.md "$rel\README_BUILD_RELEASE.md" -Force
Copy-Item .\scripts\Check_VBot_Echo.bat "$rel\Check_VBot_Echo.bat" -Force
python -X utf8 scripts/package_rooms.py --release
Assert-EchoCommand
```

Lệnh cuối ghi đè bốn tệp cùng tên qua tệp tạm `.part`. Nếu có lỗi, dừng và kiểm tra lại toàn bộ bộ phát hành trước khi push. Giữ `Install_VBot_Echo.bat` và `.gitattributes` đang được quản lý trong kho. Tài liệu này nằm cạnh ZIP để dễ tìm. Không cần đưa tài liệu build vào ZIP người dùng.

## 8. Xác minh bản phát hành

Khối sau chạy từ gốc mã nguồn, chỉ đọc các tệp. Nó xác minh chữ ký, giới hạn dung lượng, checksum, phiên bản, tài liệu và đối chiếu các chương trình với bản thử. Hai lần đóng gói có thể khác SHA-256 do thời gian lưu trong ZIP. So sánh nội dung bên trong trước khi kết luận.

```powershell
$verifyEcho = @'
from pathlib import Path
from nacl.signing import VerifyKey
import hashlib, json, zipfile, gzip
root = Path.cwd()
d = root.parent / "VBot_Client_Offline/SOCKET_CONNECTION/Echo_Dot"
f = d / "VBot_Echo_Dot.zip"
blob = f.read_bytes()
sig = (d / (f.name + ".sig")).read_bytes()
h = hashlib.sha256(blob)
assert len(sig) == 64 and len(blob) + 64 <= 16 * 1024 * 1024
assert (d / "SHA256SUMS").read_text().split() == [h.hexdigest(), f.name]
key = VerifyKey(bytes.fromhex("4610c95fad971078f0be9fe19f2ea4e9e89f8712b07f58c0d0b6a84c435557fb"))
key.verify(b"VBotEchoOTA1:radar_puffin:" + h.digest(), sig)
meta = json.loads((d / "Version.json").read_bytes())
assert meta == json.loads((root / "Version.json").read_bytes())
ui = (d / "VBot_Echo_Dot.ui").read_bytes()
assert len(ui) <= 196608
tag = ("radar_puffin:ui1:" + meta["ui_version"]).encode().ljust(32, bytes(1))
prefix = b"VBotEchoUI1:" + tag + b"P"
payload = key.verify(ui)
assert payload.startswith(prefix)
assert gzip.decompress(payload[len(prefix):]) == (root / "web/vbot.html").read_bytes()
with zipfile.ZipFile(f) as z, zipfile.ZipFile(root / "dist/candidate" / f.name) as trial:
    assert z.testzip() is None
    assert len(z.namelist()) == len(set(z.namelist()))
    for name in ("Version.json", "README.md", "README_EN.md"):
        assert z.read(name) == (d / name).read_bytes(), name
    for line in z.read("SHA256SUMS").decode().splitlines():
        digest, name = line.split("  ", 1)
        assert hashlib.sha256(z.read(name)).hexdigest() == digest, name
    for name in ("web-arm", "vbot-bridge-arm", "vbot-cloud", "vbot-lan", "vbot-ota"):
        assert z.read(name) == trial.read(name) == (root / name).read_bytes(), name
    print(*z.namelist(), sep="\n")
print("PASS", meta["ota_build"], meta["ui_version"], h.hexdigest())
'@
$verifyEcho | python -X utf8 -
Assert-EchoCommand
git -C $repo diff --check -- SOCKET_CONNECTION/Echo_Dot
Assert-EchoCommand
git -C $repo status --short -- SOCKET_CONNECTION/Echo_Dot
```

Không dùng Python `-O` hoặc `PYTHONOPTIMIZE` vì các kiểm tra dùng `assert`. Xem kỹ danh sách tệp, đặc biệt các thay đổi ngoài dự kiến. Khi đổi khóa, phải cập nhật khóa công khai trong cả công cụ xác minh và phần mềm trên loa.

## 9. Đẩy GitHub và kiểm tra sau phát hành

Kho [VBot_Client_Offline](https://github.com/marion001/VBot_Client_Offline/tree/main/SOCKET_CONNECTION/Echo_Dot) sử dụng nhánh `main`. Chỉ chạy phần này khi thực sự muốn phát hành. Có thể dùng GitHub Desktop thay cho lệnh Git.

```powershell
if ((git -C $repo branch --show-current) -ne 'main') { throw 'Kiem tra lai nhanh Git' }
$files = @('Install_VBot_Echo.bat','Check_VBot_Echo.bat','Uninstall_VBot_Echo.bat','README.md','README_EN.md',
    'README_BUILD_RELEASE.md','Version.json','VBot_Echo_Dot.zip','VBot_Echo_Dot.zip.sig',
    'VBot_Echo_Dot.ui','SHA256SUMS','.gitattributes')
git -C $rel add -- $files
Assert-EchoCommand
git -C $repo diff --cached --name-status
git -C $repo diff --cached --check
Assert-EchoCommand
```

Đọc danh sách đã stage. Dừng nếu có tệp ngoài dự kiến hoặc thiếu chữ ký. Sau khi kiểm tra, commit và đẩy cùng lúc.

```powershell
$v = Get-Content "$rel\Version.json" -Encoding UTF8 -Raw | ConvertFrom-Json
git -C $repo commit -m "VBot Echo Dot $($v.version) Build $($v.ota_build)"
Assert-EchoCommand
git -C $repo push origin main
Assert-EchoCommand
```

Kiểm tra gói công khai sau khi GitHub cập nhật bộ nhớ đệm.

```powershell
$url = 'https://raw.githubusercontent.com/marion001/VBot_Client_Offline/main/SOCKET_CONNECTION/Echo_Dot'
$verifyDir = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $verifyDir | Out-Null
foreach ($name in 'Version.json','VBot_Echo_Dot.zip','VBot_Echo_Dot.zip.sig','VBot_Echo_Dot.ui','SHA256SUMS') {
    Invoke-WebRequest -UseBasicParsing -Uri "$url/$name" -OutFile "$verifyDir\$name"
    if ($name -in 'Version.json','SHA256SUMS') {
        $a = (Get-Content "$verifyDir\$name" -Raw -Encoding UTF8).Replace("`r","")
        $b = (Get-Content "$rel\$name" -Raw -Encoding UTF8).Replace("`r","")
        if ($a -cne $b) { throw "Khac noi dung $name" }
    } elseif ((Get-FileHash "$verifyDir\$name").Hash -ne (Get-FileHash "$rel\$name").Hash) {
        throw "Khac SHA256 $name"
    }
    Write-Host "OK $name"
}
```

Trên loa thử nghiệm, mở **Thiết Bị/Nâng Cấp**, đợi khoảng hai giây và đối chiếu build. Sau khi xác nhận cài, chờ WebUI hoạt động trở lại. Kiểm tra số build, trạng thái `installed`, WebSocket, mic và cấu hình. Với cài lại cùng build, cần kiểm tra thêm thời điểm cập nhật hoặc tiến trình mới vì trạng thái cũ cũng có thể là `installed`.

## 10. Xử lý lỗi thường gặp

| Dấu hiệu | Cách xử lý |
|---|---|
| `Unexpected signer` hoặc thiếu `ui.key` | Dừng phát hành, kiểm tra đúng tài khoản Windows và bản sao lưu khóa |
| `Update OTA_BUILD and OTA metadata together` | Đối chiếu header với JSON ở đúng thư mục nguồn của chế độ đã chọn |
| `Rebuild web-arm before release` hoặc `UI version mismatch` | Kiểm tra HTML, chạy lại `embed_echo.py`, build lại web rồi đóng gói |
| `Version too long` | Giữ chuỗi `radar_puffin:ui1:` cộng `ui_version` trong giới hạn 32 byte |
| ZIP tải về sai checksum | Kiểm tra GitHub đã nhận đủ ZIP, chữ ký và checksum. Nếu BAT nằm cạnh ZIP cũ, chuyển BAT vào thư mục trống để tải lại |
| HTTP 401, 409 hoặc 422 | Kiểm tra phiên WebUI, trạng thái loa và phòng, sau đó kiểm tra chữ ký tương ứng |
| `Unknown base`, `Unknown verifier` | Đối chiếu tệp trên loa với gói phát hành cũ đáng tin cậy. Không thêm mã băm chưa xác minh vào danh sách cho phép |
| `rejected`, `recovered` hoặc không kết nối lại | Giữ nguồn, kiểm tra build đang chạy và bản sao lưu. Không bấm cài liên tục. Xem phần khôi phục trong [README tiếng Việt](README.md) |

**Trước khi chốt** · Xác nhận đúng build, đúng gói đã thử, đủ chữ ký, không chứa dữ liệu cá nhân và đã kiểm tra phiên bản trên loa thật. Giữ riêng một bản của bộ phát hành trước để đối chiếu khi cần.


## WiFi Manager trên Echo 2 (radar_puffin)

- Khi nâng từ bản cũ, cần cập nhật cả `scripts/launch.sh` qua ADB, `web-arm` và `vbot-lan`. Bản OTA chỉ thay ứng dụng sẽ thiếu phần khởi tạo AP. Khi build, giữ các tệp tweetnacl-nacl-fast.min.js và tweetnacl-LICENSE (tweetnacl 1.0.3) trong cloud/lan. Giữ nguyên thư mục settings và khóa ghép quyền. Không đóng gói wifi.key, mật khẩu người dùng, log hay DHCP leases.
- Trước khi chuyển loa, vào **Thiết Bị/Nâng Cấp → Cấu Hình/Hệ Thống · WiFi Manager** ngay sau phần cập nhật. AP cấu hình là mạng mở, không yêu cầu mật khẩu. Chỉ dùng ở nơi tin cậy. Nếu cần, liên kết Gamer92000 trong tab Nhạc. Nên bật đăng nhập WebUI và chỉ cho thiết bị tin cậy vào mạng nhà.
- Mặc định bật. Khi mất Wi-Fi 90 giây, tìm `VBot_Assistant_Echo_XXXX` với XXXX là bốn ký tự cuối MAC wlan0. Giữ kết nối khi điện thoại báo không có Internet. Chạm vào thông báo đăng nhập mạng hoặc mở http://192.168.4.1/ nếu trang không tự mở. Chạm một dòng để điền tên mạng, nhập mật khẩu WPA2 của mạng mới, bấm Kết nối loa. Khi loa đã liên kết Gamer92000, không cần nhấn nút vật lý để đổi mạng. Chỉ cho phép đổi khi loa mất Wi-Fi. Nếu được yêu cầu liên kết, nhấn ● khi loa yêu cầu xác nhận. Khi chuyển mạng thành công, tìm IP mới trên router rồi đăng nhập WebUI tại cổng 8081.
- AP nghỉ 60 giây sau 5 phút không có máy kết nối, tối đa 15 phút một lượt. Khi mạng cũ hoặc mới ổn định 15 giây thì dừng. Không dùng khi mạng chính trùng 192.168.4.0/24. Trang được tải qua HTTP trên AP mở. Trình duyệt mã hóa yêu cầu đổi mạng bằng TweetNaCl trước khi gửi nhưng không xác minh được danh tính điểm phát. Chỉ dùng ở nơi tin cậy vì người ở gần có thể đổi mạng khi loa ngoại tuyến. Có thể tắt WiFi Manager trong WebUI.
- Kiểm thử ở môi trường riêng trước khi phát hành, gồm mất mạng thật, nhập sai mật khẩu, thay mạng, chạy lại sau mất điện và kiểm tra dọn iptables. Chưa xác nhận các model khác.


## Build 19 và Bluetooth

Build thêm vbot-bt-live bằng wsl make bt-lab. Gói có scripts/bt-check.sh, scripts/bt-migrate.sh và bộ nhận. Giữ nguyên chữ ký cho ZIP và WebUI. Chép cả scripts/Install_VBot_Echo.bat sang thư mục phát hành. Chạy bộ cài ADB khi thay đổi trình khởi chạy hoặc bộ xác minh OTA. Không đóng gói bt-state, bt-state.lab, bt_keys hay bt_sources. Kiểm tra phục hồi OTA với cả loa đã có và chưa có bộ nhận.
