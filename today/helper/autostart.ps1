# TODAY 키보드 도우미를 로그인하자마자 켜지게 등록하거나(on) 지움(off)
# 작업 스케줄러에 등록할 때만 관리자 확인 창이 뜨고, 도우미 자체는 보통 권한으로 켜짐
param([string]$Do = 'on', [string]$User = '', [string]$Python = '')
$ErrorActionPreference = 'Stop'
$ko = (Get-UICulture).Name -like 'ko*'
function T($k, $e) { if ($ko) { $k } else { $e } }      # 윈도우가 한국어면 한국어, 아니면 영어
$name = 'TODAY input helper'
$helper = Join-Path $PSScriptRoot 'input_helper.pyw'

function Get-Link { Join-Path ([Environment]::GetFolderPath('Startup')) "$name.lnk" }

function Invoke-Elevated([string]$What) {
    $list = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Do $What -User `"$User`" -Python `"$Python`""
    try {
        $p = Start-Process powershell -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ArgumentList $list
        return ($p.ExitCode -eq 0)
    } catch { return $false }
}

if ($Do -eq 'register') {
    try {
        $action = New-ScheduledTaskAction -Execute $Python -Argument "`"$helper`"" -WorkingDirectory $PSScriptRoot
        $trigger = New-ScheduledTaskTrigger -AtLogOn -User $User
        $who = New-ScheduledTaskPrincipal -UserId $User -LogonType Interactive -RunLevel Limited
        $set = New-ScheduledTaskSettingsSet -Priority 4 -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
        Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $who -Settings $set -Force | Out-Null
        exit 0
    } catch { exit 1 }
}
if ($Do -eq 'unregister') {
    try { Unregister-ScheduledTask -TaskName $name -Confirm:$false; exit 0 } catch { exit 1 }
}

$link = Get-Link
if ($Do -eq 'off') {
    if (Test-Path $link) { Remove-Item $link }
    if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
        if (-not (Invoke-Elevated 'unregister')) { Write-Host (T '지우지 못했습니다. 다시 실행해서 관리자 확인 창에서 "예"를 눌러 주세요.' 'Could not remove it. Run this again and choose Yes when Windows asks for permission.'); exit 1 }
    }
    Write-Host (T '자동으로 켜지지 않게 했습니다. 지금 켜져 있는 것은 컴퓨터를 다시 켜면 꺼집니다.' 'The helper will no longer start by itself. If it is still running, it stops when you restart.')
    exit 0
}

$User = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$Python = (Get-Command pythonw).Source
Write-Host (T '관리자 확인 창이 뜨면 "예"를 눌러 주세요.' 'If Windows asks for permission, choose Yes.')
if (Invoke-Elevated 'register') {
    if (Test-Path $link) { Remove-Item $link }      # 예전 방식(시작프로그램)과 겹치지 않게
    Write-Host (T '이제 로그인하자마자 바로 켜집니다.' 'The helper will now start as soon as you sign in.')
} else {
    $s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
    $s.TargetPath = $Python; $s.Arguments = "`"$helper`""; $s.Save()
    Write-Host (T '빠른 방법으로는 등록하지 못해서 시작프로그램에 등록했습니다. 켜지기는 하지만 조금 늦을 수 있습니다.' 'Added to the Startup folder instead. The helper will start, but a little later after sign-in.')
}
Start-Process $Python -ArgumentList "`"$helper`""
