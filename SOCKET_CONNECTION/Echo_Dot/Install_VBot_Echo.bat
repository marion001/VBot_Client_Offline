@echo off
setlocal DisableDelayedExpansion
set "VB_FILE=%~f0"
set "VB_DIR=%~dp0"
set "VB_CHECK="
if /i "%~1"=="--check" set "VB_CHECK=1"
powershell.exe -NoLogo -NoProfile -Command "$code=[IO.File]::ReadAllText($env:VB_FILE); & ([scriptblock]::Create(($code -split '(?m)^# POWERSHELL\r?$',2)[1]))"
set "rc=%errorlevel%"
if not defined VB_CHECK pause
exit /b %rc%
# POWERSHELL
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$zipName='VBot_Echo_Dot.zip'
$baseUrl='https://raw.githubusercontent.com/marion001/VBot_Client_Offline/main/SOCKET_CONNECTION/Echo_Dot/'
$cache=Join-Path $env:LOCALAPPDATA 'VBotEcho'
function FindPython {
 foreach($name in 'py.exe','python.exe','python3.exe'){
  $app=Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if(!$app -or $app.Source -like '*\Microsoft\WindowsApps\*'){continue}
  $exe=$app.Source
  $real=& $exe -c "import sys;print(sys.executable) if sys.version_info >= (3,10) else sys.exit(1)"
  if($LASTEXITCODE -eq 0 -and $real){return $real}
 }
}
function ConnectEcho {
 & $adb connect $serial | Out-Host
 $state=& $adb -s $serial get-state 2>$null
 return ($LASTEXITCODE -eq 0 -and $state -eq 'device')
}
try{
 Write-Host 'VBot Client - Amazon Echo / Gamer92000 | Beta 01/01/2027-1' -ForegroundColor Cyan
 if($env:VB_CHECK){Write-Host 'CHI KIEM TRA - khong cai len loa'}
 $ip=(Read-Host 'Nhap IPv4 cua loa Echo (vi du 192.168.1.50)').Trim()
 if($ip -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -or $ip -notmatch '^\d{1,3}(\.\d{1,3}){3}$' -or ([ipaddress]$ip).ToString() -ne $ip){throw 'Hay nhap IPv4 mang LAN, khong kem http hoac cong.'}
 $serial=$ip+':5555'
 New-Item -ItemType Directory -Path $cache -Force|Out-Null
 Set-Location -LiteralPath $cache
 Write-Host '[1/5] Kiem tra goi cai dat'
 $zip=Join-Path $env:VB_DIR $zipName
 $local=Test-Path -LiteralPath $zip -PathType Leaf
 $checks=Join-Path $env:VB_DIR 'SHA256SUMS'
 if($local -and (Test-Path -LiteralPath $checks -PathType Leaf)){
  $line=Get-Content -LiteralPath $checks -Raw
 }else{
  $line=(Invoke-WebRequest -UseBasicParsing -Uri ($baseUrl+'SHA256SUMS') -TimeoutSec 30).Content
  if($line -is [byte[]]){$line=[Text.Encoding]::UTF8.GetString($line)}
 }
 if($line.Trim() -notmatch '^([0-9a-fA-F]{64})\s+VBot_Echo_Dot\.zip$'){throw 'SHA256SUMS khong hop le.'}
 $sha=$Matches[1]
 if(!$local){
  $zip=Join-Path $cache $zipName
  if(!(Test-Path -LiteralPath $zip) -or (Get-FileHash -LiteralPath $zip).Hash -ne $sha){
   Invoke-WebRequest -UseBasicParsing -Uri ($baseUrl+$zipName) -OutFile $zip -TimeoutSec 180
  }
 }
 if((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $sha){throw 'Sai SHA-256. Tai lai ZIP va SHA256SUMS cung phien ban.'}
 $work=Join-Path $cache $sha
 Expand-Archive -LiteralPath $zip -DestinationPath $work -Force
 Set-Location -LiteralPath $work
 Write-Host '[2/5] Kiem tra Python va Android Platform-Tools'
 $python=FindPython
 if(!$python){
  if(!(Get-Command winget.exe -ErrorAction SilentlyContinue)){throw 'Cai Python 3.10+ tu https://www.python.org/downloads/ va chon Add Python to PATH.'}
  & winget.exe install --id Python.Python.3.12 --exact --scope user --source winget
  $env:Path="$env:LOCALAPPDATA\Programs\Python\Python312;$env:Path"
  $python=FindPython
  if(!$python){throw 'Khong tim thay Python 3.10+. Mo lai BAT sau khi cai Python.'}
 }
 $adb=(Get-Command adb.exe -CommandType Application -ErrorAction SilentlyContinue|Select-Object -First 1).Source
 if(!$adb){
  $adb=Join-Path $cache 'platform-tools\adb.exe'
  if(!(Test-Path -LiteralPath $adb)){
   Invoke-WebRequest -UseBasicParsing -Uri 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' -OutFile "$cache\adb.zip" -TimeoutSec 180
   Expand-Archive -LiteralPath "$cache\adb.zip" -DestinationPath $cache -Force
  }
 }
 $env:Path=(Split-Path $adb)+";$env:Path"
 Write-Host "[3/5] Ket noi $serial"
 $ok=$false
 for($i=0;$i -lt 3;$i++){
  try{$ok=ConnectEcho}catch{$ok=$false}
  if($ok){break}
  if($i -lt 2){
   Write-Host "Mo http://$($ip):28931/#/system, bat Debug access va xac nhan tren loa."
   if(!$i){Start-Process "http://$($ip):28931/#/system"}
   Read-Host 'Nhan Enter de thu lai' | Out-Null
  }
 }
 if(!$ok){throw 'Khong ket noi duoc ADB.'}
 Write-Host '[4/5] Kiem tra model, Gamer92000 va ban VBot hien tai'
 $status=& $python scripts/install_echo.py $serial
 $status|Out-Host
 if($LASTEXITCODE){throw 'Kiem tra ADB root va cac thanh phan Gamer92000 that bai.'}
 if($status -match '^Existing installation'){
  $tool='scripts/upgrade_rooms.py'
  $status=& $python $tool $serial
  $status|Out-Host
  $migration=($status -match 'OTA support')
  if($LASTEXITCODE){throw 'Kiem tra Q4 that bai. Dung nhac, roi phong, chon che do VBot va kiem tra lai.'}
  if($status -match 'already installed'){$current=$true}
  elseif(!($status -match '^Pending:')){throw 'Khong xac dinh duoc ban nang cap.'}
 }elseif($status -match '^Ready\.'){
  $tool='scripts/install_echo.py'
  $fresh=$true
 }else{throw 'Khong nhan dien duoc trang thai loa.'}
 if($env:VB_CHECK -or $current){Write-Host '[5/5] Kiem tra xong. Khong ghi len loa.' -ForegroundColor Green}
 else{
  if($fresh){
   Write-Host 'Cai moi. Nhap mat khau WebUI 2 lan khi duoc hoi (12-128 byte).'
   & $python -m venv "$cache\venv"
   if($LASTEXITCODE){throw 'Khong tao duoc Python venv.'}
   $python="$cache\venv\Scripts\python.exe"
   & $python -m pip install --disable-pip-version-check --only-binary=:all: PyNaCl
   if($LASTEXITCODE){throw 'Khong cai duoc PyNaCl.'}
   if(!(ConnectEcho)){throw 'ADB het phien. Mo lai Debug access va chay lai BAT.'}
  }
  Write-Host "[5/5] $tool - $ip. Ghi lai duong dan Backup. Khong rut nguon."
  & $python $tool $serial --apply
  if($LASTEXITCODE){throw 'Cai dat dung. Xem thong bao o tren va giu lai duong dan Backup.'}
  Write-Host 'Hoan tat.' -ForegroundColor Green
  if($fresh -or $migration){Write-Host 'Khoi dong lai satellite hoac loa de ap dung.'}
 }
 Write-Host "WebUI: http://$($ip):8081/ | Tat Debug access sau khi dung."
 exit 0
}catch{Write-Host ("LOI: "+$_.Exception.Message) -ForegroundColor Red;exit 1}
