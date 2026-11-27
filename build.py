#!/usr/bin/env python3
"""koubo-studio 总览页生成器。
每期一个文件夹 episodes/NN-slug/，里面固定四格：
  script/      稿子（draft-vN.md 草稿，final.md 你确认的定稿）
  storyboard/  分镜（同上）
  anim/        动画源码（只留定稿版）
  publish/     发布包
期数信息写在 EPISODES 里，跑 python3 build.py 重新生成所有网页。
"""
import html, pathlib, re, markdown

ROOT = pathlib.Path(__file__).parent
EP = ROOT / "episodes"
GH = "https://github.com/Evenna/koubo-studio"
EH = "https://evenna.github.io/evans-home"

# status: draft=改稿中, wait=等你录, anim=做动画中, done=已定稿
EPISODES = [
  ("10-ai-infra", "AI Infra 是什么", "draft", "初稿 v1 待你审", []),
  ("09-loop-transformer", "Loop Transformer 循环架构", "done", "4 分钟稿 + 剪辑脚本 · 纸拼贴样片",
     [("样片", f"{EH}/collage-v2/")]),
  ("08-xiaodou", "小豆 Personal Agent", "done", "竖版 49 镜 · 4:22",
     [("成片", f"{EH}/xiaodou-fde/"), ("在线源码预览", f"{EH}/xiaodou-fde/src/player.html"),
      ("源码", "https://github.com/Evenna/evans-home/tree/main/xiaodou-fde/src")]),
  ("07-fde", "FDE 前线部署工程师", "done", "横版 29 镜 · 2:31 · 含发布包",
     [("成片", f"{EH}/fde-talk/"), ("在线源码预览", f"{EH}/fde-talk/src/player.html"),
      ("源码", "https://github.com/Evenna/evans-home/tree/main/fde-talk/src"),
      ("3D 版样片", f"{EH}/fde-3d/")]),
  ("06-riemann", "黎曼猜想 · Claude 41 天", "done", "按你录音对位的剪辑分镜 v5 · 64 镜 4:38", []),
  ("05-distill", "大模型蒸馏", "done", "12 段白线透明底动画 3840×2160",
     [("动画下载 v2（07–12）", "https://github.com/Evenna/distill-anim-assets/releases/download/distill-v2/distill_anim_v2.zip"),
      ("动画下载 v1（01–06）", "https://github.com/Evenna/distill-anim-assets/releases/download/distill-v1/distill_anim_v1.zip")]),
  ("04-deepseek", "DeepSeek", "done", "6 段白线透明底动画", []),
  ("03-model-training", "模型是怎么训练出来的", "done", "定稿 v3 · 1900 字", []),
  ("02-agent-moat", "通用 Agent 会吃掉垂直 Agent 吗", "done", "定稿 · 2000 字", []),
  ("01-diffusion", "扩散模型 · AI 替代", "done", "单段动画",
     [("动画下载", "https://github.com/Evenna/diffusion-anim-assets/releases/download/v1/diffusion-ai-replace-1080p.mov")]),
]
STAT = {"draft": ("改稿中", "#E9B44C"), "wait": ("等你录音", "#7FB2FF"),
        "anim": ("做动画中", "#E5673F"), "done": ("已定稿", "#8FD3B4")}
SLOTS = [("script", "稿子"), ("storyboard", "分镜"), ("anim", "动画"), ("publish", "发布")]

CSS = """
*{box-sizing:border-box}body{margin:0;background:#0D0E11;color:#F2EDE4;font:15px/1.7 -apple-system,"PingFang SC","Noto Sans SC",sans-serif}
.w{max-width:980px;margin:0 auto;padding:56px 28px 90px}a{color:#F2EDE4}
h1{font-size:34px;margin:0 0 6px;letter-spacing:.02em}.sub{color:#8a8f98;margin:0 0 40px}
.flow{display:flex;gap:0;margin:0 0 44px;border-top:1px solid #23262c;border-bottom:1px solid #23262c}
.flow div{flex:1;padding:14px 10px;font-size:13px;color:#8a8f98}.flow b{display:block;color:#F2EDE4;font-size:14px}
.ep{display:grid;grid-template-columns:64px 1fr;gap:18px;padding:26px 0;border-top:1px solid #1b1d22}
.no{font:600 28px/1 "Bebas Neue",Impact,sans-serif;color:#4a4f58}
.t{font-size:19px;font-weight:600}.st{font-size:12px;margin-left:10px;padding:1px 8px;border-radius:9px;border:1px solid}
.note{color:#8a8f98;font-size:13px;margin:2px 0 12px}
.row{display:grid;grid-template-columns:52px 1fr;font-size:14px;line-height:2}.row span{color:#5c616b}
.row a{margin-right:16px;text-decoration:none;border-bottom:1px solid #3a3e46}.row a:hover{border-color:#E5673F}
.row i{color:#3d414a;font-style:normal}a.fin{border-color:#8FD3B4}
.doc{max-width:820px}.doc pre{white-space:pre-wrap;background:#14161a;padding:14px}.doc table{border-collapse:collapse}
.doc td,.doc th{border:1px solid #2a2d33;padding:4px 8px}.back{color:#8a8f98;text-decoration:none;font-size:13px}
"""

