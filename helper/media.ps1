# 음악을 재생바에서 누른 곳으로 옮김. 한 줄에 "위치(0~1) 제목(base64)"를 받고, 입력이 끊기면 끝남
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(5000); $t.Result }
$mgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$mgr = Await ($mgrType::RequestAsync()) $mgrType
$propType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
#--- 여기부터 되풀이
while ($null -ne ($row = [Console]::In.ReadLine())) {
    if (-not $row.Trim()) { continue }
    try {
        $f, $b = $row.Trim() -split ' ', 2
        $f = [double]::Parse($f, [Globalization.CultureInfo]::InvariantCulture)
        $title = if ($b) { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)) } else { '' }
        # 배경화면에 보이는 곡과 제목이 같은 프로그램을 먼저, 그다음은 재생 중인 것
        $best = $null; $bestScore = 0
        foreach ($s in $mgr.GetSessions()) {
            $score = 0
            try {
                $info = Await ($s.TryGetMediaPropertiesAsync()) $propType
                if ($info.Title -and $info.Artist) { $score = 1 }
                if ($title -and $info.Title -eq $title) { $score += 8 }
            } catch { }
            if ($score -gt 0 -and "$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') { $score += 4 }
            if ($score -gt $bestScore) { $best = $s; $bestScore = $score }
        }
        if ($best) {
            $t = $best.GetTimelineProperties(); $start = $t.StartTime.Ticks; $length = $t.EndTime.Ticks - $start
            if ($length -gt 0) { [void](Await ($best.TryChangePlaybackPositionAsync([long]($start + $length * $f))) ([bool])) }
        }
    } catch { }
}
