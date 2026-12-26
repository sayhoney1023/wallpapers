# 윈도우 알림을 하나 띄움. 글은 base64로 받음
param([string]$Title, [string]$Body, [string]$Tag, [string]$Length = 'short')
$text = { param($b) [Security.SecurityElement]::Escape([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b))) }
[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
[void][Windows.UI.Notifications.ToastNotification, Windows.UI.Notifications, ContentType = WindowsRuntime]
[void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType = WindowsRuntime]
$xml = New-Object Windows.Data.Xml.Dom.XmlDocument
$xml.LoadXml("<toast duration=`"$Length`"><visual><binding template=`"ToastGeneric`"><text>$(& $text $Title)</text><text>$(& $text $Body)</text></binding></visual><audio silent=`"true`"/></toast>")
$toast = New-Object Windows.UI.Notifications.ToastNotification $xml
$toast.Tag = $Tag; $toast.Group = 'today'      # 10분 전 알림은 정각 알림으로 바뀜
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('TODAY.Wallpaper').Show($toast)
