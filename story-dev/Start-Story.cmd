@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "src="
cd /d "%~dp0"
set "rt=%LOCALAPPDATA%\LittleLeaf-Story-Dev4\runtime"
set "LITTLELEAF_UPDATES=%~dp0Updates"
if not "%~1"=="" set "src=%~dp1."
if not defined src if exist "%rt%\source.txt" set /p "src="<"%rt%\source.txt"
if defined src if not exist "%src%\resources\dist\game.js" set "src="
if not defined src if exist "%~dp0..\LittleLeaf.exe" set "src=%~dp0.."
if not defined src for /d %%D in ("%LOCALAPPDATA%\Programs\*" "%ProgramFiles%\*" "%ProgramFiles(x86)%\*") do if exist "%%~fD\LittleLeaf.exe" if exist "%%~fD\resources\dist\game.js" set "src=%%~fD"
if not defined src goto missing
if not exist "%src%\LittleLeaf.exe" goto missing
if not exist "%src%\resources\dist\game.js" goto missing
if exist "%rt%\resources\app.asar" goto failure
echo Preparing LittleLeaf Story Dev... Checking updates on launch.
robocopy "%src%" "%rt%" *.dll *.pak *.bin *.dat *.json LittleLeaf.exe /r:1 /w:1 /njh /njs /ndl /nfl
if errorlevel 8 goto failure
robocopy "%src%\locales" "%rt%\locales" *.pak /r:1 /w:1 /njh /njs /ndl /nfl
if errorlevel 8 goto failure
robocopy "%~dp0." "%rt%\resources\app" main.cjs fullscreen.cjs update.cjs asset-path.cjs patch.cjs package.json base.json snapshot.json rules.json story.js lab.js /r:1 /w:1 /njh /njs /ndl /nfl
if errorlevel 8 goto failure
if not exist "%~dp0snapshot.json" goto failure
robocopy "%~dp0dist" "%rt%\resources\app\dist" /e /r:1 /w:1 /njh /njs /ndl /nfl
if errorlevel 8 goto failure
set "LITTLELEAF_SOURCE_DIR=%src%"
>"%rt%\source.txt" <nul set /p "=%src%"
start "" "%rt%\LittleLeaf.exe"
exit /b
:missing
echo Drag the installed v1.0.675 LittleLeaf.exe onto Start-Story.cmd.
pause
exit /b 1
:failure
echo Close Story Dev and extract this ZIP into a new writable folder.
pause
exit /b 1
