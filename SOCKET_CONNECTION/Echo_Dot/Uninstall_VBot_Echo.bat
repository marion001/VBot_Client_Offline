@echo off
setlocal DisableDelayedExpansion
set "VB_FILE=%~f0"
powershell.exe -NoProfile -Command "$code=[IO.File]::ReadAllText($env:VB_FILE); & ([scriptblock]::Create(($code -split '(?m)^# POWERSHELL\r?$',2)[1]))"
set "rc=%errorlevel%"
pause
exit /b %rc%
# POWERSHELL
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
try{
 Write-Host 'Go VBot Echo / Uninstall VBot Echo'
 $ip=(Read-Host 'Nhap IPv4 cua loa Echo').Trim()
 if($ip -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -or $ip -notmatch '^\d{1,3}(\.\d{1,3}){3}$' -or ([ipaddress]$ip).ToString() -ne $ip){throw 'IPv4 LAN khong hop le'}
 $serial=$ip+':5555'
 $cache=Join-Path $env:LOCALAPPDATA 'VBotEcho'
 New-Item -ItemType Directory -Force -Path $cache|Out-Null
 $adb=(Get-Command adb.exe -CommandType Application -ErrorAction SilentlyContinue|Select-Object -First 1).Source
 if(!$adb){
  $adb=Join-Path $cache 'platform-tools\adb.exe'
  if(!(Test-Path -LiteralPath $adb)){
   [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
   Invoke-WebRequest -UseBasicParsing -Uri 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -OutFile "$cache\adb.zip" -TimeoutSec 180
   Expand-Archive -LiteralPath "$cache\adb.zip" -DestinationPath $cache -Force
  }
 }
 Write-Host "Mo http://$($ip):28931/#/system, bat Debug access va xac nhan tren loa."
 [void](Read-Host 'Nhan Enter sau khi da bat Debug access')
 & $adb connect $serial | Out-Host
 if((& $adb -s $serial get-state) -ne 'device'){throw 'ADB offline. Kiem tra Debug access va thu lai.'}
 $probe=@'
set -eu
umask 077
b=/data/local/vbot-echo
h=/data/local/hassmic
c=$h/hassmic.conf
fail(){ echo "LOI: $1"; exit 1; }
[ "$(id -u)" = 0 ] || fail "Can ADB root cua Gamer92000."
[ -d "$h" ] && [ ! -L "$h" ] && [ -f "$c" ] && [ ! -L "$c" ] && [ "$(stat -c %u "$c")" = 0 ] || fail "Khong nhan dien duoc hassmic.conf."
[ ! -L "$b" ] || fail "Duong dan VBot la lien ket."
if [ ! -e "$b" ]; then
 if grep -q vbot-echo "$c"; then fail "Con cau hinh VBot nhung thieu tep cai dat."; fi
 echo ABSENT
 exit 0
fi
[ -d "$b" ] && [ "$(stat -c %u "$b")" = 0 ] || fail "Thu muc VBot khong hop le."
for f in start.conf launch.sh web; do
 [ -f "$b/$f" ] && [ ! -L "$b/$f" ] && [ "$(stat -c %u "$b/$f")" = 0 ] || fail "Thieu hoac sai tep $f."
done
idle(){
 [ ! -e "$b/.ota.pending" ] && [ ! -e "$b/settings/ota.ready" ] || fail "Dang cap nhat OTA."
}
idle
n=$(wc -l < "$b/start.conf")
[ "$n" -gt 0 ] && grep -Fq '/data/local/vbot-echo/launch.sh' "$b/start.conf" || fail "Sai start.conf."
tail -n "$n" "$c" | cmp - "$b/start.conf" >/dev/null || fail "Phan VBot khong khop. Giu nguyen cau hinh."
echo "Model: $(getprop ro.product.device)"
echo READY
'@
 $apply=@'
d=$(mktemp -d /data/local/vbot-uninstall.XXXXXXXX)
chmod 700 "$d"
echo "Backup: $d"
cp -p "$c" "$d/hassmic.conf"
lines=$(wc -l < "$c")
[ "$lines" -ge "$n" ] || fail "Sai so dong."
cp -p "$c" "$d/new"
head -n "$((lines-n))" "$c" > "$d/new"
if grep -q vbot-echo "$d/new"; then fail "Con phan VBot khac trong cau hinh."; fi
sh -n "$d/new" || fail "Cau hinh sau khi tach khong hop le."
cat "$d/new" "$b/start.conf" | cmp - "$c" >/dev/null || fail "Khong the tach an toan."
idle
cmp "$c" "$d/hassmic.conf" || fail "Cau hinh vua thay doi."
mv "$d/new" "$c"
if ! mv "$b" "$d/vbot-echo"; then
 cp -p "$d/hassmic.conf" "$d/revert" && mv "$d/revert" "$c"
 fail "Khong the di chuyen VBot."
fi
sync
setprop ctl.restart hassmic || fail "Da go. Hay khoi dong lai loa."
sleep 3
i=0
while [ "$i" -lt 15 ]; do
 if [ "$(getprop init.svc.hassmic)" = running ] && pidof hassmic >/dev/null; then
  busy=0
  for p in /proc/[0-9]*/exe; do
   case "$(readlink "$p" 2>/dev/null || :)" in "$d/vbot-echo/"*|"$b/"*) busy=1;break;; esac
  done
  if [ "$busy" = 0 ] && [ ! -e "$b" ] && ! grep -q vbot-echo "$c"; then
   echo REMOVED
   exit 0
  fi
 fi
 sleep 1
 i=$((i+1))
done
fail "Da tach VBot. Chua xac nhan satellite. Hay khoi dong lai loa va kiem tra."
'@
 function Invoke-EchoRemovalScript([string]$body){
  $lines=@(($body.Replace(([char]13).ToString(),'')+"`n#") | & $adb -s $serial shell -T sh)
  $rc=$LASTEXITCODE
  $lines | ForEach-Object {Write-Host $_}
  if($rc){throw 'Lenh ADB khong hoan tat. Kiem tra thong bao va duong dan backup o tren.'}
  return $lines
 }
 $result=Invoke-EchoRemovalScript ($probe+"`nexit 0")
 if($result -contains 'ABSENT'){Write-Host 'Khong co VBot Echo de go.';exit 0}
 if($result -notcontains 'READY'){throw 'Chua xac nhan duoc VBot.'}
 Write-Host "Go VBot tren $ip. Ngat am thanh va khoi dong lai satellite. Khong reboot loa."
 Write-Host 'Ban sao rieng tren loa giu ca chuong trinh, cau hinh va khoa. Khong chia se backup.'
 if((Read-Host 'Nhap GO de xac nhan, Enter de huy') -cne 'GO'){Write-Host 'Da huy.';exit 0}
 $result=Invoke-EchoRemovalScript ($probe+"`n"+$apply)
 if($result -notcontains 'REMOVED'){throw 'Chua xac nhan go thanh cong.'}
 Write-Host "Da go VBot Echo. Gamer92000: http://$($ip):28931/ . Tat Debug access sau khi dung." -ForegroundColor Green
 exit 0
}catch{Write-Host $_.Exception.Message -ForegroundColor Red;exit 1}
