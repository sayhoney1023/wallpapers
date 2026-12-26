# TODAY 도우미를 지웁니다: 켜져 있으면 끄고, 자동 시작 등록과 알림 이름, 설치 폴더를 지움
& {
    $dir = Join-Path $env:LOCALAPPDATA 'TODAY'
    if (-not (Test-Path (Join-Path $dir 'input_helper.pyw'))) { Write-Host '설치된 도우미가 없습니다.'; return }
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir 'autostart.ps1') -Do off
    if ($LASTEXITCODE -ne 0) { return }
    Get-CimInstance Win32_Process -Filter "Name LIKE 'py%'" | Where-Object { $_.CommandLine -like "*$dir\input_helper.pyw*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 1
    Remove-Item 'HKCU:\Software\Classes\AppUserModelId\TODAY.Wallpaper' -Recurse -ErrorAction SilentlyContinue
    try {
        Remove-Item $dir -Recurse -Force -ErrorAction Stop
        Write-Host '도우미를 모두 지웠습니다. 월페이퍼 엔진의 "도우미 연결 열쇠" 칸도 비워 주세요.' -ForegroundColor Green
    } catch { Write-Host "폴더를 다 지우지 못했습니다. 컴퓨터를 다시 켠 뒤 직접 지워 주세요: $dir" -ForegroundColor Yellow }
}
