@echo off
setlocal
title Cong Cu Tat va Go Bo AI Box Plus (ai_box_plus) tren Loa Phicomm R1
cd /d "%~dp0"
set "ADB=.\adb.exe"

:menu
cls
color 07
echo.
echo =======================================================
echo    CONG CU TAT VA GO BO AI BOX PLUS (Phicomm R1)
echo    Ho tro ca ban Release (com.ai_box_plus.r1)
echo    va ban Debug (com.ai_box_plus.r1.debug)
echo =======================================================
echo.
if not exist "%ADB%" goto adbfile_not

:connect
color 03
set "ip="
echo.
set /p "ip=Vui long nhap dia chi IP cua loa (VD: 192.168.1.50): "
if not defined ip (
    color 04
    echo Dia chi IP khong duoc de trong!
    ping -n 2 127.0.0.1 > nul
    goto connect
)
set "ip=%ip: =%"
if "%ip%"=="" (
    color 04
    echo Dia chi IP khong duoc de trong!
    ping -n 2 127.0.0.1 > nul
    goto connect
)
set "raw_ip="
for /f "tokens=1 delims=:" %%a in ("%ip%") do set "raw_ip=%%a"
if not defined raw_ip (
    color 04
    echo Dia chi IP khong hop le!
    ping -n 2 127.0.0.1 > nul
    goto connect
)
set "adb_target=%raw_ip%:5555"

:connect_ip
color 06
echo.
echo Bat dau ket noi toi loa tai %adb_target% ...
"%ADB%" connect %adb_target% < nul
set "adb_state="
for /f "tokens=1 delims= " %%i in ('.\adb.exe -s %adb_target% get-state 2^>nul ^< nul') do (
    for /f "tokens=1 delims= " %%x in ("%%i") do set "adb_state=%%x"
)
if /i "%adb_state%"=="device" goto test_connect

echo Dang khoi dong lai dich vu ADB va thu ket noi lai...
"%ADB%" disconnect %adb_target% > nul 2>&1 < nul
"%ADB%" kill-server > nul 2>&1 < nul
"%ADB%" connect %adb_target% < nul
ping -n 2 127.0.0.1 > nul
set "adb_state="
for /f "tokens=1 delims= " %%i in ('.\adb.exe -s %adb_target% get-state 2^>nul ^< nul') do (
    for /f "tokens=1 delims= " %%x in ("%%i") do set "adb_state=%%x"
)
if /i "%adb_state%"=="device" goto test_connect

color 04
echo.
echo Ket noi that bai toi %adb_target%!
echo Vui long kiem tra lai dia chi IP cua loa va dam bao PC cung mang LAN.
ping -n 3 127.0.0.1 > nul
goto connect

:test_connect
color 06
echo Dang kiem tra phan hoi tu thiet bi, vui long cho...
"%ADB%" -s %adb_target% shell ls /system > nul 2>&1
if errorlevel 1 (
    color 04
    echo Khong nhan duoc phan hoi ADB tu thiet bi!
    pause > nul
    goto connect
)

echo.
echo [1/4] Dang kiem tra goi ai_box_plus dang cai tren loa...
"%ADB%" -s %adb_target% shell pm list packages | findstr /i "ai_box_plus"

echo.
echo [2/4] Dang dung tien trinh va dich vu nen (force-stop)...
"%ADB%" -s %adb_target% shell am force-stop com.ai_box_plus.r1 > nul 2>&1
"%ADB%" -s %adb_target% shell am force-stop com.ai_box_plus.r1.debug > nul 2>&1

echo.
echo [3/4] Dang go cai dat APK ai_box_plus...
"%ADB%" -s %adb_target% uninstall com.ai_box_plus.r1
"%ADB%" -s %adb_target% uninstall com.ai_box_plus.r1.debug

echo.
echo [4/4] Kiem tra lai trang thai tren loa...
set "still_exists="
for /f "delims=" %%p in ('"%ADB%" -s %adb_target% shell pm list packages ^| findstr /i "ai_box_plus"') do set "still_exists=%%p"
if defined still_exists (
    color 0E
    echo Phat hien goi van con (co the la ung dung he thong): %still_exists%
    echo Dang vo hieu hoa goi nay bang pm disable-user...
    "%ADB%" -s %adb_target% shell pm disable-user com.ai_box_plus.r1 > nul 2>&1
    "%ADB%" -s %adb_target% shell pm disable-user com.ai_box_plus.r1.debug > nul 2>&1
)

color 0A
echo.
echo =======================================================
echo   HOAN TAT! Da tat va go bo ai_box_plus khoi loa.
echo   Ban co the chay Update_R1.bat de cai VBot Client ngay.
echo =======================================================
echo.
pause
goto exit

:adbfile_not
color 04
echo.
echo Khong tim thay file adb.exe trong thu muc hien tai!
echo Vui long dat file nay cung thu muc voi Update_R1.bat va adb.exe.
echo.
pause

:exit
"%ADB%" disconnect %adb_target% > nul 2>&1
endlocal
exit /b 0
