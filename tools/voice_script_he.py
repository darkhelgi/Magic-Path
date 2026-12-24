"""Reading script of the Hebrew narrator voice: what to read aloud for every phrase of src/voice/lines.json.
python tools/voice_script_he.py [outdir]  -> outdir/script-he.json: [{sec, name, lines: [{read, game}]}]
"game" is the phrase as the game says it (it may hold digits), "read" is the same phrase in words with vowel signs.
Numbers in Hebrew agree with what is counted: masculine for things, coins, paths and per cent, feminine for syllables,
hours and plain counting; 2 has a short form before a noun, and a preposition joins the number and changes its vowel."""
import json, os, re, sys, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist')
F = ['אֶפֶס', 'אַחַת', 'שְׁתַּיִם', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה', 'תֵּשַׁע', 'עֶשֶׂר', 'אַחַת עֶשְׂרֵה', 'שְׁתֵּים עֶשְׂרֵה',
     'שְׁלוֹשׁ עֶשְׂרֵה', 'אַרְבַּע עֶשְׂרֵה', 'חֲמֵשׁ עֶשְׂרֵה', 'שֵׁשׁ עֶשְׂרֵה', 'שְׁבַע עֶשְׂרֵה', 'שְׁמוֹנֶה עֶשְׂרֵה', 'תְּשַׁע עֶשְׂרֵה']
M = ['אֶפֶס', 'אֶחָד', 'שְׁנַיִם', 'שְׁלוֹשָׁה', 'אַרְבָּעָה', 'חֲמִשָּׁה', 'שִׁשָּׁה', 'שִׁבְעָה', 'שְׁמוֹנָה', 'תִּשְׁעָה', 'עֲשָׂרָה', 'אַחַד עָשָׂר', 'שְׁנֵים עָשָׂר',
     'שְׁלוֹשָׁה עָשָׂר', 'אַרְבָּעָה עָשָׂר', 'חֲמִשָּׁה עָשָׂר', 'שִׁשָּׁה עָשָׂר', 'שִׁבְעָה עָשָׂר', 'שְׁמוֹנָה עָשָׂר', 'תִּשְׁעָה עָשָׂר']
TENS = ['', '', 'עֶשְׂרִים', 'שְׁלוֹשִׁים', 'אַרְבָּעִים', 'חֲמִשִּׁים', 'שִׁשִּׁים', 'שִׁבְעִים', 'שְׁמוֹנִים', 'תִּשְׁעִים']
SHVA, PATAH, QAMATS, DAGESH = '\u05b0', '\u05b7', '\u05b8', '\u05bc'

def nfc(s): return unicodedata.normalize('NFC', s)

def vowel_at(w):
    """The vowel under the first letter of a word, without the dots of the letter."""
    m = re.match('[\u05d0-\u05ea]([\u05b0-\u05c7]*)', w)
    return next((c for c in m.group(1) if c not in '\u05bc\u05c1\u05c2'), '')

def conj(w):
    """ "and" before a number: ve-, u- before a letter with shva, va- before hataf patah """
    v = vowel_at(w)
    return ('וּ' if v == SHVA else 'וַ' if v == '\u05b2' else 'וְ') + undag(w)

def undag(w):
    """after "and", "to", "in" a first tav has no dagesh"""
    return re.sub('^ת([\u05b0-\u05c7]*)', lambda m: 'ת' + m.group(1).replace(DAGESH, ''), w)

def word(n, masc=False):
    L = M if masc else F
    if n < 20: return L[n]
    if n == 100: return 'מֵאָה'
    t, u = divmod(n, 10)
    return TENS[t] + (' ' + conj(L[u]) if u else '')

def construct(n, masc):
    """before a noun: shnei / shtei"""
    return ('שְׁנֵי' if masc else 'שְׁתֵּי') if n == 2 else word(n, masc)

def add_dagesh(w):
    m = re.match('([\u05d0-\u05ea])([\u05b0-\u05c7]*)', w)
    return w if DAGESH in m.group(2) else m.group(1) + DAGESH + m.group(2) + w[m.end():]

def with_mi(w):
    """from / than: mi- with a dagesh, me- before a guttural"""
    return 'מֵ' + w if w[0] in 'אהחער' else 'מִ' + add_dagesh(w)

def with_le(w, pre='ל'):
    """to / in: le- (be-); li- before shva, la- before hataf patah"""
    v = vowel_at(w)
    return pre + ('ּ' if pre == 'ב' else '') + ('ִ' if v == SHVA else 'ַ' if v == '\u05b2' else 'ְ') + undag(w)

