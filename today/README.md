# TODAY

시계, 날씨, 달력, 할 일, 집중 타이머, 음악을 한 화면에 모은 월페이퍼 엔진 배경화면입니다.

![TODAY 화면](../docs/today/img/hero.jpg)

**창작마당: https://steamcommunity.com/sharedfiles/filedetails/?id=3863520469**

**사용법: https://sayhoney1023.github.io/wallpapers/today/**

**English guide: https://sayhoney1023.github.io/wallpapers/today/en/**

## 도우미 (선택)

키보드 입력, 음악 버튼, 윈도우 알림을 사용하려면 PowerShell에서 아래 명령을 실행하고, 표시된 연결 열쇠를 배경화면 설정 맨 아래의 **도우미 연결 열쇠**에 붙여 넣으세요. 자세한 순서는 [사용법](https://sayhoney1023.github.io/wallpapers/today/)에 있습니다.

```powershell
irm https://raw.githubusercontent.com/sayhoney1023/wallpapers/main/today/install.ps1 | iex
```

삭제:

```powershell
irm https://raw.githubusercontent.com/sayhoney1023/wallpapers/main/today/uninstall.ps1 | iex
```

## 코드 확인하기

| 파일 | 하는 일 |
|---|---|
| [install.ps1](install.ps1) | 설치 명령이 실행하는 파일. `helper` 폴더의 파일을 내려받아 등록 |
| [uninstall.ps1](uninstall.ps1) | 도우미와 자동 실행 등록을 모두 삭제 |
| [helper/input_helper.pyw](helper/input_helper.pyw) | 도우미 본체 |
| [helper/autostart.ps1](helper/autostart.ps1) | 로그인할 때 자동 실행되도록 등록하거나 해제 |
| [helper/media.ps1](helper/media.ps1) | 음악 재생, 이전 곡, 다음 곡, 재생 위치 조절 |
| [helper/toast.ps1](helper/toast.ps1) | 윈도우 알림 |
| [wallpaper/](wallpaper) | 배경화면 |

도우미는 설치한 컴퓨터에서만 연결할 수 있으며, 외부에서는 접속할 수 없습니다. 설치할 때 생성된 연결 열쇠가 일치해야 작동합니다.

## 라이선스

코드는 [MIT](../LICENSE)입니다. 사진(CC BY-SA 4.0), 글꼴(SIL OFL 1.1), 날씨 자료(Open-Meteo, CC BY 4.0, 비상업용)는 각각의 조건을 따릅니다. 출처는 [CREDITS.txt](wallpaper/CREDITS.txt)에 있습니다.
