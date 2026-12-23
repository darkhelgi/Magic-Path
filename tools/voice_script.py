# Reading script for recording the whole Russian voice in one take per section:
# python tools/voice_script.py [outdir] -> text to read + script-ru.json (what each line is in the game).
import json,re,unicodedata
import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'dist')
L=json.load(open(os.path.join(ROOT,'src/voice/lines.json')))
sec={s['sec']:[i['text'] for i in s['items']] for s in L['ru']}
U=['ноль','один','два','три','четыре','пять','шесть','семь','восемь','девять','десять','одиннадцать','двенадцать','тринадцать','четырнадцать','пятнадцать','шестнадцать','семнадцать','восемнадцать','девятнадцать']
T=['','','двадцать','тридцать','сорок','пятьдесят','шестьдесят','семьдесят','восемьдесят','девяносто']
def w(n,fem=False):
    if fem and n in(1,2): return ['одна','две'][n-1]
    if n<20: return U[n]
    if n==100: return 'сто'
    t,u=divmod(n,10); return T[t]+('' if u==0 else ' '+w(u,fem))
def noun(n,f):
    a,b=n%10,n%100
    return f[0 if a==1 and b!=11 else 1 if 2<=a<=4 and not 10<b<20 else 2]
def nostress(s): return unicodedata.normalize('NFC',unicodedata.normalize('NFD',s).replace('\u0301',''))
def spell(s): return re.sub(r'\d+',lambda m:w(int(m.group())),s)
out=[]  # (section, read, game)
def add(S,read,game=None): out.append((S,read,game if game is not None else read))
S='Похвала и ошибки'
for t in sec[S]: add(S,t)
S='Сказка и подсказки'
for t in sec[S]:
    if t=='Тебе палочка-выручалочка.': continue
    add(S,spell(t),t)
S='Кусочки заданий'
drop=set('у тебя|каштан|каштана|каштанов|шарика|шариков|мяч|мяча|мячей|апельсин|апельсина|апельсинов|цветок|цветка|цветков|алмаз|алмаза|алмазов|мишки|мишек|тебе|ты знаешь на|процентов|изучен на|слога|слог|сейчас ровно|сейчас|короткая стрелка на|длинная на|который|найди часы|на которых ровно|на которых|короткая стрелка между'.split('|'))
for t in sec[S]:
    if t not in drop: add(S,t)
S='Счёт предметов'
TH=[['каштан','каштана','каштанов'],['шарик','шарика','шариков'],['мяч','мяча','мячей'],['апельсин','апельсина','апельсинов'],['цветок','цветка','цветков'],['алмаз','алмаза','алмазов'],['мишка','мишки','мишек']]
for f in TH:
    for n in range(1,21):
        add(S,'У тебя %s %s.'%(w(n,f[0]=='мишка'),noun(n,f)),'У тебя %d %s.'%(n,noun(n,f)))
S='Часы'
H=['','час','два часа','три часа','четыре часа','пять часов','шесть часов','семь часов','восемь часов','девять часов','десять часов','одиннадцать часов','двенадцать часов']
O=['','первого','второго','третьего','четвёртого','пятого','шестого','седьмого','восьмого','девятого','десятого','одиннадцатого','двенадцатого']
add(S,'Который час?')
for h in range(1,13): add(S,'Сейчас ровно %s!'%H[h])
for h in range(1,13): add(S,'Сейчас %s.'%H[h])
for h in range(1,13): add(S,'Сейчас половина %s!'%O[h])
for h in range(1,13): add(S,'Сейчас половина %s.'%O[h])
for h in range(1,13): add(S,'Найди часы, на которых ровно %s.'%H[h])
for h in range(1,13): add(S,'Найди часы, на которых половина %s.'%O[h])
for h in range(1,13): add(S,'Короткая стрелка на %s, длинная на двенадцать.'%w(h),'Короткая стрелка на %d, длинная на 12.'%h)
for h in range(1,13):
    h2=h%12+1; add(S,'Короткая стрелка между %s и %s, длинная на шесть.'%(w(h),w(h2)),'Короткая стрелка между %d и %d, длинная на 6.'%(h,h2))
S='Фразы с числами'
add(S,'Тебе палочка-выручалочка.')
PW=['палочка-выручалочка','палочки-выручалочки','палочек-выручалочек']
for n in range(2,6): add(S,'Тебе %s %s.'%(w(n,True),noun(n,PW)),'Тебе %d %s.'%(n,noun(n,PW)))
for n in range(1,6): add(S,'%s %s.'%(w(n).capitalize(),noun(n,['слог','слога','слогов'])),'%d %s.'%(n,noun(n,['слог','слога','слогов'])))
for p in range(10,100,10): add(S,'Ты знаешь на %s процентов.'%w(p),'ты знаешь на %d процентов.'%p)
add(S,'Ты знаешь на отлично!','ты знаешь на отлично!')
for p in range(10,100,10): add(S,'Изучен на %s процентов.'%w(p),'изучен на %d процентов.'%p)
for c in ['красные','синие','жёлтые','зелёные','оранжевые','фиолетовые']: add(S,'Лопни все %s шарики!'%c)
S='Числа от нуля до тридцати'
for n in range(0,31): add(S,w(n),str(n))
S='Числа от тридцати одного до ста'
for n in range(31,101): add(S,w(n),str(n))
S='Буквы'
for t in sec['Буквы и звуки']: add(S,nostress(t),t)
S='Слоги'
for t in sec['Слоги']:
    if re.fullmatch(r'[а-яё]+',t) and re.search(r'[аеёиоуыэюя]',t): add(S,t)
S='Слова'
for t in sec['Слова']: add(S,t)
S='Задания для малышей'
for t in sec['Задания для малышей']: add(S,t)
# write
import unicodedata as _u
def _n(t):
    t=_u.normalize('NFC',t).replace('\u0301','').lower(); t=re.sub(r'[^\w\s-]',' ',t); return ' '.join(t.split())
_seen=set(); _o=[]
for r in out:
    k=_n(r[2])
    if k in _seen: print('dup',r[1]); continue
    _seen.add(k); _o.append(r)
out=_o
secs=[];[secs.append(s) for s,_,_ in out if s not in secs]
txt=['ЗАКОЛДОВАННАЯ ТРОПИНКА — ТЕКСТ ДЛЯ ЗАПИСИ ГОЛОСА (русский)','',
'Как читать:','- Одна строка = одна фраза. Читайте сверху вниз, ничего не пропуская.','- Между фразами пауза около секунды.',
'- Ошиблись — помолчите секунды три и прочитайте эту же фразу заново.','- Строки с ### — заголовки, их не читать. Каждый раздел — отдельная запись (файл).',
'- Слова — спокойно, как будто называете картинку. Числа и буквы — чётко, по одному.','']
for i,s in enumerate(secs,1):
    rows=[r for r in out if r[0]==s]
    txt+=['','### Раздел %d. %s (фраз: %d) ###'%(i,s,len(rows)),'']+[r[1] for r in rows]
open(os.path.join(OUT,'Текст для записи голоса (RU).txt'),'w',encoding='utf-8').write('\n'.join(txt)+'\n')
json.dump([{'sec':i+1,'name':s,'lines':[{'read':r[1],'game':r[2]} for r in out if r[0]==s]} for i,s in enumerate(secs)],open(os.path.join(OUT,'script-ru.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=0)
for i,s in enumerate(secs,1): print(i,s,sum(1 for r in out if r[0]==s))
print('total',len(out))
