# Coffee IQ AI Starter

這是一個可本機啟動的 AI 咖啡顧問網站起步包。API Key 放在伺服器 `.env`，不會寫進前端 HTML。

## 啟動方式
1. 安裝 Node.js 20 或更新版本。
2. 解壓縮本資料夾，在終端機 / 命令提示字元進入此資料夾。
3. 複製 `.env.example` 並改名為 `.env`，填入你自己的 OpenAI API Key。
4. 執行 `npm install`
5. 執行 `npm start`
6. 瀏覽器打開 http://localhost:3000

## 重要
- OpenAI API 使用量按帳戶/API 價格另行計費；ChatGPT 訂閱不等於 API 額度。
- 不要把 `.env`、API Key 或含有金鑰的檔案上傳 GitHub、網站前端或朋友圈。
- 這是本機測試起步包，尚未包含正式用戶登入、付款、限流、濫用防護、隱私政策、部署與監控。公開上線前必須補齊。
- 目前使用 OpenAI Responses API；可在 `.env` 更改模型名稱。
