# 7つの命術 総合占い：src/ と data/texts.json から public/ を作る
# 使い方: python build.py   → docs/（index.html・解説ページ jutsu/・CNAME・robots・sitemap）
import io, os, sys, json, shutil, datetime as dt, html as H
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(here))
import seo_faq

SRC, PUB = os.path.join(here, 'src'), os.path.join(here, 'docs')
URL = 'https://meijutsu.hibitool.com/'
TX = json.load(io.open(os.path.join(here, 'data', 'texts.json'), encoding='utf-8'))
VER = dt.datetime.now().strftime('%Y%m%d%H%M')
os.makedirs(os.path.join(PUB, 'jutsu'), exist_ok=True)

def w(path, s):
    full = os.path.join(PUB, path); os.makedirs(os.path.dirname(full), exist_ok=True)
    io.open(full, 'w', encoding='utf-8', newline='\n').write(s)

# トップ
src = io.open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
if '<!--FAQ-->' not in src: src = src.replace('</head>', '<!--FAQ--><!--/FAQ-->\n</head>', 1)
page = src.replace('{{TEXTS}}', json.dumps(TX, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')).replace('{{VER}}', VER)
w('index.html', seo_faq.apply(page))
for fn in ['style.css', 'calc.js', 'app.js']: shutil.copyfile(os.path.join(SRC, fn), os.path.join(PUB, fn))
shutil.copytree(os.path.join(here, 'assets', 'img'), os.path.join(PUB, 'img'), dirs_exist_ok=True)
for fn in ['favicon.svg', 'favicon-48.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'og-image.png']:
    if os.path.exists(os.path.join(here, 'assets', fn)): shutil.copyfile(os.path.join(here, 'assets', fn), os.path.join(PUB, fn))

# 解説ページ
HEAD = '''<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="google-adsense-account" content="ca-pub-3965836277553422">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3965836277553422" crossorigin="anonymous"></script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#1f3a5f">
<link rel="icon" href="../favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../icon-180.png">
<meta property="og:type" content="article"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{url}"><meta property="og:image" content="{site}og-image.png">
<link rel="stylesheet" href="../style.css?v={ver}">
<script type="application/ld+json">{crumb}</script>
</head>
<body>
<header class="hero"><div class="wrap"><p class="eyebrow">7つの命術 総合占い</p><p style="margin:2px 0 0"><a href="../" style="color:#f3ecdc;font-family:var(--mi);font-size:22px;font-weight:700;text-decoration:none">7つの命術 総合占い</a></p></div></header>
<main class="wrap">
<p class="crumb"><a href="../">トップ</a> › <a href="./">7つの命術の解説</a>{crumb_here}</p>
<article class="read">
'''
FOOT = '''</article>
<p style="text-align:center;margin:24px 0"><a class="btn" href="../" style="text-decoration:none;display:inline-block">生年月日で7つの命術を占う</a></p>
</main>
<footer><div class="wrap">
 <p><a href="./">7つの命術の解説</a><a href="https://hibitool.com/">ひびツール</a><a href="https://hibitool.com/yomimono/">読み物</a><a href="https://hibitool.com/about.html">運営者情報</a><a href="https://hibitool.com/privacy.html">プライバシーポリシー</a><a href="https://hibitool.com/contact.html">お問い合わせ</a></p>
 <p>解説の文章はこのサイトのオリジナルです。占いの結果は楽しみとしてご覧ください。</p>
</div></footer>
</body>
</html>
'''
e = H.escape
def page_html(slug, title, h1, desc, body):
    url = URL + 'jutsu/' + (slug + '.html' if slug else '')
    items = [{"@type": "ListItem", "position": 1, "name": "トップ", "item": URL}, {"@type": "ListItem", "position": 2, "name": "7つの命術の解説", "item": URL + 'jutsu/'}]
    if slug: items.append({"@type": "ListItem", "position": 3, "name": h1, "item": url})
    crumb = json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}, ensure_ascii=False)
    return HEAD.format(title=e(title), desc=e(desc), url=url, site=URL, ver=VER, crumb=crumb, crumb_here=(f' › {e(h1)}' if slug else '')) + f'<h1 style="font-size:26px;margin:0 0 10px">{e(h1)}</h1>\n' + body + FOOT

def dl(items):
    return '<dl>' + ''.join(f'<dt>{k}</dt><dd>{v}</dd>' for k, v in items) + '</dl>'

PAGES = []
# 西洋占星術
body = '''<p>西洋占星術は、生まれた瞬間の空で太陽・月・惑星がどの星座の位置にあったかを読む占いです。古代バビロニアの天体観測に始まり、ギリシャで12星座とハウス（12の部屋）の考え方が整いました。雑誌の「星座占い」は太陽の星座だけを使ったものですが、本来は月や金星、火星、上昇点（ASC）など、いくつもの天体を組み合わせて読みます。</p>
<h2>12星座の性格</h2>''' + ''.join(f'<h3>{s["name"]}（{s["el"]}・{s["mode"]}）</h3><p>{s["text"]}</p><p><b>月が{s["name"]}</b>：{s["moon"]}<br><b>ASCが{s["name"]}</b>：{s["asc"]}</p>' for s in TX['signs']) + '''
<h2>天体が表すもの</h2>''' + dl([(v.split('：')[0], v.split('：')[1]) for v in TX['bodies'].values()]) + '''
<h2>エレメントと区分</h2><p>12星座は「火・地・風・水」の4つのエレメントと、「活動・不動・柔軟」の3つの区分に分けられます。火は情熱と行動、地は現実と安定、風は知性と交流、水は感情と共感。活動は自分から始める力、不動は続けて深める力、柔軟は変化に合わせる力を表します。天体がどのエレメントに多く集まるかで、その人の持ち味の傾向がわかります。</p>
<h2>アスペクト（天体どうしの角度）</h2>''' + dl([(f'{k}°', v) for k, v in TX['aspects'].items()]) + '''
<h2>ハウス（12の部屋）</h2><p>ハウスは、生まれた時刻と場所から決まる、空を12に分けた部屋です。どのハウスに天体があるかで、その力が人生のどの分野で発揮されやすいかを読みます。生まれた時刻が必要です。</p>''' + dl([(f'{i + 1}室', h) for i, h in enumerate(TX['houses'])])
PAGES.append(('seiyo', '西洋占星術とは｜12星座の性格・月星座・ASCの意味', '西洋占星術', '西洋占星術の基本と、12星座それぞれの性格、月星座・ASC（上昇点）の意味、天体・アスペクト・ハウスの読み方をまとめました。', body))

# 四柱推命
body = '''<p>四柱推命は、生まれた年・月・日・時刻をそれぞれ干支（十干と十二支の組み合わせ）で表し、その4本の柱から性格や運の流れを読む中国の命術です。中心になるのは生まれた日の十干「日干」で、これが自分自身を表します。ほかの干支が日干から見てどんな関係にあるか（通変星）、どんな勢いにあるか（十二運）、木・火・土・金・水の五行がどう偏っているかを読み解きます。</p>
<p>四柱推命の年は1月1日ではなく立春で、月は二十四節気の「節入り」で切り替わります。そのため1月や2月はじめに生まれた人は、ふだん使う干支と違う年の干支になることがあります。</p>
<h2>日干（十干）の性格</h2>''' + ''.join(f'<h3>{s["name"]}（{s["read"]}）＝{s["img"]}</h3><p>{s["text"]}</p>' for s in TX['stems']) + '''
<h2>通変星（十神）の意味</h2>''' + dl([(f'{t["name"]}（{"・".join(t["kw"])}）', t['text']) for t in TX['tsuhen']]) + '''
<h2>十二運の意味</h2><p>十二運は、人の一生にたとえた12段階で、日干がそれぞれの地支の上でどんな勢いを持つかを表します。</p>''' + dl([(j['name'], j['text']) for j in TX['juniun']]) + '''
<h2>五行とは</h2><p>五行は、世界のすべてを木・火・土・金・水の5つの気の巡りで説明する考え方です。木は火を生み、火は土を、土は金を、金は水を、水は木を生む（相生）。また木は土を、土は水を、水は火を、火は金を、金は木を抑える（相剋）。命式の五行が偏っているときは、少ない五行を暮らしに取り入れると整うとされます。</p>'''
PAGES.append(('shichu', '四柱推命とは｜日干の性格・通変星・十二運の意味', '四柱推命', '四柱推命の基本と、日干（十干）10種の性格、通変星（十神）と十二運の意味、五行の考え方をまとめました。', body))

# 算命学
body = '''<p>算命学は、中国の干支術をもとに日本で独自に体系化された命術です。生年月日の干支そのものを「陰占」、そこから導いた星の配置を「陽占」と呼び、陽占は人の体になぞらえた「人体星図」に表します。生まれた時刻は使わないので、時刻がわからない人でもすべて占えるのが特徴です。</p>
<h2>十大主星（人体星図の5つの星）</h2><p>頭・胸・腹・右手・左手の5か所に置かれる星で、中心（胸）の星がその人の本質を表すとされます。</p>''' + ''.join(f'<h3>{s["name"]}（{"・".join(s["kw"])}）</h3><p>{s["text"]}</p>' for s in TX['sanmei_ten']) + '''
<h2>十二大従星（人生の3つの時期）</h2><p>左肩（初年期）・左足（中年期）・右足（晩年期）に置かれる星で、それぞれの時期のエネルギーの強さと質を表します。</p>''' + dl([(j['sanmei'], j['text']) for j in TX['juniun']]) + '''
<h2>天中殺の6つのタイプ</h2><p>天中殺は、生まれた日の干支が属する「旬」で決まる2つの十二支です。12年のうち2年、12か月のうち2か月がその時期にあたります。悪いことが起こる時期というより、自分から新しく始めるより整えることに向いた時期と考えられています。</p>''' + ''.join(f'<h3>{k}天中殺</h3><p>{v["text"]}</p><p>時期：{v["period"]}</p>' for k, v in TX['tenchu'].items())
PAGES.append(('sanmei', '算命学とは｜十大主星・十二大従星・天中殺の意味', '算命学', '算命学の基本と、人体星図の十大主星10種・十二大従星12種の意味、6つの天中殺の性質と時期をまとめました。', body))

# 九星気学
body = '''<p>九星気学は、一白水星から九紫火星までの9つの星で性格や運勢を読み、星の巡りから良い方位や時期を見る占いです。中国の九宮の考え方をもとに、大正時代に日本で体系化されました。生まれ年の星を「本命星」、生まれ月の星を「月命星」と呼びます。年は立春で、月は節入りで切り替わります。</p>
<h2>9つの星の性格</h2>''' + ''.join(f'<h3>{s["name"]}（{"・".join(s["kw"])}）</h3><p>{s["text"]}</p>' for s in TX['kyusei'] if s) + '''
<h2>吉方位の見方</h2><p>九星は毎年・毎月、9つの方位をめぐります。その年や月の盤で、自分の本命星と相性のよい星（五行が相生・比和の星）がある方位が吉方位です。ただし、五黄土星がいる方位（五黄殺）、その反対（暗剣殺）、自分の本命星がいる方位（本命殺）とその反対（本命的殺）、その年・月の十二支の反対（破）は避けるとされます。このサイトの「今日の運勢」では、今月の吉方位を出しています。</p>
<h2>星の求め方</h2><p>本命星は、立春から始まる年の西暦の数字を1けたになるまで足し、11から引いた数（9を超えたら9を引く）で求められます。たとえば2026年は2＋0＋2＋6＝10→1、11−1＝10→1で一白水星です。</p>'''
PAGES.append(('kyusei', '九星気学とは｜9つの星の性格と吉方位の見方', '九星気学', '九星気学の基本と、一白水星〜九紫火星の9つの星の性格、吉方位・凶方位の見方、本命星の求め方をまとめました。', body))

# 紫微斗数
body = '''<p>紫微斗数は、旧暦の生年月日と生まれた時刻から「命盤」を作り、12の宮（人生の分野）に並ぶ星で読む中国の命術です。北極星になぞらえた紫微星を中心に、14の主星と多くの補助の星を配置します。自分を表す「命宮」の星が基本の性格を、ほかの宮が仕事・お金・パートナーなどの分野を表します。生まれた時刻（2時間ごとの区切り）が必要です。</p>
<h2>14の主星</h2>''' + dl([(k, v) for k, v in TX['shibi'].items() if not k.startswith('_')]) + '''
<h2>命宮に主星がないとき</h2><p>''' + TX['shibi']['_empty'] + '''</p>
<h2>四化（生まれ年で変わる4つの働き）</h2>''' + dl([(v.split('：')[0], v.split('：')[1]) for v in TX['shibi']['_hua'].values()]) + '''
<h2>12の宮</h2>''' + dl(list(TX['shibi']['_palace'].items()))
PAGES.append(('shibi', '紫微斗数とは｜14主星の意味と命盤の読み方', '紫微斗数', '紫微斗数の基本と、紫微星・天機星など14主星の意味、四化、12の宮が表す分野をまとめました。', body))

# 宿曜
body = '''<p>宿曜占星術は、月の通り道を27（または28）の「宿」に分け、生まれた日に月がいた宿で性格や運勢、相性を読む占いです。インドで生まれた占星術が中国で「宿曜経」としてまとめられ、平安時代に空海が日本へ伝えたとされます。旧暦の生まれ月の1日にあたる宿から、生まれた日の数だけ進めて本命宿を求めます。</p>
<h2>27宿の性格</h2>''' + dl([(f'{k}宿', v) for k, v in TX['shuku'].items()]) + '''
<h2>相性（三九の秘法）</h2><p>自分の宿から相手の宿までの距離で、2人の関係を「命・業・胎」「栄・親」「友・衰」「安・壊」「危・成」に分けます。距離が1つ目の9宿を「一九」、次を「二九」、最後を「三九」と呼ぶことから三九の秘法といいます。</p>''' + dl([(v['name'], v['text']) for v in TX['sanku'].values()])
PAGES.append(('sukuyo', '宿曜占星術とは｜27宿の性格と相性（三九の秘法）', '宿曜占星術', '宿曜占星術の基本と、昴宿から胃宿まで27宿の性格、三九の秘法による相性の見方をまとめました。', body))

# 数秘術
body = '''<p>数秘術は、生年月日や名前を数に置きかえ、その数が持つ意味から性格や運の流れを読む占いです。古代ギリシャのピタゴラスの「万物は数である」という考えにさかのぼるとされ、近代の西洋で今の形になりました。いちばん大切な数は、生年月日の数字をすべて足して求める「ライフパス数」です。</p>
<h2>数の意味</h2>''' + ''.join(f'<h3>{k}（{"・".join(v["kw"])}）</h3><p>{v["text"]}</p>' for k, v in TX['num'].items()) + '''
<h2>ライフパス数の求め方</h2><p>生年月日の数字を1けたずつすべて足し、1けたになるまで足し続けます。たとえば1990年5月17日なら、1＋9＋9＋0＋5＋1＋7＝32、3＋2＝5でライフパス数は5です。途中で11・22・33になったときは、そこで止めてマスターナンバーとします（このサイトの方式）。</p>
<h2>個人年（9年の周期）</h2><p>生まれた月と日に今年の西暦を足して1けたにした数が、今年の「個人年」です。1から9までの9年で一巡りします。</p>''' + dl([(f'個人年 {k}', v) for k, v in TX['pyear'].items()])
PAGES.append(('suhi', '数秘術とは｜ライフパス数1〜9・11・22・33の意味', '数秘術', '数秘術の基本と、ライフパス数1〜9とマスターナンバー11・22・33の意味、求め方、個人年の読み方をまとめました。', body))

for slug, title, h1, desc, body in PAGES:
    w(f'jutsu/{slug}.html', page_html(slug, title + '｜7つの命術 総合占い', h1, desc, body))
idx = '<p>このサイトで占える7つの命術の解説です。それぞれの成り立ちと、結果に出てくる星や数の意味を、すべてオリジナルの文章でまとめています。</p><ul class="jlinks">' + ''.join(f'<li><a href="{s}.html"><b>{h}</b><br><small>{e(d)}</small></a></li>' for s, t, h, d, b in PAGES) + '</ul>'
w('jutsu/index.html', page_html('', '7つの命術の解説｜西洋占星術・四柱推命・算命学・九星気学・紫微斗数・宿曜・数秘術', '7つの命術の解説', '西洋占星術・四柱推命・算命学・九星気学・紫微斗数・宿曜占星術・数秘術の基本と、星や数の意味をまとめました。', idx))

# 公開用の付属ファイル
today = dt.date.today().isoformat()
urls = [URL, URL + 'jutsu/'] + [URL + f'jutsu/{p[0]}.html' for p in PAGES]
w('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n' for u in urls) + '</urlset>\n')
w('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {URL}sitemap.xml\n')
w('CNAME', 'meijutsu.hibitool.com\n'); w('.nojekyll', '')
gv = os.path.join(os.path.dirname(here), 'kondate-app', 'public', 'google17e460ef0b4cede4.html')
if os.path.exists(gv): shutil.copyfile(gv, os.path.join(PUB, 'google17e460ef0b4cede4.html'))
print('ok', len(urls), 'pages', 'FAQ', io.open(os.path.join(PUB, 'index.html'), encoding='utf-8').read().count('"@type": "Question"'))
