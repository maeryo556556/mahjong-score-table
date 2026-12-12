#!/usr/bin/env python3
"""ストア掲載文（docs/store/metadata/）の文字数を数え、各ストアの上限に収まっているか確認する（Issue #123）。

文字数は Unicode のコードポイント数で数える（ファイル末尾の改行 1 つは数えない）。
App Store のキーワードは「100文字」を「100バイト（UTF-8）」と解釈する説もあるため、厳しい方の
バイト数でも上限に収まることを確認する。キーワードは区切りのカンマの前後に空白を入れない。

Usage:
  python3 scripts/check_store_metadata.py   # 表を出力し、上限を超えた項目があれば終了コード 1
"""

import os
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'store', 'metadata')

# (ストア, ファイル, 項目名, 上限の文字数, バイト数でも確認するか)
FIELDS = [
    ('App Store', 'app-store/ja/name.txt', 'アプリ名', 30, False),
    ('App Store', 'app-store/ja/subtitle.txt', 'サブタイトル', 30, False),
    ('App Store', 'app-store/ja/promotional_text.txt', 'プロモーションテキスト', 170, False),
    ('App Store', 'app-store/ja/keywords.txt', 'キーワード', 100, True),
    ('App Store', 'app-store/ja/description.txt', '説明文', 4000, False),
    ('Google Play', 'google-play/ja-JP/title.txt', 'アプリ名', 30, False),
    ('Google Play', 'google-play/ja-JP/short_description.txt', '簡単な説明', 80, False),
    ('Google Play', 'google-play/ja-JP/full_description.txt', '詳しい説明', 4000, False),
]
# 改行を含めてよい項目（それ以外は 1 行）
MULTILINE_FIELDS = {'説明文', '詳しい説明'}


def read_field(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        text = f.read()
    return text[:-1] if text.endswith('\n') else text


def main():
    ok = True
    print('| ストア | 項目 | 文字数 | UTF-8 バイト数 | 上限 | 判定 |')
    print('| --- | --- | ---: | ---: | ---: | --- |')
    for store, rel, label, limit, check_bytes in FIELDS:
        text = read_field(rel)
        chars = len(text)
        nbytes = len(text.encode('utf-8'))
        within = chars <= limit and (not check_bytes or nbytes <= limit)
        if label not in MULTILINE_FIELDS:
            within = within and '\n' not in text
        if label == 'キーワード':
            within = within and ', ' not in text and ' ,' not in text
        ok = ok and within
        limit_label = f"{limit}（バイト数でも）" if check_bytes else str(limit)
        print(f"| {store} | {label} | {chars} | {nbytes} | {limit_label} | {'OK' if within else 'NG'} |")
    if not ok:
        print('\n上限を超えた（または形式が正しくない）項目があります', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
