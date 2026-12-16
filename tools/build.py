"""Собирает игру из src/ в один HTML-файл и (по желанию) в архивы для планшета и Windows.

    python tools/build.py            -> dist/index.html (+ dist/admin.html, статистика для авторов)
    python tools/build.py --zips     -> + dist/zakoldovannaya-tropinka-<версия>.zip
                                        + dist/zakoldovannaya-tropinka-<версия>-windows.zip

Игра по-прежнему один файл: src/index.html — каркас страницы, а метки @@INLINE путь@@
заменяются содержимым файлов из src/ (код, стили, картинки-JSON) байт в байт.
"""
import os, re, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
WIN = os.path.join(ROOT, 'packaging', 'windows')


def read(path):
    with open(path, encoding='utf-8', newline='') as f:
        return f.read()


def build_html():
    page = read(os.path.join(SRC, 'index.html'))

    def inline(m):
        return read(os.path.join(SRC, m.group(1)))

    html, n = re.subn(r'@@INLINE ([^@]+)@@', inline, page)
    if '@@INLINE' in html:
        sys.exit('в src/index.html осталась незаменённая метка @@INLINE')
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
    if '--zips' in sys.argv:
        for p in zips(html, ver):
            print('архив:', p)


if __name__ == '__main__':
    main()
