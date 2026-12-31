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
function Get-EchoProfile([string]$device){
 switch -Regex ($device) {
  '^radar(_puffin)?$' {'Amazon Echo 2'}
  '^biscuit(_puffin)?$' {'Echo Dot 2'}
  '^donut(_puffin)?$' {'Echo Dot 3'}
  '^brownie(_puffin)?$' {'Echo Dot 4'}
  '^laser(_puffin)?$' {'Echo 4'}
  '^cannoli(_puffin)?$' {'Echo Dot 5'}
  '^cheesecake(_puffin)?$' {'Echo Dot 5 Clock'}
  default {'Unknown'}
 }
}
function Get-EchoReport($lines){
 $data=@{}
 foreach($line in $lines){
  if($line -cmatch '^(sdk|build)=([0-9]{1,10})$'){$data[$Matches[1]]=$Matches[2]}
  if($line -cmatch '^gamer=([0-9]{4}\.[0-9]{2}\.[0-9]{2}\.[0-9]{6})$'){$data.gamer=$Matches[1]}
  if($line -cmatch '^(device|abi)=([a-zA-Z0-9_.-]{1,64})$'){$data[$Matches[1]]=$Matches[2]}
  if($line -cmatch '^(runas|hassmic|launcher|config|root|vbot|sound|led|wyoming)=1$'){$data[$Matches[1]]=$true}
 }
 if($lines -cnotcontains 'end=ok' -or !$data.device){throw 'Thieu thong tin thiet bi. Kiem tra ADB.'}
 $issues=@()
 if($data.device -cne 'radar_puffin'){$issues+='unsupported_device'}
 if($data.gamer -cne '2026.12.28.012431'){$issues+='unverified_gamer_version'}
 if($data.abi -ne 'armeabi-v7a'){$issues+='unverified_abi'}
 foreach($key in 'root','runas','hassmic','launcher','config'){if(!$data[$key]){$issues+='missing_'+$key}}
 $keys=[ordered]@{}
 foreach($line in $lines){if($line -cmatch '^keys_(event[0-9]{1,3})=([0-9a-fA-F ]{1,256})$'){$keys[$Matches[1]]=$Matches[2]}}
 $inputs=@($lines|Where-Object {$_ -cmatch '^event[0-9]{1,3}$'}|Sort-Object -Unique)
 if($inputs -notcontains 'event1' -or $inputs -notcontains 'event2'){$issues+='check_button_mapping'}
 [ordered]@{
  schema=1;profile=Get-EchoProfile $data.device;device=$data.device;abi=$data.abi;android_sdk=$data.sdk
  gamer_version=$data.gamer;vbot_present=[bool]$data.vbot;vbot_build=$data.build
  root=[bool]$data.root;runas=[bool]$data.runas;hassmic=[bool]$data.hassmic;launcher=[bool]$data.launcher
  config_present=[bool]$data.config;wyoming_config_marker=[bool]$data.wyoming
  input_nodes=$inputs;key_capabilities=$keys;led_class=[bool]$data.led;sound_nodes=@($lines|Where-Object {$_ -cmatch '^(pcmC\d+D\d+[pc]|controlC\d+)$'}|Sort-Object -Unique)
  assessment=if($issues.Count){'research_only'}else{'matches_build4_precheck'};issues=$issues
 }
}
try{
 Write-Host 'VBot Echo - Read-only compatibility report / Chi doc, khong cai dat'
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
 & $adb connect $serial | Out-Host
 if((& $adb -s $serial get-state) -ne 'device'){throw 'ADB offline. Kiem tra Debug access va thu lai.'}
 $probe=@'
echo device=$(getprop ro.product.device)
echo abi=$(getprop ro.product.cpu.abi)
echo sdk=$(getprop ro.build.version.sdk)
[ "$(id -u)" = 0 ] && echo root=1
g=/data/local/hassmic
v=/data/local/vbot-echo
[ -r "$g/ota/current/VERSION" ] && echo gamer=$(head -n 1 "$g/ota/current/VERSION")
[ -x "$g/ota/current/runas" ] && echo runas=1
[ -x "$g/ota/current/hassmic" ] && echo hassmic=1
[ -f "$g/ota/current/main.sh" ] && echo launcher=1
[ -f "$g/hassmic.conf" ] && echo config=1
grep -q '^[^#]*PROTO=wyoming' "$g/hassmic.conf" 2>/dev/null && echo wyoming=1
[ -x "$v/web" ] && echo vbot=1
[ -r "$v/ota.version" ] && echo build=$(head -n 1 "$v/ota.version")
[ -d /sys/class/leds ] && echo led=1
for f in /dev/input/event* /dev/snd/pcm* /dev/snd/control*; do [ -c "$f" ] && basename "$f"; done
for f in /sys/class/input/event*; do
 if [ -r "$f/device/capabilities/key" ]; then echo "keys_$(basename "$f")=$(cat "$f/device/capabilities/key")"; fi
done
echo end=ok
exit 0
#
'@
 $lines=$probe.Replace(([char]13).ToString(),'') | & $adb -s $serial shell -T sh
 if($LASTEXITCODE){throw 'Khong doc duoc thiet bi'}
 $report=Get-EchoReport $lines
 $path=Join-Path $cache ('Echo-'+(Get-Date -Format yyyyMMdd-HHmmssfff)+'.json')
 $json=$report|ConvertTo-Json -Depth 4
 [IO.File]::WriteAllText($path,$json,[Text.UTF8Encoding]::new($false))
 Write-Host $json
 Write-Host "Bao cao: $path"
 Write-Host 'Tat Debug access sau khi kiem tra. Xem lai JSON truoc khi chia se.'
 exit 0
}catch{Write-Host $_.Exception.Message -ForegroundColor Red;exit 1}
