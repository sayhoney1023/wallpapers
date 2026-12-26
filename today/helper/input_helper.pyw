"""TODAY 배경화면의 키보드·음악 도우미.

배경화면은 키보드를 직접 받을 수 없어서, "추가"를 누른 동안에만 이 프로그램이 대신 받아 전해 줍니다.
음악 카드의 이전·재생·다음 버튼과 재생바도 이 프로그램이 대신 눌러 줍니다.
다른 프로그램에 치는 글은 볼 수 없습니다(자기 창에 들어온 키만 받습니다).
일정은 10분 전에 조용히, 시간이 되면 소리와 함께 윈도우 알림으로 알려 줍니다.
이 컴퓨터 안에서만(127.0.0.1) 통하고, token.js의 열쇠를 아는 배경화면만 쓸 수 있습니다.
적은 글은 저장하거나 인터넷으로 보내지 않습니다.
"""
import base64
import io
import json
import math
import os
import secrets
import subprocess
import struct
import sys
import threading
import time
import tkinter as tk
import urllib.request
import wave
import zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 47614
HERE = os.path.dirname(os.path.abspath(__file__))
WIN = sys.platform == "win32"


def load_token():
    path = os.path.join(HERE, "token.js")
    token = ""
    try:
        with open(path, encoding="ascii") as f:
            token = f.read().split('token: "')[1].split('"')[0]
    except (OSError, IndexError):
        pass
    if len(token) != 32:
        token = secrets.token_hex(16)
    with open(path, "w", encoding="ascii") as f:
        f.write('window.TODAY_HELPER = { port: %d, token: "%s" };\n' % (PORT, token))
    return token


class Line:
    """배경화면 한 곳과 이어진 줄. 새로 열면 앞의 것은 끝남."""

    def __init__(self):
        self.cond = threading.Condition()
        self.owner = ""
        self.keys = []
        self.wanted = False      # 창을 띄워야 함
        self.quit = False

    def open(self, owner):
        with self.cond:
            self.owner, self.keys, self.wanted = owner, [], True
            self.cond.notify_all()

    def close(self, owner=None):
        with self.cond:
            if owner is None or owner == self.owner:
                self.owner, self.wanted = "", False
                self.cond.notify_all()

    def push(self, key):
        with self.cond:
            if self.owner:
                self.keys.append(key)
                self.cond.notify_all()

    def take(self, owner):
        end = time.monotonic() + 20
        with self.cond:
            while owner == self.owner and not self.keys and time.monotonic() < end:
                self.cond.wait(1)
            if owner != self.owner:
                return {"keys": [], "end": True}
            keys, self.keys = self.keys, []
            return {"keys": keys, "end": False}


line = Line()


class Media:
    """음악 조작. 버튼은 키보드의 음악 키를 누르고, 재생바 이동은 media.ps1이 함."""

    KEYS = {"next": 0xB0, "prev": 0xB1, "play": 0xB3}

    def __init__(self):
        self.lock = threading.Lock()
        self.proc = None
        self.timer = None

    def press(self, cmd):
        if WIN:
            import ctypes
            key = ctypes.windll.user32.keybd_event
            key(self.KEYS[cmd], 0, 0, 0)
            key(self.KEYS[cmd], 0, 2, 0)

    def tell(self, text=""):
        """media.ps1을 켜 두고(3분 안 쓰면 끔) 한 줄씩 보냄."""
        with self.lock:
            for _ in range(2):
                if self.proc is None or self.proc.poll() is not None:
                    self.proc = subprocess.Popen(
                        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(HERE, "media.ps1")],
                        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                        creationflags=0x08000000 if WIN else 0)   # 창 없이
                try:
                    self.proc.stdin.write((text + "\n").encode("ascii"))
                    self.proc.stdin.flush()
                    break
                except OSError:
                    self.proc = None
            if self.timer:
                self.timer.cancel()
            self.timer = threading.Timer(180, self.stop)
            self.timer.daemon = True
            self.timer.start()

    def stop(self):
        with self.lock:
            if self.proc:
                try:
                    self.proc.stdin.close()   # 입력이 끊기면 스스로 끝남
                except OSError:
                    pass
                self.proc = None

    def run(self, body):
        try:
            data = json.loads(body)
            cmd = data.get("cmd")
            if cmd in self.KEYS:
                self.press(cmd)
            elif cmd == "ready":
                self.tell()
            elif cmd == "seek":
                at = max(0.0, min(1.0, float(data["at"])))
                title = base64.b64encode(str(data.get("title", ""))[:300].encode("utf-8")).decode("ascii")
                self.tell("%.5f %s" % (at, title))
            else:
                return False
            return True
        except (ValueError, KeyError, TypeError, AttributeError, OSError):
            return False


