# AIyabane / TCG-T サイト

既存の GitHub Pages サイトです（CNAME `aiyabane.com`）。2026-10-24 から、全ページを**ビルド不要の HTML**にそろえた（Jekyll のテーマは使っていない）。

## 構成

| URL | ファイル | 作り方 |
|---|---|---|
| `/` | `index.html` | 直接編集（AIyabane の入口・アプリ一覧・事業者情報） |
| `…/en/`（日本語のページごと） | 各 `index.html` | 直接編集。英語版（2026-10-27〜28 追加）。下の「英語のページ」 |
| `…/zh/`・`ko/`・`es/`・`fr/`・`pt/`（英語のページごと） | 各 `index.html` | 直接編集。英語版から訳した5言語（2026-12-04 追加）。下の「5言語のページ」 |
| `/privacy/`・`/delete-account/`（と各言語の `en/`・`zh/`・`ko/`・`es/`・`fr/`・`pt/`）・`/tokushoho/` | 各 `index.html` | **原稿 `_src/*.md` を `python3 tools/build_pages.py` で組み立てる**。HTML を直接直さない |
| `/tcg-t/…` | 各 `index.html` | 直接編集（下記） |

- `/tcg-t/` 以下のページの共有用画像（OGP）は `tcg-t/assets/ogp.png`（1200×630。元は TCG-T の `assets/brand/tcgt-ogp-v1.svg`）。X 用に `twitter:card` を `summary_large_image` にしている。屋号のトップ（`/`）はアプリアイコンのまま
- 見た目は全ページ `tcg-t/assets/site.css` を使う。ヘッダー・フッターを変えるときは、`tools/build_pages.py` のテンプレートと `index.html`・`tcg-t/` の各ページの両方を直す
- **URL を動かさない。** ストアの登録・アプリ内・AdMob の同意メッセージから指している
- 事業者の氏名は載せない（特商法・個人情報保護法とも「請求があれば遅滞なく開示」の書き方。方針は本部 `private/business-identity.md`）

## TCG-T のページ

- `tcg-t/index.html`：紹介
- `tcg-t/guide/index.html`：ガイド一覧・検索
- `tcg-t/guide/start/`：入門（設定・みんなの盤面・自分の画像・受け取ったZIP。みんなの盤面と通知は 1.0.9〜）
- `tcg-t/guide/deck/`：デッキ作成
- `tcg-t/guide/solo/`：一人回し
- `tcg-t/guide/records/`：対戦の記録（アプリの外の対戦・ダッシュボード・勝敗マトリックス・大会シミュレート・JSON。1.0.7〜）
- `tcg-t/guide/probability/`：確率計算（ドロー計算機・コンボ確率・確率の読み）
- `tcg-t/guide/online/`：オンライン
- `tcg-t/guide/custom/`：発展（詳細設定・クイック操作）
- `tcg-t/guide/zip/`：発展（ZIP作成）
- `tcg-t/guide/decorations/`：装飾（スリーブ・プレイマット・利用条件）
- `tcg-t/guide/billing/`：料金・ポイント・Premium（価格はストアの表示に合わせる）
- `tcg-t/support/`：FAQ・問い合わせ
- `tcg-t/updates/`：更新情報

- TCG-T 配下はビルド不要の HTML/CSS/JavaScript。各 HTML を直接編集する。共通のヘッダー・フッターを変えるときは全ページに反映する
- 操作アイコンは各機能の手順に併記している。共通スタイルは `tcg-t/assets/inline-icons.css`、画像は `tcg-t/assets/icons/`
- 文章のもとになった原稿・広報の資料は、アプリのリポジトリ（`~/work/TCG-T`）の `docs/marketing/`。公開物の一覧は同じリポジトリの `docs/public-inventory.md`
- 画面例はデモ用のカードで撮ったもの。実在のカードゲームの名前・画像を載せない

## 英語のページ（2026-10-28）

- 日本語のページには、ひとつ下の `en/` に英語版がある（例: `/tcg-t/guide/solo/` ↔ `/tcg-t/guide/solo/en/`）。特商法（`/tokushoho/`）だけは日本の法律のための表記なので英語版を作らず、英語ページからは「(Japanese)」と書いてリンクする
- 対になるページは、ヘッダーのナビに相手の言語へのリンク（「English」／「日本語」）と `<link rel="alternate" hreflang>` を置く。**片方の内容を変えたら、もう片方も直す**
- 英語版の画面写真は `tcg-t/assets/en/`（ストア用の英語スクショ `TCG-T/demo/screenshots/final/ios-6.9/en/` を幅 1000px の JPEG にしたもの）。英語版が無い `decor-board-*.jpg`・`online-self.jpg`・`online-opp.jpg` は日本語の画面のままで、説明文に「Japanese screen」と書いている
- 英語のサポートはメールを主な窓口にしている（問い合わせフォームが日本語のため）
- 検索・コピーの文言は `tcg-t/assets/site.js` が `<html lang>` を見て切り替える
- 法律まわりの英語ページのヘッダー・フッターのリンク先は `tools/build_pages.py` の `LABELS['en']`

