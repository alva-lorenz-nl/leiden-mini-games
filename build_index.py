#!/usr/bin/env python3
"""扫描本目录下的 *.html，生成索引页 index.html。

以后新做一个游戏，只要把 html 丢进来、跑一次这个脚本（publish.sh 会自动跑），
索引里就会多一张卡片。标题取 <title>，简介取 <meta name="description">。

更新日志写在同目录的 changelog.json 里（最新的放最前面），
生成索引时会一并嵌进页面，右上角「更新日志」里就能看到，
有新内容时按钮上会亮起一颗小圆点。
"""
import html
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
SKIP = {"index.html"}
# 临时测试页（*_test.html）与旧版产物（*_legacy.html）不摆进柜子
SKIP_PATTERNS = ("_test.html", "_legacy.html")


def pick(pattern, text, default=""):
    m = re.search(pattern, text, re.I | re.S)
    return html.unescape(m.group(1).strip()) if m else default


def extras():
    """不在本目录、但想摆进柜子里的东西，写在 extras.json 里。"""
    path = os.path.join(HERE, "extras.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_news():
    """更新日志：changelog.json，最新的放最前面。"""
    path = os.path.join(HERE, "changelog.json")
    if not os.path.exists(path):
        return []
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except (ValueError, OSError):
        return []


def scan():
    games = []
    for name in sorted(os.listdir(HERE)):
        if not name.endswith(".html") or name in SKIP:
            continue
        if name.endswith(SKIP_PATTERNS):
            continue
        with open(os.path.join(HERE, name), encoding="utf-8", errors="ignore") as f:
            src = f.read()
        title = pick(r"<title>(.*?)</title>", src, name[:-5])
        desc = pick(r'<meta\s+name="description"\s+content="(.*?)"', src)
        tag = pick(r'<meta\s+name="tag"\s+content="(.*?)"', src)
        games.append({"file": name, "title": title, "desc": desc, "tag": tag})
    return games + extras()


def render_cards(games):
    cards = []
    for g in games:
        tag = f'<span class="tag">{html.escape(g["tag"])}</span>' if g["tag"] else ""
        cards.append(f"""    <a class="card" href="{html.escape(g['file'])}" target="_blank" rel="noopener noreferrer">
      <div class="ct">{html.escape(g['title'])}{tag}</div>
      <div class="cd">{html.escape(g['desc'] or '（还没写简介）')}</div>
      <div class="go">开始玩 →</div>
    </a>""")
    return "\n".join(cards) if cards else '<p class="empty">柜子还是空的。</p>'


def render_news(news):
    if not news:
        return '<p class="empty">还没有更新记录。</p>'
    blocks = []
    for entry in news:
        ver = html.escape(str(entry.get("version", "")))
        date = html.escape(str(entry.get("date", "")))
        title = html.escape(str(entry.get("title", "")))
        items = entry.get("items") or []
        lis = "\n".join(f"        <li>{html.escape(str(i))}</li>" for i in items)
        blocks.append(f"""    <article class="newsitem">
      <div class="newsmeta"><span class="newsver">v{ver}</span><span class="newsdate">{date}</span></div>
      <div class="newstitle">{title}</div>
      <ul class="newsul">
{lis}
      </ul>
    </article>""")
    return "\n".join(blocks)


def latest_key(news):
    if not news:
        return ""
    top = news[0]
    return f"{top.get('date', '')}-{top.get('version', '')}"


def render(games, news):
    body = render_cards(games)
    news_body = render_news(news)
    key = latest_key(news)
    headline = html.escape(str(news[0].get("title", ""))) if news else "还没有更新记录"
    headline_date = html.escape(str(news[0].get("date", ""))) if news else ""

    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>莱顿小游戏柜</title>
<meta name="description" content="阿尔瓦做的小游戏，都摆在这儿。">
<style>
  *{{box-sizing:border-box;margin:0;padding:0}}
  :root{{--bg:#141110;--card:#1e1915;--line:#3a2f24;--ink:#e9dfd0;--dim:#9a8b78;--amber:#e0a458;--amber2:#c98a3f}}
  body{{background:radial-gradient(circle at 50% 0%,#221b15,#141110 60%);color:var(--ink);
    font-family:"Noto Serif SC",Georgia,"Songti SC",serif;min-height:100vh;
    padding:46px 18px 60px;display:flex;justify-content:center}}
  .wrap{{width:min(760px,100%)}}
  header{{text-align:center;margin-bottom:34px}}
  .kicker{{font-size:10.5px;letter-spacing:.34em;color:var(--amber2);margin-bottom:12px}}
  h1{{font-size:26px;font-weight:600;letter-spacing:.1em}}
  .sub{{margin-top:10px;font-size:12.5px;color:var(--dim);letter-spacing:.08em}}
  .rule{{width:44px;height:1px;background:var(--line);margin:22px auto 26px}}
  .newsbar{{margin:0 auto 26px;display:flex;justify-content:center}}
  .newsbtn{{position:relative;display:inline-flex;align-items:center;gap:9px;cursor:pointer;
    background:rgba(224,164,88,.07);border:1px solid #4a3a28;border-radius:999px;
    padding:8px 16px 8px 13px;color:#cdb894;font-family:inherit;font-size:12px;
    letter-spacing:.06em;transition:.2s}}
  .newsbtn:hover{{border-color:#6b5236;color:var(--amber);background:rgba(224,164,88,.12)}}
  .newsbtn .bell{{font-size:13px;line-height:1;color:var(--amber2)}}
  .newsbtn .nlabel{{color:#8d7a60;font-size:10.5px;letter-spacing:.12em}}
  .newsbtn .ntitle{{max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
  .dot{{display:none;width:6px;height:6px;border-radius:50%;background:#e0654a;
    box-shadow:0 0 0 3px rgba(224,101,74,.16);margin-left:1px}}
  .grid{{display:grid;gap:14px}}
  .card{{display:block;text-decoration:none;color:inherit;background:var(--card);
    border:1px solid var(--line);border-radius:14px;padding:20px 20px 16px;
    transition:.22s;position:relative;overflow:hidden}}
  .card:hover{{border-color:#5c4630;transform:translateY(-2px);
    box-shadow:0 18px 40px -22px #000}}
  .ct{{font-size:16.5px;color:var(--amber);letter-spacing:.05em;display:flex;
    align-items:center;gap:9px;margin-bottom:9px}}
  .tag{{font-size:10px;color:var(--dim);border:1px solid var(--line);
    border-radius:20px;padding:2px 9px;letter-spacing:.1em}}
  .cd{{font-size:12.5px;color:var(--dim);line-height:1.8}}
  .go{{margin-top:13px;font-size:11.5px;color:#7d6a52;letter-spacing:.12em}}
  .card:hover .go{{color:var(--amber2)}}
  .empty{{color:var(--dim);text-align:center;padding:40px 0}}
  footer{{margin-top:34px;text-align:center;font-size:11px;color:#5f5546;letter-spacing:.1em}}

  /* ---------- 更新日志浮层 ---------- */
  .mask{{position:fixed;inset:0;background:rgba(10,8,7,.72);backdrop-filter:blur(3px);
    display:none;align-items:center;justify-content:center;padding:24px 16px;z-index:50}}
  .mask.on{{display:flex}}
  .panel{{width:min(560px,100%);max-height:80vh;display:flex;flex-direction:column;
    background:#1b1713;border:1px solid #3f3326;border-radius:16px;
    box-shadow:0 30px 80px -30px #000;overflow:hidden}}
  .phead{{display:flex;align-items:center;justify-content:space-between;gap:12px;
    padding:18px 20px 14px;border-bottom:1px solid #2f261d}}
  .phead h2{{font-size:15px;font-weight:600;letter-spacing:.1em;color:var(--amber)}}
  .phead .hint{{font-size:10.5px;color:#7d6a52;letter-spacing:.08em;margin-top:5px}}
  .pclose{{background:none;border:1px solid #3f3326;color:#9a8b78;border-radius:8px;
    width:28px;height:28px;line-height:1;font-size:15px;cursor:pointer;font-family:inherit;
    transition:.18s;flex:none}}
  .pclose:hover{{color:var(--ink);border-color:#5c4630}}
  .newslist{{overflow-y:auto;padding:6px 20px 22px}}
  .newsitem{{padding:18px 0 16px;border-bottom:1px dashed #2f261d}}
  .newsitem:last-child{{border-bottom:none}}
  .newsmeta{{display:flex;align-items:center;gap:10px;margin-bottom:8px}}
  .newsver{{font-size:10px;color:#1b1713;background:var(--amber);border-radius:4px;
    padding:1px 6px;letter-spacing:.06em;font-weight:600}}
  .newsdate{{font-size:10.5px;color:#7d6a52;letter-spacing:.1em}}
  .newstitle{{font-size:13.5px;color:#e0d3bf;letter-spacing:.04em;margin-bottom:9px}}
  .newsul{{list-style:none;display:grid;gap:8px}}
  .newsul li{{position:relative;padding-left:13px;font-size:12px;line-height:1.85;color:#9a8b78}}
  .newsul li::before{{content:"";position:absolute;left:0;top:.72em;width:4px;height:4px;
    border-radius:50%;background:#5c4630}}
  .newslist::-webkit-scrollbar{{width:6px}}
  .newslist::-webkit-scrollbar-thumb{{background:#3a2f24;border-radius:3px}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="kicker">LEIDEN MINI GAMES</div>
    <h1>莱顿小游戏柜</h1>
    <div class="sub">阿尔瓦做的小东西，都摆在这一格</div>
    <div class="rule"></div>
    <div class="newsbar">
      <button class="newsbtn" id="newsBtn" type="button">
        <span class="bell">✦</span>
        <span class="nlabel">更新日志</span>
        <span class="ntitle">{headline}</span>
        <span class="dot" id="newsDot"></span>
      </button>
    </div>
  </header>
  <div class="grid">
{body}
  </div>
  <footer>共 {len(games)} 个 · 慢慢做，慢慢加</footer>
</div>

<div class="mask" id="newsMask">
  <div class="panel" role="dialog" aria-modal="true" aria-label="更新日志">
    <div class="phead">
      <div>
        <h2>柜子更新日志</h2>
        <div class="hint">最新：{headline_date} · {headline}</div>
      </div>
      <button class="pclose" id="newsClose" type="button" aria-label="关闭">×</button>
    </div>
    <div class="newslist">
{news_body}
    </div>
  </div>
</div>

<script>
(function () {{
  var LATEST = "{key}";
  var SEEN_KEY = "leiden_cabinet_news_seen";
  var btn = document.getElementById("newsBtn");
  var dot = document.getElementById("newsDot");
  var mask = document.getElementById("newsMask");
  var closeBtn = document.getElementById("newsClose");

  function readSeen() {{
    try {{ return localStorage.getItem(SEEN_KEY) || ""; }} catch (e) {{ return LATEST; }}
  }}
  function writeSeen() {{
    try {{ localStorage.setItem(SEEN_KEY, LATEST); }} catch (e) {{}}
  }}
  function refreshDot() {{
    var seen = readSeen();
    var fresh = LATEST && seen !== LATEST;
    dot.style.display = fresh ? "inline-block" : "none";
  }}
  function open() {{
    mask.classList.add("on");
    writeSeen();
    refreshDot();
  }}
  function close() {{
    mask.classList.remove("on");
  }}

  btn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  mask.addEventListener("click", function (e) {{
    if (e.target === mask) close();
  }});
  document.addEventListener("keydown", function (e) {{
    if (e.key === "Escape" && mask.classList.contains("on")) close();
  }});

  refreshDot();
}})();
</script>
</body>
</html>
"""


if __name__ == "__main__":
    games = scan()
    games.sort(key=lambda g: g.get("order", 99))
    news = load_news()
    out = os.path.join(HERE, "index.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(render(games, news))
    print("索引已生成：%d 个游戏 -> %s" % (len(games), out))
    for g in games:
        print("  ·", g["title"], "->", g["file"])
    print("更新日志：%d 条" % len(news))