media = Media()


def chime_wav():
    """배경화면과 같은 '딩동' 소리."""
    rate, total = 22050, 1.9
    data = [0.0] * int(rate * total)
    for freq, start in ((659, 0), (784, .22), (1047, .44)):
        first = int(start * rate)
        for i in range(int(1.3 * rate)):
            t = i / rate
            data[first + i] += .2 * min(1, t / .02) * math.exp(-t * 5) * math.sin(2 * math.pi * freq * t)
    out = io.BytesIO()
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32000)) for v in data))
    return out.getvalue()


class Alarm:
    """배경화면이 보내 준 일정을 기억했다가 알려 줌. 배경화면이 멈춰 있어도(게임, 화면 꺼짐) 울림."""

    APP = "TODAY.Wallpaper"
    EARLY = 600      # 10분 전
    LATE = 600       # 절전 등으로 늦었을 때 10분까지는 늦게라도 알림

    def __init__(self):
        self.lock = threading.Lock()
        self.items = {}      # 열쇠 -> 일정
        self.seen = {}       # 열쇠 -> 처음 안 때
        self.fired = set()
        self.sound = True
        self.named = False

    def plan(self, body, now=None):
        now = now or time.time()
        try:
            data = json.loads(body)
            items = {}
            for x in data["items"][:200]:
                at = time.mktime(time.strptime("%s %s" % (x["day"], x["time"]), "%Y-%m-%d %H:%M"))
                key = "%s|%s|%s" % (x["id"], x["day"], x["time"])
                items[key] = {"at": at, "text": str(x["text"])[:80], "when": str(x["when"])[:20]}
            words = {k: str(data["words"][k])[:60] for k in ("soon", "now", "late")}
        except (ValueError, KeyError, TypeError, AttributeError, OverflowError):
            return False
        with self.lock:
            self.items, self.sound, self.words = items, bool(data.get("sound")), words
            for key in items:
                self.seen.setdefault(key, now)
            for key in [k for k in self.seen if k not in items and now - self.seen[k] > 2 * 86400]:
                del self.seen[key]
                self.fired -= {(key, "soon"), (key, "now")}
        return True

    def due(self, now):
        """지금 울려야 할 것들: (일정, 종류, 몇 분). 적기 전에 이미 지난 시각은 울리지 않음."""
        out = []
        with self.lock:
            for key, x in self.items.items():
                known = self.seen[key]
                for kind, at, end in (("soon", x["at"] - self.EARLY, x["at"] - 60), ("now", x["at"], x["at"] + self.LATE)):
                    if at <= now < end and (key, kind) not in self.fired:
                        self.fired.add((key, kind))
                        if known <= at:
                            out.append((key, x, kind, max(1, round(abs(x["at"] - now) / 60))))
        return out

    def show(self, key, x, kind, minutes):
        if kind == "now" and self.sound:
            threading.Thread(target=self.ring, daemon=True).start()
        word = self.words["soon"].replace("%", str(minutes)) if kind == "soon" else self.words["late" if minutes > 2 else "now"].replace("%", str(minutes))
        b64 = lambda s: base64.b64encode(s.encode("utf-8")).decode("ascii")
        self.name_app()
        tag = "%08x" % (zlib.crc32(key.encode()) & 0xFFFFFFFF)
        try:
            subprocess.Popen(
                ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(HERE, "toast.ps1"),
                 b64(x["text"]), b64("%s  ·  %s" % (x["when"], word)), tag, "long" if kind == "now" else "short"],
                stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                creationflags=0x08000000 if WIN else 0)
        except OSError:
            pass

    def ring(self):
        if WIN:
            import winsound
            try:
                winsound.PlaySound(chime_wav(), winsound.SND_MEMORY)
            except RuntimeError:
                pass

    def name_app(self):
        """알림에 보일 이름(TODAY)과 그림을 윈도우에 알려 둠. 이 사용자 계정에만 적용됨."""
        if self.named or not WIN:
            return
        self.named = True
        import winreg
        try:
            with winreg.CreateKey(winreg.HKEY_CURRENT_USER, "Software\\Classes\\AppUserModelId\\" + self.APP) as k:
                winreg.SetValueEx(k, "DisplayName", 0, winreg.REG_SZ, "TODAY")
                winreg.SetValueEx(k, "IconUri", 0, winreg.REG_SZ, os.path.join(HERE, "icon.png"))
        except OSError:
            pass

    def run(self):
        while True:
            for job in self.due(time.time()):
                self.show(*job)
            time.sleep(1)