## 5言語のページ（2026-12-04）

- 英語のページがあるところには、`zh/`（簡体字）・`ko/`・`es/`・`fr/`・`pt/`（ブラジル）の訳もある（AIyabane のトップ・TCG-T の紹介・ガイド12ページ・サポート・更新情報・プライバシーポリシー・アカウントの削除）。特商法だけは日本語のまま
- 訳は英語版から Claude が作った（レビューはまだ）。アプリの画面の名前は、アプリの各言語の文言（TCG-T の `src/i18n/locales/`）にそろえた。言葉づかいは ko 합니다체・es tú・fr vous・pt você
- 画像は英語のもの（`tcg-t/assets/en/`）を使う。トップの動き（`motion.js`）も日本語以外は英語の画面を流す
- `<html lang>` は `zh-CN`・`pt-BR`、それ以外は2文字。ストアのリンクの `hl=` と問い合わせの `?lang=` も各言語にしてある
- **言語の切り替えはヘッダーの地球の印**（`<details class="langmenu">`。ページの日本語・英語にも入れた）。`hreflang` は7言語と `x-default`（英語）
- **英語のページを直したら、5言語のページも同じところを直す**（訳を作り直す仕組みは残していない。HTML を直接直す）
- 法律まわりは原稿 `_src/privacy-<言語>.md`・`delete-account-<言語>.md`。訳のページの頭に「英語版が優先する」と書き、メタの欄から英語版へリンクする。ヘッダー・フッターの文言は `tools/build_pages.py` の `_MORE`
- 検索の件数・コピーの文言は `tcg-t/assets/site.js` の `texts`（7言語）

## 公開日に直したところ（2026-10-31）

- トップ（日英）・`/tcg-t/`（日英）・更新情報（日英）の「準備中」「Coming soon」を、App Store（`id6814529505`）・Google Play（`com.tcgt.app`）へのリンクに差し替えた。更新情報には 1.0.1（初回公開）を載せた

## 見た目の決まり（2026-12-04）

AIyabane のトップ・TCG-T のページ・ことふだカードゲーム（`/kotofuda/`）で、同じ土台を使う。正は `tcg-t/assets/site.css` の `:root`。ことふだの側は TCG-T リポジトリの `web/card-maker/site/assets/site.css`（同じ値を写してある）。

- 方向: **和紙のような淡い地に、墨色の文字。** 暗い帯（紺のヒーロー）は使わない。最初の画面は、差し色のごく淡いにじみ（`--wash`）から地の色へ。
- 色: 地 `--bg #fbf8f1`、面 `--surface #fff`、帯 `--paper #f4efe4`、線 `--line #e4dccb`、文字 `--ink #23262f`、補助の文字 `--muted #5f6675`、リンクと主色は藍 `--blue #3257ad`（押したとき `--blue-deep #28478f`）、フォーカスの輪 `--focus #d9952a`。
- 製品ごとの差し色: AIyabane・TCG-T は藍。ことふだは朱 `#c23a1c`（主役のボタンだけ。リンクは藍）。
- 文字: 端末の書体（ウェブフォントは読み込まない。速さと、外へ通信しないため）。本文 16px、いちばん小さい文字は 12px（ロゴの下の英字だけスマホで 11px）。
- 押す所: 高さ 44px 以上（メニュー・札・目次・パンくず・フッターのリンク）。文の中のリンクは対象外。角丸はボタン 12px・カード 16px。
- 色の差: 文字と地で 4.5:1 以上。色を足したら測る。
- 確かめ方: スマホ幅 375px とデスクトップ幅で、トップ・`/tcg-t/`・`/tcg-t/guide/start/`・`/tcg-t/support/`・`/kotofuda/` を見る。

## ローカル確認

リポジトリ直下で `python3 -m http.server 8765 --bind 127.0.0.1` を実行し、`http://127.0.0.1:8765/tcg-t/` を開く。法律まわりのページも組み立て済みの HTML なので、この簡易サーバーで確認できる。

## 公開

`main` に push すると GitHub Pages から配信される。**push は毎回ユーザーの確認を取ってから。** push したら実 URL を開いて確かめる。
