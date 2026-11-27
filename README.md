# 口播工作台 koubo-studio

总览页：https://evenna.github.io/koubo-studio/

## 结构（每期固定四格）
```
episodes/NN-slug/
  script/      稿子：draft-v1.md, draft-v2.md … 你确认后存成 final.md
  storyboard/  分镜：同上，按你录完的口播写
  anim/        动画：只留定稿版源码（大素材/成片 mp4 放 evans-home 或 Release，这里放链接）
  publish/     发布包：标题/文案/标签
```
- 编号越大越新，总览页最新的在最上面。
- 没确认的旧版本不保留；定稿后草稿删掉，只留 final。
- 改完跑 `python3 build.py`，md 自动生成可看的网页，再 push。