alarm = Alarm()


def make_handler(token):
    class Handler(BaseHTTPRequestHandler):
        def reply(self, code, data=None):
            body = json.dumps(data or {}).encode()
            self.send_response(code)
            self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin") or "null")
            self.send_header("Access-Control-Allow-Headers", "X-Today")
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Access-Control-Max-Age", "600")
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            try:
                self.wfile.write(body)
            except OSError:
                pass

        def do_OPTIONS(self):
            self.reply(200)

        def do_POST(self):
            host = (self.headers.get("Host") or "").split(":")[0]
            if host != "127.0.0.1" or not secrets.compare_digest((self.headers.get("X-Today") or "").encode(), token.encode()):
                return self.reply(403)
            try:
                size = min(int(self.headers.get("Content-Length") or 0), 60000 if self.path == "/plan" else 4000)
            except ValueError:
                return self.reply(400)
            owner = self.rfile.read(size).decode("utf-8", "replace")
            if self.path == "/open" and owner:
                line.open(owner)
                self.reply(200, {"ok": True})
            elif self.path == "/keys" and owner:
                self.reply(200, line.take(owner))
            elif self.path == "/close":
                line.close(owner)
                self.reply(200)
            elif self.path == "/media":
                self.reply(200 if media.run(owner) else 400)
            elif self.path == "/plan":
                self.reply(200 if alarm.plan(owner) else 400)
            elif self.path == "/quit":
                line.quit = True
                self.reply(200)
            else:
                self.reply(404)

        def log_message(self, *args):
            pass

    return Handler


