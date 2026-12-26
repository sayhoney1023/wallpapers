# TODAY

시계, 날씨, 달력, 할 일, 집중 타이머, 음악을 한 화면에 모은 월페이퍼 엔진 배경화면입니다.

![TODAY 화면](docs/img/hero.jpg)

**사용법: https://sayhoney1023.github.io/today-wallpaper/**

## 도우미 (선택)

배경화면만으로도 쓸 수 있습니다. 진짜 키보드 입력, 음악 버튼, 윈도우 알림을 쓰고 싶을 때만 PowerShell에 붙여 넣으세요.

```powershell
irm https://raw.githubusercontent.com/sayhoney1023/today-wallpaper/main/install.ps1 | iex
```

지울 때:

```powershell
irm https://raw.githubusercontent.com/sayhoney1023/today-wallpaper/main/uninstall.ps1 | iex
```

## 코드 확인하기

| 파일 | 하는 일 |
|---|---|
| [install.ps1](install.ps1) | 위 명령이 실행하는 파일. `helper` 폴더를 받아서 등록 |
| [uninstall.ps1](uninstall.ps1) | 설치한 것을 모두 지움 |
| [helper/input_helper.pyw](helper/input_helper.pyw) | 도우미 본체 |
| [helper/autostart.ps1](helper/autostart.ps1) | 로그인할 때 켜지게 등록하거나 해제 |
| [helper/media.ps1](helper/media.ps1) | 재생, 이전 곡, 다음 곡, 재생 위치 |
| [helper/toast.ps1](helper/toast.ps1) | 윈도우 알림 |
| [wallpaper/](wallpaper) | 배경화면 |

도우미는 이 컴퓨터 안(127.0.0.1)에서만 연결을 받고, 설치할 때 만든 열쇠가 맞아야 동작합니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. 사진(CC BY-SA 4.0), 글꼴(SIL OFL 1.1), 날씨 자료(Open-Meteo, CC BY 4.0, 비상업용)는 각각의 조건을 따릅니다. 출처는 [CREDITS.txt](wallpaper/CREDITS.txt)에 있습니다.
