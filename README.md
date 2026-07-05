# Phaser Game - Default Template

這是一個使用 Phaser.js 建立的 HTML5 遊戲範本。

## 環境需求

- Node.js (v16 或更高版本)
- npm (通常隨 Node.js 一起安裝)

## 如何下載/安裝 npm

### Windows

1. 前往 [Node.js 官方網站](https://nodejs.org/)
2. 下載 **LTS (長期支援版)** 安裝程式
3. 執行安裝程式，按照指示完成安裝
4. 開啟命令提示字元 (cmd) 或 PowerShell，輸入以下指令確認安裝成功：
   ```bash
   node -v
   npm -v
   ```

### macOS

使用 Homebrew 安裝：
```bash
brew install node
```

或從 [Node.js 官方網站](https://nodejs.org/) 下載安裝程式。

### Linux (Ubuntu/Debian)

```bash
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs
```

## 如何啟動遊戲

### 1. 安裝相依套件

在此目錄下開啟終端機，執行：

```bash
npm install
```

### 2. 啟動遊戲

執行以下指令來啟動開發伺服器：

```bash
npm start
```

遊戲將會在瀏覽器中自動開啟，預設網址為：`http://127.0.0.1:3000`

### 替代方式

如果 `live-server` 有問題，可以使用 `http-server`：

```bash
npm run serve
```

## 遊戲控制

請參考 `game.js` 中的程式碼以了解遊戲的操作方式。

## 檔案結構

```
default/
├── index.html      # 遊戲主頁面
├── game.js         # 遊戲邏輯程式碼
├── config.json     # 遊戲設定
├── package.json    # npm 專案設定
├── README.md       # 說明文件
└── assets/         # 遊戲資源
    ├── audio/      # 音效檔案
    ├── images/     # 圖片檔案
    ├── sprites/    # 精靈圖檔案
    └── tilemaps/   # 地圖檔案
```

## 技術

- [Phaser 3.70.0](https://phaser.io/) - HTML5 遊戲框架