def page(title, body):
    return f'<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)}</title><style>{CSS}</style></head><body><div class="w">{body}</div></body></html>'

def render_doc(src: pathlib.Path, ep_title):
    txt = src.read_text(encoding="utf-8", errors="ignore")
    if src.suffix in (".md", ".txt"):
        body = markdown.markdown(txt, extensions=["tables", "fenced_code"]) if (txt.count("#") > 2 or "|" in txt) else \
            "".join(f"<p>{html.escape(l)}</p>" for l in txt.splitlines() if l.strip())
    else:
        return None
    out = src.with_suffix(".html")
    out.write_text(page(f"{ep_title} · {src.parent.name}/{src.name}",
        f'<a class="back" href="../../../index.html">← 返回总览</a><h1 style="font-size:22px;margin-top:18px">{html.escape(ep_title)} · {src.parent.name}/{src.stem}</h1><div class="doc">{body}</div>'), encoding="utf-8")
    return out

def slot_links(d: pathlib.Path, slot, ep_title):
    f = d / slot
    links = []
    for x in sorted(f.iterdir()) if f.exists() else []:
        if x.name.startswith(".") or x.suffix == ".html" and (x.with_suffix(".md").exists()):
            continue
        rel = f"episodes/{d.name}/{slot}/{x.name}"
        if x.suffix == ".md":
            render_doc(x, ep_title)
            cls = ' class="fin"' if x.stem == "final" else ""
            name = "定稿" if x.stem == "final" else x.stem
            links.append(f'<a{cls} href="{rel[:-3]}.html">{name}</a>')
    if slot == "anim" and any(x.suffix in (".html", ".js") for x in f.iterdir()):
        links.append(f'<a href="{GH}/tree/main/episodes/{d.name}/anim">动画源码</a>')
    if slot == "anim" and any(x.suffix == ".zip" for x in f.iterdir()):
        z = next(x for x in f.iterdir() if x.suffix == ".zip")
        links.append(f'<a href="{GH}/raw/main/episodes/{d.name}/anim/{z.name}">动画下载</a>')
    return links

def main():
    rows = []
    for slug, title, st, note, extra in EPISODES:
        d = EP / slug
        s_txt, s_col = STAT[st]
        lines = []
        for slot, cn in SLOTS:
            ls = slot_links(d, slot, title)
            if slot == "anim":
                ls += [f'<a href="{u}">{n}</a>' for n, u in extra]
            lines.append(f'<div class="row"><span>{cn}</span><div>{"".join(ls) or "<i>—</i>"}</div></div>')
        rows.append(f'<div class="ep"><div class="no">{slug[:2]}</div><div><div class="t">{html.escape(title)}<span class="st" style="color:{s_col};border-color:{s_col}">{s_txt}</span></div><div class="note">{html.escape(note)}</div>{"".join(lines)}</div></div>')
    flow = "".join(f"<div><b>{a}</b>{b}</div>" for a, b in [
        ("① 改稿", "Manta 拉稿 → draft-vN"), ("② 你审 + 录", "确认的 → final"),
        ("③ 分镜", "按录音写 → storyboard"), ("④ 动画", "源码 + 卡点 → anim"), ("⑤ 发布包", "→ publish")])
    body = f'<h1>口播工作台</h1><p class="sub">每期一行，按「稿子 → 分镜 → 动画 → 发布」排好。绿色边的是定稿，其余是草稿。最新的在最上面。</p><div class="flow">{flow}</div>{"".join(rows)}'
    (ROOT / "index.html").write_text(page("口播工作台", body), encoding="utf-8")
    print("ok", len(rows))

if __name__ == "__main__":
    main()
