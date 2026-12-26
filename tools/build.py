"""Собирает игру из src/ в один HTML-файл и (по желанию) в архивы для планшета и Windows.

    python tools/build.py            -> dist/index.html (+ dist/admin.html, статистика для авторов,
                                        + dist/recorder.html, страница записи голоса рассказчика,
                                        + dist/privacy.html и dist/delete-account.html, политика и удаление аккаунта)
    python tools/build.py --zips     -> + dist/zakoldovannaya-tropinka-<версия>.zip
                                        + dist/zakoldovannaya-tropinka-<версия>-windows.zip

Игра по-прежнему один файл: src/index.html — каркас страницы, а метки @@INLINE путь@@
заменяются содержимым файлов из src/ (код, стили, картинки-JSON) байт в байт,
а метки @@IMAGE путь.webp@@ — самой картинкой в base64, метки @@SOUND путь.mp3@@ — звуком в base64.
Голос рассказчика (2.39): если есть src/voice/voice.zip (его сохраняет recorder.html), он встраивается
в игру base64 на место метки @@VOICEPACK@@. Список фраз для recorder.html — src/voice/lines.json,
его обновляет node tools/voice_lines.js после изменений в том, что говорит рассказчик.
"""
import base64, os, re, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
WIN = os.path.join(ROOT, 'packaging', 'windows')


def read(path):
    with open(path, encoding='utf-8', newline='') as f:
        return f.read()


def image(m):
    with open(os.path.join(SRC, m.group(1)), 'rb') as f:
        return 'data:image/webp;base64,' + base64.b64encode(f.read()).decode('ascii')


def sound(m):
    with open(os.path.join(SRC, m.group(1)), 'rb') as f:
        return base64.b64encode(f.read()).decode('ascii')


def inline_page(name):
    page = read(os.path.join(SRC, name))

    def inline(m):
        return read(os.path.join(SRC, m.group(1)))

    html, n = re.subn(r'@@INLINE ([^@]+)@@', inline, page)
    html = re.sub(r'@@IMAGE ([^@]+\.webp)@@', image, html)
    html = re.sub(r'@@SOUND ([^@]+\.mp3)@@', sound, html)
    if '@@INLINE' in html or '@@IMAGE' in html or '@@SOUND' in html:
        sys.exit('в src/%s осталась незаменённая метка @@INLINE, @@IMAGE или @@SOUND' % name)
    for mark, value in site_marks().items():
        html = html.replace(mark, value)
    return html, n


def site_marks():
    """Почта для связи, сервер и адрес сайта: в страницах метки, а сами значения записаны в одном месте, в 08_main.js."""
    main = read(os.path.join(SRC, 'js', '08_main.js'))

    def value(pattern):
        m = re.search(pattern, main)
        if not m:
            sys.exit('в 08_main.js не нашлось значение: %s' % pattern)
        return m.group(1)

    return {
        '@@MAIL@@': value(r"CONTACT_MAIL = '([^']+)'"),
        '@@SITE@@': value(r"SITE_URL = '([^']+)'"),
        '@@CLOUD_URL@@': value(r"TROPINKA_CLOUD_URL \|\| '([^']+)'"),
        '@@CLOUD_KEY@@': value(r"TROPINKA_CLOUD_KEY \|\| '([^']+)'"),
    }


def voice_pack():
    path = os.path.join(SRC, 'voice', 'voice.zip')
    if not os.path.exists(path):
        return ''
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode('ascii')


def build_html():
    html, n = inline_page('index.html')
    html = html.replace('@@VOICEPACK@@', voice_pack())
    ver = re.search(r"GAME_VERSION = '([0-9.]+)'", read(os.path.join(SRC, 'js', '08_main.js')))
    return html, n, ver.group(1) if ver else 'dev'


def zips(html, ver):
    data = html.encode('utf-8')
    tablet = os.path.join(DIST, 'zakoldovannaya-tropinka-%s.zip' % ver)
    with zipfile.ZipFile(tablet, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('zakoldovannaya-tropinka-%s.html' % ver, data)
    # Python zipfile ставит флаг UTF-8 для имён, поэтому ПРОЧТИ_МЕНЯ.txt не превращается в кракозябры в Windows
    win = os.path.join(DIST, 'zakoldovannaya-tropinka-%s-windows.zip' % ver)
    top = 'Zakoldovannaya-Tropinka/'
    with zipfile.ZipFile(win, 'w', zipfile.ZIP_DEFLATED) as z:
        for name in ('Install.cmd', 'Uninstall.cmd', 'ПРОЧТИ_МЕНЯ.txt'):
            z.writestr(top + name, read(os.path.join(WIN, name)).replace('{VERSION}', ver).encode('utf-8'))
        for name in ('install.ps1', 'uninstall.ps1'):
            z.writestr(top + 'game/' + name, read(os.path.join(WIN, name)).replace('{VERSION}', ver).encode('utf-8'))
        z.write(os.path.join(WIN, 'tropinka.ico'), top + 'game/tropinka.ico')
        z.writestr(top + 'game/zakoldovannaya-tropinka.html', data)
    return tablet, win


def main():
    html, n, ver = build_html()
    os.makedirs(DIST, exist_ok=True)
    out = os.path.join(DIST, 'index.html')
    with open(out, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    print('версия %s: %s (%d вставок, %.1f МБ)' % (ver, out, n, len(html.encode('utf-8')) / 1e6))
    # админка со статистикой лежит рядом с игрой на GitHub Pages: .../admin.html
    with open(os.path.join(DIST, 'admin.html'), 'w', encoding='utf-8', newline='') as f:
        f.write(read(os.path.join(SRC, 'admin.html')))
    # политика конфиденциальности и удаление аккаунта: их адреса указываются в магазинах приложений
    for name in ('privacy.html', 'delete-account.html'):
        page, _ = inline_page(name)
        with open(os.path.join(DIST, name), 'w', encoding='utf-8', newline='') as f:
            f.write(page)
    # страница записи голоса рассказчика: .../recorder.html
    if os.path.exists(os.path.join(SRC, 'voice', 'lines.json')):
        rec, _ = inline_page('recorder.html')
        with open(os.path.join(DIST, 'recorder.html'), 'w', encoding='utf-8', newline='') as f:
            f.write(rec)
        print('запись голоса: %s (%.1f МБ)' % (os.path.join(DIST, 'recorder.html'), len(rec.encode('utf-8')) / 1e6))
    if '--zips' in sys.argv:
        for p in zips(html, ver):
            print('архив:', p)


if __name__ == '__main__':
    main()
