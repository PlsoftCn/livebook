#!/usr/bin/env python3
"""把「沪教版（五四学制）数学 九年级上册」渲染成书页贴图 + book.json。

这册不在项目自带的 33 册里，单独走这个脚本，不动 render_pages.py 的公共配置。
PDF 放在 pdf/数学/上海教育出版社（五四学制）/九年级上册.pdf
输出 public/books/shuxue-9s-wz/{hi,lo,mid}/NNN.jpg + book.json

印刷页码 = PDF 0 起序号 - 6（已逐章核对：第27章 idx7、第28章 idx49、第29章 idx91、
第30章 idx118、综合与实践 idx150）。
"""
import json
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "pdf" / "数学" / "上海教育出版社（五四学制）" / "九年级上册.pdf"
BOOK_ID = "shuxue-9s-wz"
OUT = ROOT / "public" / "books" / BOOK_ID
OFFSET = 6

HI_HEIGHT = 2048
LO_HEIGHT = 480
MID_HEIGHT = 720

# 印刷页码抄自课本目录页（第 4、5 页）
CHAPTERS = [
    ("第27章 二次函数", 1, [
        ("27.1 二次函数的概念", 2),
        ("27.2 二次函数的图像与性质", 5),
        ("27.3 确定二次函数的表达式", 21),
        ("27.4 二次函数与一元二次方程", 26),
        ("27.5 二次函数的简单应用", 33),
        ("内容提要", 38),
        ("复习题", 40),
    ]),
    ("第28章 相似三角形", 43, [
        ("28.1 成比例的线段", 44),
        ("28.2 相似三角形", 54),
        ("28.3 相似多边形", 69),
        ("28.4 位似多边形", 72),
        ("阅读材料 黄金分割与三角形的垂心", 78),
        ("内容提要", 82),
        ("复习题", 83),
    ]),
    ("第29章 三角初步", 85, [
        ("29.1 锐角的正弦、余弦与正切", 86),
        ("29.2 解直角三角形", 97),
        ("阅读材料 锐角三角比之间的关系", 107),
        ("内容提要", 108),
        ("复习题", 109),
    ]),
    ("第30章 投影与视图", 112, [
        ("30.1 投影", 113),
        ("30.2 三视图", 123),
        ("30.3 立体模型的制作", 136),
        ("内容提要", 141),
        ("复习题", 142),
    ]),
    ("综合与实践", 144, [
        ("探寻测量高度的方法", 145),
        ("城市原点", 148),
    ]),
    ("附录 部分中英文词汇索引", 151, []),
]


def main():
    if not PDF.is_file():
        raise SystemExit(f"找不到 PDF：{PDF}")
    for sub in ("hi", "lo", "mid"):
        (OUT / sub).mkdir(parents=True, exist_ok=True)

    doc = pymupdf.open(PDF)
    rect = doc[1].rect
    for i, page in enumerate(doc):
        sizes = [("hi", HI_HEIGHT, 86), ("lo", LO_HEIGHT, 72)]
        if i == 0:
            sizes.append(("mid", MID_HEIGHT, 82))
        for sub, height, quality in sizes:
            target = OUT / sub / f"{i:03d}.jpg"
            if target.exists():
                continue
            zoom = height / page.rect.height
            pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
            pix.save(target, jpg_quality=quality)
        print(f"\r渲染 {i + 1}/{doc.page_count}", end="", flush=True)
    print()

    chapters = [
        {
            "title": title,
            "page": page + OFFSET,
            "sections": [{"title": t, "page": p + OFFSET} for t, p in sections],
        }
        for title, page, sections in CHAPTERS
    ]
    manifest = {
        "id": BOOK_ID,
        "title": "数学 九年级上册（五四学制）",
        "publisher": "沪教版",
        "pageCount": doc.page_count,
        "pageSize": [round(rect.width, 3), round(rect.height, 3)],
        "pageOffset": OFFSET,
        "chapters": chapters,
    }
    (OUT / "book.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print("写入", OUT / "book.json", "页数", doc.page_count)


if __name__ == "__main__":
    main()
