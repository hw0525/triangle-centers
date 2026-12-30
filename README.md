# 三角形五心互動探索

拖曳三角形的頂點 A、B、C，即時觀察外心、內心、重心、垂心、旁心的位置變化。適合國中、高中數學課堂示範或學生自學。

## 功能

| 分頁 | 呈現重點 |
|---|---|
| 外心 | 三邊中垂線（可按鈕顯示／隱藏）與外接圓；銳角（內部）、直角（斜邊中點，R = 斜邊 ÷ 2）、鈍角（外部）三種情況對照；正弦定理 a / sin A = 2R 驗算 |
| 內心 | 角平分線（可按鈕顯示／隱藏）與內切圓；三種三角形內心皆在內部；分色面積分割推導 **Δ = ½·r·(a+b+c) = r·s**，並代入數值驗算；**切割動畫**：把 △IAB、△IBC、△ICA 切開轉正、排成等高 r，再逐行推出公式；直角三角形 r =（兩股和 − 斜邊）÷ 2 |
| 重心 | 中線（可按鈕顯示／隱藏）以兩色區分，標示 **頂點→G : G→中點 = 2 : 1**，列出三條中線的實際長度與比值；可顯示六個等面積小三角形 |
| 垂心 | 三高（含鈍角時的延長線）；銳角在內、直角在直角頂點、鈍角在外 |
| 旁心 | 三個旁心與旁切圓；r<sub>A</sub> = Δ ÷ (s − a) |
| 歐拉線（補充） | 外心、重心、垂心共線，HG : GO = 2 : 1；九點圓 |

其他：

- 「銳角／直角／鈍角」一鍵範例
- 「格點吸附」讓頂點落在整數格點，方便做出剛好 90° 的直角三角形
- 支援手機、平板觸控拖曳
- 純 HTML + CSS + JavaScript，不需安裝、不連外部服務、不蒐集任何資料，也可離線直接雙擊 `index.html` 開啟

## 檔案結構

```
index.html   網頁主體
style.css    樣式
app.js       幾何計算與互動
README.md    本說明
LICENSE      授權條款（MIT）
.nojekyll    讓 GitHub Pages 直接提供靜態檔案
```

## 用 GitHub Pages 公開發布

1. 登入 GitHub，按右上角 **+ → New repository**，取一個名稱（例如 `triangle-centers`），設為 **Public**，建立。
2. 在新的 repository 頁面按 **uploading an existing file**（或 **Add file → Upload files**），把上面五個檔案拖進去，按 **Commit changes**。
3. 進入 **Settings → Pages**，在 *Build and deployment* 的 *Source* 選 **Deploy from a branch**，Branch 選 **main**、資料夾選 **/ (root)**，按 **Save**。
4. 等一到兩分鐘，網址會顯示在同一頁上方，格式為：
   `https://你的帳號.github.io/triangle-centers/`

本專案線上版：<https://hw0525.github.io/triangle-centers/>

之後只要修改檔案並 commit，網頁會自動更新。

## 授權

以 [MIT License](LICENSE) 釋出，歡迎教師自由使用、修改與分享。