MASC_NOUN = 'שְׁקָלִים|שְׁבִילִים|שַׁרְבִיטֵי|בָּלוֹנִים'
FEM_NOUN = 'הֲבָרוֹת|תְּשׁוּבוֹת|מְשִׂימוֹת'
# names of the greeting: typed without vowel signs, read with them (GREET_NAMES_HE in 08_main.js)
NAMES = {'מיה': 'מִיָּה', 'מאיה': 'מָאיָה', 'אולג': 'אוֹלֶג', 'כפיר': 'כְּפִיר', 'נועה': 'נוֹעָה', 'נועם': 'נֹעַם', 'אורי': 'אוּרִי', 'איתי': 'אִיתַי',
    'עידו': 'עִידוֹ', 'יונתן': 'יוֹנָתָן', 'דניאל': 'דָּנִיֵּאל', 'דוד': 'דָּוִד', 'אריאל': 'אֲרִיאֵל', 'לביא': 'לָבִיא', 'עומר': 'עֹמֶר',
    'יוסף': 'יוֹסֵף', 'משה': 'מֹשֶׁה', 'אברהם': 'אַבְרָהָם', 'יעקב': 'יַעֲקֹב', 'אדם': 'אָדָם', 'רפאל': 'רְפָאֵל', 'איתן': 'אֵיתָן', 'גיא': 'גַּיְא',
    'רוני': 'רוֹנִי', 'תמר': 'תָּמָר', 'אביגיל': 'אֲבִיגַיִל', 'יעל': 'יָעֵל', 'שירה': 'שִׁירָה', 'שרה': 'שָׂרָה', 'רחל': 'רָחֵל', 'אסתר': 'אֶסְתֵּר',
    'מרים': 'מִרְיָם', 'חנה': 'חַנָּה', 'איילה': 'אַיָּלָה', 'אלה': 'אֵלָה', 'אלמה': 'אַלְמָה', 'ליה': 'לִיָּה', 'נויה': 'נוֹיָה', 'הילה': 'הִלָּה',
    'דנה': 'דָּנָה', 'מיכל': 'מִיכַל', 'מיכאל': 'מִיכָאֵל', 'עדי': 'עֲדִי', 'שחר': 'שַׁחַר', 'גל': 'גַּל', 'טל': 'טַל', 'ליאם': 'לִיאָם', 'ארי': 'אֲרִי',
    'אלי': 'אֵלִי', 'נטע': 'נֶטַע', 'אמא': 'אִמָּא', 'אבא': 'אַבָּא', 'סבתא': 'סַבְתָּא', 'סבא': 'סַבָּא'}
def read(t):
    t = nfc(t)
    t = re.sub('^(%s, )([א-ת]+)!$' % nfc('שָׁלוֹם'), lambda m: m.group(1) + NAMES[m.group(2)] + '!', t)
    t = t.replace(nfc('שַׁרְבִיטֵי'), nfc('שַׁרְוִיטֵי'))   # with bet the voice says "sharubey"
    t = t.replace(nfc('קָדְקוֹד'), nfc('קוֹדְקוֹד'))   # a small kamatz: with holam no voice reads it "kadkod"
    mn = '|'.join(nfc(x) for x in MASC_NOUN.split('|')); hav = '|'.join(nfc(x) for x in FEM_NOUN.split('|'))
    n = lambda m: int(re.search(r'\d+', m.group(0)).group())
    t = re.sub(r'\d+(?= (?:%s))' % mn, lambda m: construct(n(m), True), t)
    t = re.sub(r'\d+(?= (?:%s))' % hav, lambda m: construct(n(m), False), t)
    t = re.sub(nfc('בְּ') + '־' + r'\d+', lambda m: with_le(word(n(m), True), 'ב'), t)
    t = re.sub(nfc('מִ') + '־' + r'\d+', lambda m: with_mi(word(n(m))), t)
    t = re.sub(nfc('לְ') + '־' + r'\d+', lambda m: with_le(word(n(m))), t)
    t = re.sub('(%s|%s) ' % (nfc('כָּאן'), nfc('וְשָׁם')) + r'(\d+)', lambda m: m.group(1) + ' ' + word(int(m.group(2)), True), t)
    t = re.sub(r'\d+', lambda m: word(n(m)), t)
    # kol with a small kamatz is read "kol"; written with holam no voice can read it "kal"
    t = re.sub('כ([\u05b0-\u05c7]*)ל(?=$|[ .,!?:])', lambda m: 'כ' + m.group(1).replace(QAMATS, '\u05b9') + 'ל' if QAMATS in m.group(1) else m.group(0), t)
    return nfc(t)

def main():
    L = json.load(open(os.path.join(ROOT, 'src', 'voice', 'lines.json'), encoding='utf-8'))['he']
    out = []
    for i, s in enumerate(L):
        rows = []
        for it in s['items']:
            g = it['text']; r = read(g)
            if g.endswith('־'): continue   # a bare preposition: its phrases are recorded whole, with the number
            rows.append({'read': r, 'game': g})
        out.append({'sec': i + 1, 'name': s['sec'], 'lines': rows})
    bad = [l['read'] for s in out for l in s['lines'] if re.search('[0-9А-Яа-яA-Za-z]', l['read'])]
    if bad: sys.exit('not Hebrew words: %s' % bad)
    json.dump(out, open(os.path.join(OUT, 'script-he.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    for s in out: print(s['sec'], s['name'], len(s['lines']))
    print('total', sum(len(s['lines']) for s in out))
if __name__ == '__main__': main()