class App:
    """화면 밖에 있는 작은 창. 열려 있는 동안 여기로 들어온 키를 전해 줌."""

    def __init__(self, server):
        self.server = server
        self.root = tk.Tk()
        self.root.withdraw()
        self.win = None
        self.shown = 0.0
        self.owner = ""       # 지금 창이 누구 것인지
        self.pressed = 0.0    # 마우스 왼쪽 버튼이 마지막으로 눌려 있던 때
        self.root.after(30, self.poll)

    def poll(self):
        if WIN:
            import ctypes
            if ctypes.windll.user32.GetAsyncKeyState(1) & 0x8000:
                self.pressed = time.monotonic()
        if line.quit:
            self.server.server_close()
            self.root.destroy()
            return
        if line.wanted:
            line.wanted = False
            self.hide()
            self.owner = line.owner
            self.show()
        elif not line.owner:
            self.hide()
        self.root.after(30, self.poll)

    def show(self):
        w = self.win = tk.Toplevel(self.root)
        w.title("TODAY")
        w.attributes("-alpha", 0.01)
        w.attributes("-topmost", True)
        if WIN:
            w.attributes("-toolwindow", True)   # 작업 표시줄에 안 나옴
        w.geometry("120x40+0+-4000")            # 화면 밖
        w.protocol("WM_DELETE_WINDOW", lambda who=self.owner: line.close(who))
        w.bind("<KeyPress>", self.key)
        w.bind("<FocusOut>", lambda e, me=w: self.blur(me))
        w.update_idletasks()
        w.update()
        self.shown = time.monotonic()
        self.focus(w)
        w.after(100, lambda: self.settle(w))

    def focused(self, w):
        if WIN:
            import ctypes
            u = ctypes.windll.user32
            return u.GetForegroundWindow() == u.GetAncestor(w.winfo_id(), 2)
        return self.root.focus_get() is not None

    def settle(self, w):
        """막 뜬 뒤 0.8초 동안은 키보드를 빼앗겨도(글자를 누른 직후 바탕화면이 가져감) 다시 가져옴.
        그 사이 마우스로 다른 곳을 누른 것이면 놓아 줌."""
        if w is not self.win:
            return
        if not self.focused(w):
            if self.pressed > self.shown or time.monotonic() - self.shown > 0.8:
                return line.close(self.owner)
            self.focus(w)
        if time.monotonic() - self.shown < 0.8:
            w.after(60, lambda: self.settle(w))

    def focus(self, w):
        if w is not self.win:
            return
        if WIN:
            # 윈도우는 뒤에 있던 프로그램의 창을 앞으로 잘 안 보내 주므로 Alt를 한 번 눌러 허락을 받음
            import ctypes
            u = ctypes.windll.user32
            top = u.GetAncestor(w.winfo_id(), 2)
            if u.GetForegroundWindow() != top:
                u.keybd_event(0x12, 0, 0, 0)
                u.keybd_event(0x12, 0, 2, 0)
                u.SetForegroundWindow(top)
            for h in (top, w.winfo_id()):
                ctypes.windll.imm32.ImmAssociateContext(h, 0)
        w.lift()
        w.focus_force()

    def blur(self, w):
        # 막 뜨는 동안은 settle이 맡고, 그 뒤에 다른 곳을 눌렀을 때만 끝냄 (그 사이 새로 연 연결은 건드리지 않음)
        def check(who=self.owner):
            if w is self.win and time.monotonic() - self.shown >= 0.8 and not self.focused(w):
                line.close(who)
        w.after(80, check)

    def hide(self):
        if self.win:
            w, self.win = self.win, None
            w.destroy()

    def key(self, e):
        name, ctrl = e.keysym, bool(e.state & 4)
        special = {"Return": "enter", "KP_Enter": "enter", "Escape": "esc", "BackSpace": "back",
                   "Left": "left", "Right": "right", "Home": "home", "End": "end", "Delete": "del"}.get(name)
        if special:
            line.push({"s": special})
        elif name in ("Hangul", "Alt_R") or (WIN and e.keycode == 0x15):
            line.push({"s": "han"})
        elif ctrl:
            if name.lower() == "v":
                try:
                    line.push({"c": " ".join(self.root.clipboard_get().split())[:60]})
                except tk.TclError:
                    pass
        elif len(name) == 1 and "a" <= name.lower() <= "z":
            line.push({"l": name.lower(), "u": bool(e.state & 1), "c": e.char or name})
        elif e.char and e.char.isprintable():
            line.push({"c": e.char})


def main():
    if WIN:
        import ctypes
        # 한글은 배경화면이 직접 모으므로 이 프로그램에서만 윈도우 한글 입력기를 끔
        ctypes.windll.imm32.ImmDisableIME(ctypes.c_uint32(0xFFFFFFFF))

    class Server(ThreadingHTTPServer):
        daemon_threads = True
        allow_reuse_address = not WIN

    token = load_token()
    try:   # 이미 켜져 있으면 그것을 끄고 새로 켬
        urllib.request.build_opener(urllib.request.ProxyHandler({})).open(
            urllib.request.Request("http://127.0.0.1:%d/quit" % PORT, data=b"", headers={"X-Today": token}), timeout=1)
        time.sleep(0.5)
    except OSError:
        pass
    try:
        server = Server(("127.0.0.1", PORT), make_handler(token))
    except OSError:
        return
    threading.Thread(target=server.serve_forever, daemon=True).start()
    threading.Thread(target=alarm.run, daemon=True).start()
    App(server).root.mainloop()


if __name__ == "__main__":
    main()
