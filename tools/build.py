"""Собирает игру из src/ в один HTML-файл и (по желанию) в архивы для планшета и Windows.

    python tools/build.py            -> dist/index.html (+ dist/admin.html, статистика для авторов,
                                        + dist/recorder.html, страница записи голоса рассказчика,
                                        + dist/privacy.html и dist/delete-account.html, политика и удаление аккаунта)
    python tools/build.py --site     -> + dist/site/: то же для сайта, но игра по частям: маленькая index.html
                                        и папка m/ с картинками, песнями и голосом
    python tools/build.py --zips     -> + dist/zakoldovannaya-tropinka-<версия>.zip
                                        + dist/zakoldovannaya-tropinka-<версия>-windows.zip

Сайт и части (3.6): браузер хранит у себя файлы из m/, имя файла — это отпечаток его содержимого. Поэтому после
обновления семья скачивает только страницу и те части, которые изменились. Большие наборы разрезаны на куски,
и граница между кусками зависит от самого содержимого: новая картинка или фраза меняет один кусок, а не все.
Как страница их берёт, написано в src/js/00_pack.js.

Файл для планшета, программа для Windows и приложение для Android: по-прежнему один файл, src/index.html — каркас страницы, а метки @@INLINE путь@@
заменяются содержимым файлов из src/ (код, стили, картинки-JSON) байт в байт,
а метки @@IMAGE путь.webp@@ — самой картинкой в base64, метки @@SOUND путь.mp3@@ — звуком в base64.
Голос рассказчика (2.39): если есть src/voice/voice.zip (его сохраняет recorder.html), он встраивается
в игру base64 на место метки @@VOICEPACK@@. Список фраз для recorder.html — src/voice/lines.json,
его обновляет node tools/voice_lines.js после изменений в том, что говорит рассказчик.
"""
import base64, hashlib, io, json, os, re, shutil, sys, zipfile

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


def game_version():
    ver = re.search(r"GAME_VERSION = '([0-9.]+)'", read(os.path.join(SRC, 'js', '08_main.js')))
    return ver.group(1) if ver else 'dev'


def inline_page(name, page=None):
    page = page or read(os.path.join(SRC, name))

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


# ---------- игра по частям, для сайта ----------
JSON_PART = 1000000   # примерный размер куска набора картинок, в знаках
VOICE_PART = 400000   # и куска голоса, в байтах
PACK = re.compile(r'<script type="application/(?:json|octet-stream)" id="((?:art|song)-[\w-]+|voice-pack)">@@(?:INLINE|SOUND|VOICEPACK) ?([^@]*)@@</script>\n?')


def cuts(items, goal):
    """Режет список [(имя, размер, вещь)] на куски около goal. После вещи кончается кусок или нет, решает её имя:
    вещь добавили или убрали — меняется только её кусок."""
    part = []
    for name, size, thing in items:
        part.append(thing)
        if int(hashlib.sha256(name.encode('utf-8')).hexdigest()[:8], 16) % goal < size:
            yield part
            part = []
    if part:
        yield part


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def json_parts(path):
    data = json.loads(read(path))
    if isinstance(data, list):
        items = [(hashlib.sha256(compact(v).encode('utf-8')).hexdigest(), len(compact(v)), v) for v in data]
        return [compact({'list': p}).encode('utf-8') for p in cuts(items, JSON_PART)]
    items = []
    for key, value in data.items():
        if isinstance(value, dict) and len(compact(value)) > JSON_PART:
            items += [(key + '/' + k, len(compact(v)), [key, k, v]) for k, v in value.items()]
        else:
            items.append((key, len(compact(value)), [key, value]))
    return [compact({'keys': p}).encode('utf-8') for p in cuts(items, JSON_PART)]


