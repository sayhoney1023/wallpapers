# TODAY 배경화면의 도우미를 설치합니다.
# 하는 일
#   1. 파이썬이 있는지 확인
#   2. 도우미 파일 5개를 GitHub에서 받아 %LOCALAPPDATA%\TODAY 폴더에 저장
#   3. 로그인할 때 도우미가 켜지게 등록 (이때만 관리자 확인 창이 뜸)
#   4. 연결 열쇠를 화면에 보여 주고 복사
# 지우기: uninstall.ps1
& {
    $ko = (Get-UICulture).Name -like 'ko*'
    function T($k, $e) { if ($ko) { $k } else { $e } }      # 윈도우가 한국어면 한국어, 아니면 영어
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    $from = 'https://raw.githubusercontent.com/sayhoney1023/wallpapers/main/today/helper'
    $dir = Join-Path $env:LOCALAPPDATA 'TODAY'
    $files = 'input_helper.pyw', 'autostart.ps1', 'media.ps1', 'toast.ps1', 'icon.png'

    # 1. 파이썬 (키보드 창을 띄우는 tkinter까지 들어 있어야 함)
    $ready = $false
    $python = Get-Command pythonw -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($python) {
        try { $ready = (Start-Process $python.Source -ArgumentList '-c', '"import tkinter"' -Wait -PassThru).ExitCode -eq 0 } catch { }
    }
    if (-not $ready) {
        Write-Host ''
        Write-Host (T '파이썬이 없어서 멈췄습니다.' 'Stopped because Python was not found.') -ForegroundColor Yellow
        Write-Host (T 'https://www.python.org/downloads/ 에서 설치할 때 "Add python.exe to PATH"를 켜고,' 'Install it from https://www.python.org/downloads/ with "Add python.exe to PATH" checked,')
        Write-Host (T 'PowerShell 창을 새로 연 다음 다시 해 주세요.' 'then open a new PowerShell window and try again.')
        return
    }

    # 2. 받기. 전부 받은 다음에만 바꿔 넣음
    Write-Host (T '도우미를 받는 중입니다...' 'Downloading the helper...')
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $temp = Join-Path ([IO.Path]::GetTempPath()) ('today_' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temp | Out-Null
    try {
        foreach ($f in $files) { Invoke-WebRequest -UseBasicParsing -Uri "$from/$f" -OutFile (Join-Path $temp $f) }
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        foreach ($f in $files) { Copy-Item (Join-Path $temp $f) (Join-Path $dir $f) -Force }
    } catch {
        Write-Host "$(T '받지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요.' 'Download failed. Check your internet connection and try again.') ($($_.Exception.Message))" -ForegroundColor Yellow
        return
    } finally {
        Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
    }

    # 3. 이미 켜져 있는 도우미를 끄고, 새로 받은 것을 등록하고 켜기 (둘이 같이 켜져 있으면 열쇠가 맞지 않음)
    Get-CimInstance Win32_Process -Filter "Name LIKE 'py%'" | Where-Object { $_.CommandLine -like '*input_helper.pyw*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 1
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir 'autostart.ps1') -Do on

    # 4. 연결 열쇠 (도우미가 처음 켜질 때 이 컴퓨터에서 만듦). 그 열쇠로 도우미가 실제로 답하는지까지 확인
    $key = $null; $answer = T '응답 없음' 'no answer'
    $file = Join-Path $dir 'token.js'
    for ($i = 0; $i -lt 30 -and -not $key; $i++) {
        Start-Sleep -Milliseconds 500
        if ((Test-Path $file) -and ((Get-Content $file -Raw) -match 'token: "([0-9a-f]{32})"')) {
            $found = $Matches[1]
            try {
                Invoke-WebRequest -UseBasicParsing -Method Post -Uri 'http://127.0.0.1:47614/close' -Headers @{ 'X-Today' = $found } -Body 'install' -TimeoutSec 2 | Out-Null
                $key = $found
            } catch { $answer = $_.Exception.Message }
        }
    }
    if (-not $key) {
        Write-Host "$(T '도우미가 켜지지 않았습니다.' 'The helper did not start.') ($answer)" -ForegroundColor Yellow
        Write-Host (T '컴퓨터를 다시 시작한 뒤 이 명령을 한 번 더 실행해 주세요.' 'Restart your computer and run this command once more.')
        return
    }
    try { Set-Clipboard $key; $copied = T ' (이미 복사해 두었습니다)' ' (already copied for you)' } catch { $copied = '' }
    Write-Host ''
    Write-Host (T '설치가 끝났습니다.' 'Installation finished.') -ForegroundColor Green
    Write-Host "$(T '연결 열쇠' 'Helper key')$copied"
    Write-Host "  $key" -ForegroundColor Cyan
    Write-Host (T '월페이퍼 엔진에서 TODAY를 고르고, "도우미 연결 열쇠" 칸에 붙여 넣으세요.' 'Select TODAY in Wallpaper Engine and paste it into "Helper key".')
}
