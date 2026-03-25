# B2C_NTU 建置與上傳流程

## 1. 任務目標

本次任務分成兩部分：

1. 依照參考網站 `https://www.w1689.gu.com.tw/` 的風格，建立一個 3C 線上購物網站。
2. 將產出的網站與資料檔上傳到 GitHub 倉庫 `B2C_NTU`。

網站需求包含：

- 首頁
- 商品購物頁
- 商品介紹頁
- 商品資料來源整合自 PChome 與 Yahoo 購物
- 商品類別為筆電與手機
- 每個來源各抓筆電 10 項、手機 10 項

## 2. 本次產出內容

本次實際建立的主要檔案如下：

- `index.html`
- `shop.html`
- `product.html`
- `assets/styles.css`
- `assets/app.js`
- `assets/data/products.js`
- `scripts/generate-products.mjs`
- `README.md`

原始抓取資料如下：

- `w1689.html`
- `pchome-laptops.json`
- `pchome-phones.json`
- `yahoo-laptops.html`
- `yahoo-phones.html`

## 3. 網站生成步驟

### 3.1 先抓參考網站風格

先下載參考站首頁 HTML，目的是分析版型特徵。

重點觀察到的設計語言：

- 大圖 Banner
- 金色與米白色調
- 企業形象式分區
- 卡片式內容模組
- 導覽列與購物元素並存

本次不是直接複製 HTML，而是抽取視覺方向後重新設計成 3C 電商版型。

### 3.2 抓商品來源資料

本次商品資料不是手動逐項輸入，而是先抓取原始來源頁或 JSON，再整理成網站資料檔。

PChome：

- 筆電：`pchome-laptops.json`
- 手機：`pchome-phones.json`

Yahoo 購物：

- 筆電：`yahoo-laptops.html`
- 手機：`yahoo-phones.html`

### 3.3 建立資料整理腳本

使用：

```powershell
node .\scripts\generate-products.mjs
```

這個腳本會做以下工作：

1. 讀取 PChome JSON 與 Yahoo HTML。
2. 抽出筆電與手機商品資料。
3. 去除重複項目與不需要的干擾字樣。
4. 正規化品牌、價格、圖片、原始賣場連結。
5. 補上商品描述、規格、標籤、來源平台資訊。
6. 輸出成網站直接可用的 `assets/data/products.js`。

本次最終輸出總數為：

- PChome 筆電 10 筆
- PChome 手機 10 筆
- Yahoo 筆電 10 筆
- Yahoo 手機 10 筆

合計：

- 40 筆商品

### 3.4 建立前端頁面

本次前端採用純靜態頁面方式完成，不依賴框架。

頁面分工如下：

#### `index.html`

- 首頁
- 品牌形象 Hero 區
- 人氣熱銷區
- 精選商品區
- 導向購物頁與商品介紹頁

#### `shop.html`

- 商品購物頁
- 可依類別篩選：筆電 / 手機
- 可依來源篩選：PChome / Yahoo
- 可搜尋商品
- 可價格排序
- 顯示購物車側欄

#### `product.html`

- 商品介紹頁
- 顯示單一商品主圖
- 顯示商品描述
- 顯示商品重點規格
- 可加入購物車
- 可前往原始賣場

### 3.5 前端互動

互動邏輯寫在：

```text
assets/app.js
```

包含：

- 商品卡片渲染
- 篩選
- 搜尋
- 排序
- 商品介紹頁渲染
- localStorage 購物車
- 購物車數量與小計更新

### 3.6 樣式設計

樣式寫在：

```text
assets/styles.css
```

設計方向：

- 以米白、金色、深棕色為主軸
- 保留企業形象站的沉穩感
- 同時加入電商卡片與操作元件
- 首頁與商品區塊大量使用圓角卡片、細邊框、漸層背景

## 4. 驗證步驟

### 4.1 檢查資料檔是否成功產出

執行：

```powershell
node .\scripts\generate-products.mjs
```

若成功，會看到類似：

```text
Generated 40 products to D:\Vibe-Coding-MCP\codex\B2C\assets\data\products.js
```

### 4.2 檢查 JavaScript 語法

執行：

```powershell
node --check .\assets\app.js
node --check .\scripts\generate-products.mjs
```

### 4.3 檢查 Git 狀態

執行：

```powershell
git status --short
```

若沒有輸出，代表工作樹乾淨。

## 5. 上傳 GitHub 流程

以下是本次實際使用的 Git 上傳流程。

### 5.1 初始化本地 Git 倉庫

```powershell
git init -b main
```

### 5.2 設定提交身份

```powershell
git config user.name "kennyhuangml100"
git config user.email "kennyhuangml100@gmail.com"
```

### 5.3 建立 README

建立：

```text
README.md
```

作為 GitHub 倉庫的基本說明。

### 5.4 將檔案加入版本控制

```powershell
git add README.md assets index.html pchome-laptops.json pchome-phones.json product.html scripts shop.html w1689.html yahoo-laptops.html yahoo-phones.html
```

### 5.5 建立第一次 commit

```powershell
git commit -m "Initial commit: B2C NTU storefront"
```

### 5.6 GitHub 登入

本機器上沒有 `gh`，因此使用 Git Credential Manager。

登入方式：

```powershell
git credential-manager github login --browser
```

登入成功後，可用下面指令檢查：

```powershell
git credential-manager github list
```

本次登入後顯示的帳號為：

```text
KennyHuangML100
```

### 5.7 設定遠端倉庫

```powershell
git remote add origin https://github.com/KennyHuangML100/B2C_NTU.git
```

檢查：

```powershell
git remote -v
```

### 5.8 處理 safe.directory 問題

因為此工作目錄是在 sandbox 環境建立，Git 可能會出現 `dubious ownership`。

處理方式：

```powershell
git config --global --add safe.directory D:/Vibe-Coding-MCP/codex/B2C
```

### 5.9 推送到 GitHub

```powershell
git push -u origin main
```

本次推送成功後，輸出重點如下：

```text
branch 'main' set up to track 'origin/main'.
To https://github.com/KennyHuangML100/B2C_NTU.git
 * [new branch]      main -> main
```

## 6. 本次最終 Git 結果

遠端倉庫：

```text
https://github.com/KennyHuangML100/B2C_NTU
```

本次 commit：

```text
d2630592bcc9e028db91d84aace9b02748f6d796
```

分支：

```text
main
```

## 7. 之後如果要重做一次

你之後可以依照下面順序重做：

1. 先準備或更新來源資料檔。
2. 執行 `node .\scripts\generate-products.mjs` 重新產出商品資料。
3. 修改 `index.html`、`shop.html`、`product.html`、`assets/styles.css`、`assets/app.js`。
4. 檢查語法：`node --check .\assets\app.js`
5. `git add .`
6. `git commit -m "your message"`
7. `git push`

## 8. 備註

本次上傳的是「此目錄所有元素」中的主要專案內容與抓取資料，包含：

- 網站頁面
- 前端程式
- 資料生成腳本
- 原始抓取資料
- README

如果之後你要把這個專案改成正式可部署版本，建議下一步可做：

1. 加入 `.gitignore`
2. 加入圖片壓縮與資料清理流程
3. 改成可部署到 Vercel / Netlify / GitHub Pages 的結構
4. 加入正式的產品資料 API