def voice_parts():
    """Голос каждого языка отдельно; каждый кусок — такой же архив, как voice.zip: свой voice.json и записи."""
    path = os.path.join(SRC, 'voice', 'voice.zip')
    out = {'ru': [], 'he': []}
    if not os.path.exists(path):
        return out
    with zipfile.ZipFile(path) as z:
        about = json.loads(z.read('voice.json'))
        names = set(z.namelist())
        for lang in out:
            # свой голос персонажа (ru-potion) едет вместе с рассказчиком своего языка
            items = [(c['key'] if c['lang'] == lang else c['lang'] + '|' + c['key'], z.getinfo(c['file']).file_size, c)
                     for c in about['clips'] if c['lang'].split('-')[0] == lang and c['file'] in names]
            for part in cuts(items, VOICE_PART):
                buf, clips = io.BytesIO(), []
                with zipfile.ZipFile(buf, 'w', zipfile.ZIP_STORED) as piece:
                    for i, c in enumerate(part):
                        # номер в voice.zip меняется от соседей, а в куске у записи свой номер
                        name = '%d%s' % (i, os.path.splitext(c['file'])[1])
                        clips.append(dict(c, file=name))
                        piece.writestr(zipfile.ZipInfo(name), z.read(c['file']))
                    piece.writestr(zipfile.ZipInfo('voice.json'), compact(dict(about, clips=clips)))
                out[lang].append(buf.getvalue())
    return out


def build_site(site):
    """dist/site: index.html без наборов, m/ с кусками и остальные страницы сайта."""
    shutil.rmtree(site, ignore_errors=True)
    os.makedirs(os.path.join(site, 'm'))
    modules = {}

    def put(pack, parts, ext):
        modules[pack] = []
        for data in parts:
            name = '%s-%s.%s' % (pack, hashlib.sha256(data).hexdigest()[:16], ext)
            with open(os.path.join(site, 'm', name), 'wb') as f:
                f.write(data)
            modules[pack].append([name, len(data)])

    def take(m):
        pack, path = m.group(1), os.path.join(SRC, m.group(2))
        if pack == 'art-start':   # первая страница ребёнка нужна сразу
            return m.group(0)
        if pack == 'voice-pack':
            for lang, parts in voice_parts().items():
                put('voice-' + lang, parts, 'zip')
        elif pack.startswith('song-'):
            with open(path, 'rb') as f:
                put(pack, [f.read()], 'mp3')
        else:
            put(pack, json_parts(path), 'json')
        return ''

    page = PACK.sub(take, read(os.path.join(SRC, 'index.html')))
    html, _ = inline_page('index.html', page)
    html = html.replace('@@MODULES@@', compact(modules))
    with open(os.path.join(site, 'index.html'), 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    for name in ('admin.html', 'privacy.html', 'delete-account.html', 'recorder.html'):
        if os.path.exists(os.path.join(DIST, name)):
            shutil.copy(os.path.join(DIST, name), site)
    # без своей страницы 404 Cloudflare Pages отвечает на пропавший файл игрой с кодом 200, и старая вкладка не узнаёт о новой версии
    shutil.copy(os.path.join(SRC, '404.html'), site)
    # по этому списку программа для Windows узнаёт, чего ей не хватает для новой версии
    with open(os.path.join(site, 'm', 'list-%s.json' % game_version()), 'w', encoding='utf-8', newline='') as f:
        f.write(compact(modules))
    files = [f for parts in modules.values() for f in parts]
    print('сайт: %s (страница %.1f МБ, частей %d, %.1f МБ)' % (site, len(html.encode('utf-8')) / 1e6, len(files), sum(f[1] for f in files) / 1e6))


def build_html():
    html, n = inline_page('index.html')
    html = html.replace('@@VOICEPACK@@', voice_pack()).replace('@@MODULES@@', 'null')
    return html, n, game_version()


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
    if '--site' in sys.argv:
        build_site(os.path.join(DIST, 'site'))
    if '--zips' in sys.argv:
        for p in zips(html, ver):
            print('архив:', p)


if __name__ == '__main__':
    main()
