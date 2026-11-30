# TKU Campus OS — Development Handoff

## 2026-11-30 17:00 Claude：接手 Codex 的圖示功能並上線
- Codex 受沙箱限制無法 commit／開瀏覽器，由 Claude 補：`e2e/app-icons.spec.ts` 改為點可見的卡片（radio 為 sr-only，`.check()` 逾時），4/4 PASS；390px 截圖確認六款、選取狀態、刪除重加說明正確。
- 原始設計圖 `design/app-icons-src/`（8.4 MB）不進 Git（.gitignore），原檔在使用者 `~/Downloads`；重產圖示前先複製回該資料夾再跑 `scripts/make-app-icons.py`。
- 重跑驗證：lint、typecheck、build PASS；vitest 363 passed／1 skipped；Playwright app-icons、main-flows、rwd-pwa、csp PASS。真機加入主畫面 NOT RUN。

## 2026-11-30 Codex：桌面圖示六款與「我的」設定（feat/app-icons）
- 完成：`scripts/make-app-icons.py`（Pillow）偵測六張素材的卡片直邊，向內裁掉玻璃亮邊，以卡片內側顏色延伸圓角；24 張不透明滿版 PNG，180／192／512／maskable 512。Maskable 全圖縮至中央 408×408，再補卡片底色。已目視檢視實際輸出的六款 180px 總覽，未見外部背景、外部陰影或玻璃邊框亮線；保留卡片內部光感漸層，PNG 調色盤壓縮會有些微漸層色階。單檔最大 54,880 bytes（全部 <60,000 bytes）。素材原檔保持不變。
- 完成：`public/icons/` 六個預設資產換 flame；favicon 只取火焰／翅膀、不含文字。`src/features/profile/AppIconSettings.tsx` 使用原生 radio、鍵盤空白鍵選取、可見 focus 與 aria；`tku.appIcon` 本機偏好預設及未知值回 flame。`src/main.tsx` 在 React 掛載及 SW 註冊前套用 apple-touch-icon／manifest link，選擇時同步替換。
- 完成：九語系 `appIcon.*`，明確說明只於加入主畫面時讀圖示、原有圖示需刪除再加入；iPhone Safari 分享步驟。`make-zh-cn.py` 因本機沒有 OpenCC 無法執行（FAIL），只將本次新增區塊依 t2s 逐字方式補入簡中，沒有重新產生整份檔案。
- 完成：`vite.config.ts` 共用 manifest 物件產生六份 `manifest-<id>.webmanifest`，亦支援 dev；主／變體共用穩定 `id: '/'`。保留 `theme_color`／`background_color` 紅色，因現有 launch splash 仍使用紅色；不因圖示配色改變啟動畫面。未改 CSP。SW 排除所有 variants 及變體 manifest，預設圖示照舊預快取。
- **PASS**：最終 `npm run lint && npm run typecheck && npm run test && npm run build`；Vitest **363 passed、1 skipped**（既有外部題庫評測略過），包含原有 LoginPage 內 ProfilePage 測試。新增 9 項偏好／link 單元測試、2 項設定介面測試（包含鍵盤空白鍵選擇）。建置仍有既有 chunk size 提醒，單元測試仍有既有地圖 act 警告，未修改相關範圍。
- **PASS**：讀取 dist 逐欄比對六份 manifest，除了 icons 外與主 manifest 相同；所有圖示路徑存在；SW 無 variants／變體 manifest，仍有四張預設圖示；24 張 PNG 的尺寸、不透明與檔案大小檢查通過。`git diff --check` 通過。
- **FAIL（環境）／NOT RUN（瀏覽器斷言）**：`npx playwright test e2e/app-icons.spec.ts --project=mobile` 的 preview server 因 `listen EPERM` 無法啟動；另直接啟動 Chromium 亦遭 macOS MachPort `Permission denied (1100)`。因此 **390px 我的頁截圖尚未產生、實際瀏覽器互動尚未驗證**；沒有用合成畫面取代。已加入可重跑的 E2E（390px、方向鍵、持久化、link、manifest／SW 比對），成功時會存 `.tmp/app-icons/profile-icons-390.png`。
- 本機成果：`.tmp/app-icons/overview.png`（六張真正輸出的 180px 圖示總覽）、`crops.log`、`tests.log`、`build.log`、`playwright.log`；`.tmp/` 已加入 gitignore。
- **FAIL（環境）**：Git stage 無法建立 `/Users/chengchenyou/Desktop/tkuApp/.git/worktrees/tkuApp-icons/index.lock`（Operation not permitted），所以無法完成要求的 commit。預定訊息：`feat: add selectable home screen app icons`。沒有 push／部署，禁止修改的 OCR／explore／ics 範圍沒有改動。
- 環境處理：原 `node_modules` 是連向 `../tkuApp/node_modules` 的 symlink，typecheck 無法寫該處 `.tmp`（EPERM）；已在本 worktree 內複製既有依賴並取代 symlink，未新增依賴、未修改原專案的依賴。
- **Next Steps**：在允許 localhost 及 Chromium 的環境跑上述 E2E，檢視 390px 截圖；在允許 Git worktree 中繼資料寫入的環境 stage 本次檔案與六張設計原檔後，以預定 Conventional Commit 提交至 feat/app-icons。真實 iPhone／Android 加入主畫面驗證 **NOT RUN**。

## 2026-11-30 16:40（台北）Claude：課表截圖辨識調整＋課表功能滲透測試（main 工作目錄，未 commit、未部署）
- 測試資料：使用者提供的 iPhone 截圖（115-1「查詢選課課表」，1170×2532，含他人姓名學號，只在本機測、未進 Git）。逐格人工核對 28 格作為正確答案。
- 原本成績：班級 17/28、課名 17/28、老師 21/28、教室 27/28。字只有約 11px 高時，前處理有三個錯：(1) 去底線把「經濟學」「網路與通訊」甚至無底線的「共同科」的字下半部刪掉；(2) 格線的淡色反鋸齒邊被讀成「有」「|」；(3) 造訪過的連結是紫色，原判斷「藍減紅 > 60」在邊界。另外 Tesseract 單行模式對某些清楚的行（「資管二」「個體經濟學」）在所有渲染都回空字串。
- 修改（`src/lib/ocr/timetableGrid.ts`、`readTimetable.ts`）：底線只從行底往上連續找，且必須有一列是實心才移除；格線判斷改用較淡門檻（245）；連結判斷改「藍減綠 > 60」（藍、紫都算）；每行左右裁到文字範圍；全部讀數為空時改用 RAW_LINE＋小留白重讀；教室「BI18」若兩字母不是校園既有大樓代碼（ED/FL/HC/SG/RT/SS/GA）就視為 B＋誤讀的 1；課名「Pvthon」→Python；班級「末來」→未來。
- 調整後成績：班級 28/28、課名 26/28、老師 20/28、教室 26/28。變形回歸（同圖放大 1.6 倍／縮小 0.85 倍／JPEG 60，舊版對新版）：課名 15→25、4→10、9→15；班級全部進步；老師在放大圖 20→18、教室在 JPEG 26→25 小幅退步。仍錯：老師罕見字（魏、炤、斌、蕭）、「高爾夫球」的球、B118 的 8；需靠確認畫面讓使用者修改。
- 滲透測試結果：
  - **已修：.ics 注入（低）**。`src/lib/ics.ts` 的跳脫只處理 `\n`、URL 完全未跳脫；實測標題放 `\r` 可多塞 `ATTACH:`、網址放 CRLF 可多塞 `DESCRIPTION:`。校園活動標題／網址來自外部抓取，屬不可信資料。改為所有換行跳脫成 `\n`、URL 移除控制字元；新增 `src/lib/__tests__/ics.test.ts`。
  - 通過：解壓縮炸彈（426 KB、20000×20000 PNG）Chromium 0.8 秒、WebKit 4.1 秒回報「不是課表」，未當掉；CSV 匯出已防公式注入；OCR／匯入文字未經 HTML 輸出（Leaflet popup 只用內建資料）；`get_friend_schedule` 等好友 RPC 都檢查 `auth.uid()` 與已接受的好友關係；課表欄位有長度限制。
  - Supabase security advisor（只讀）：11 項 SECURITY DEFINER 為刻意設計且各自檢查身分；**建議使用者到 Supabase 後台開啟 Leaked Password Protection**（未代為變更）；`pg_net` 在 public schema（低）。
  - 未測：用兩個真實帳號在正式站嘗試越權（需建立測試帳號，會寫入正式資料庫，待使用者同意）。
- 驗證：lint、typecheck PASS；vitest 348 passed／1 skipped；build PASS；Playwright `main-flows`＋`csp` 28/28 PASS。
- 地圖圖釘遮擋（C 被校園中心標記蓋住、D 被全螢幕鈕擋住、K/G、FL/Z、RT/V 重疊）：已找到原因，**尚未修改**。

## 2026-11-29 18:40（台北）Claude：驗收 Codex 全面稽核（worktree fix/full-audit-codex，未 commit）
- Codex 於最終檢查時額度用盡；Claude 補跑：lint、typecheck 通過；vitest **345 passed、1 skipped**；build 通過；Playwright E2E **138/140**（desktop＋mobile）。
- 失敗 2 項皆為 `e2e/map-3d.spec.ts`（3D 地圖畫布 aria-label／OpenStreetMap 標示，需 WebGL 與外部圖磚）；在未修改的 main 以同一瀏覽器重跑同樣失敗，判定為既有環境限制，非本次修改（本次未動 src/features/explore）。

## Last Updated
2026-11-26（Asia/Taipei, UTC+8）

## Updated By
Claude Code（2026-11-26 搬到新 Vercel 帳號重新上線）；先前 Claude Code（2026-11-12 活動主辦解析修正上線、原生分支跟上 main）；先前 Claude Code（2026-10-28 首頁個人化鼓勵語）；先前 Claude Code（2026-10-26 上線版：完全不需 API 金鑰）；先前：Codex（`codex/fix-push-reminders`；依使用者最新指示發布已測試的修正；保留 Claude Code 既有紀錄）

## Current Status
2026-11-27 下午（Claude Code，使用者同意推送、合併、部署）：兩次正式部署到 `tku-campus-os`。
- **PR #5（`0baa18f`）**：`api/push.ts`、`api/push-reminders.ts` 的 VAPID 聯絡網址改為新網域。部署後 `/api/push` configured=true。
- **PR #6（`4ec9b2b`）地圖改版**：新增 `src/features/explore/mapStyle.ts`（類別色 `CATEGORY_COLORS`、`pinHtml`）與 `src/hooks/useResolvedTheme.ts`（監看 `<html data-theme>`）。2D 圖釘改為類別色代號標籤，點擊即選取；深色模式以 CSS 反轉 OSM 圖磚（`.campus-map-2d--dark`，不新增圖資供應商、不改 CSP）。3D 深色改用 OpenFreeMap `dark`，主題切換時以 `key={theme}` 重建；建築依 `render_height` 漸層；選取縮放由 18 改 17。探索頁地圖加高（`h-80`／`sm:h-[28rem]`），新增全螢幕（Esc 離開、鎖住頁面捲動）與類別圖例。9 語系新增 `map3d.fullscreen`／`exitFullscreen`／`legend`。
- 驗證：typecheck、lint PASS；vitest 309 passed / 1 skipped（新增 `ExplorePage.test.tsx` 與 2 項地圖測試）；正式站以無頭瀏覽器測深淺色 2D／3D，各 29 個圖釘、頁面錯誤 0、CSP 錯誤 0。
- 部署方式同下方：`git archive` → 暫存資料夾 → 放入連到 `tku-campus-os` 的 `.vercel/` → `vercel deploy --prod --build-env BUILD_SHA=<sha>`。
- 待確認：每日活動同步最後成功為 2026-11-24 20:16 UTC；下一次 Vercel cron 為 2026-11-27 20:00 UTC（台灣 11/28 04:00），之後查 `campus_events.updated_at` 確認。
- 已確認：`places.ts` 的「溜冰場」（SS）存在，體育事務處場地收費表有列出。

2026-11-27（Claude Code，使用者同意）：新站推播與排程恢復。
- Vercel `tku-campus-os` Production 變數：`VAPID_PUBLIC_KEY`／`VAPID_PRIVATE_KEY`（**新產生**，舊訂閱需使用者在 App 關閉再開啟提醒）、`SUPABASE_URL`、`SUPABASE_ANON_KEY`（Claude 設定）；`SUPABASE_SERVICE_ROLE_KEY`（舊式 service_role JWT）、`CRON_SECRET`（與 Vault `cron_secret` 相同）由使用者本人貼上。
- Supabase pg_cron `push-reminders`（jobid 1）網址由 tku-app.vercel.app 改為 tku-campus-os.vercel.app（`cron.alter_job`）。
- 驗證：重新部署（main `99d5f44`）後 `/api/push` configured=true；未帶密碼的 `/api/sync-events`、`/api/push-reminders` 回 401；pg_net 回應 00:48 UTC 起為 200。
- 另：2D／3D 切換按鈕顯示選取狀態（PR #3）已上線。
- 待辦：Supabase 舊式金鑰 2027 年初淘汰，屆時改用 `sb_secret_` 並測試 supabase-js 版本相容性；`api/push*.ts` VAPID 聯絡網址仍為舊網域（僅標示）。

2026-11-26（使用者同意部署）：舊站 `tku-app.vercel.app`（Vercel 帳號 2 campus-hub5，Apple 登入）因 Fluid Active CPU 超量被停用（402，至 2026-12-25）。改部署到 Vercel 帳號 `bryankccy-2499` 的新專案 **`tku-campus-os`** → **https://tku-campus-os.vercel.app**，內容為 main `6e01e9d`（**含 11/19 原本「未部署」的截圖辨識投票與課表全部刪除**；兩者只在手機端執行、不需資料庫變更）。
- 部署方式：`git archive HEAD` 匯出到暫存資料夾，`npx vercel --global-config ~/.vercel-leverageguard deploy --prod --build-env BUILD_SHA=<sha>`；**新專案沒有連 GitHub，push 不會自動部署**。本機 `.vercel/` 仍連舊專案，不要在 repo 內直接 `vercel deploy`。
- 環境變數：只設了 `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`（公開金鑰）。**伺服器機密（`SUPABASE_SERVICE_ROLE_KEY`、`VAPID_*`、`CRON_SECRET`）在舊帳號裡，無法取出**；因此推播、每日活動同步、小工具目前停用（`/api/push` configured=false、`/api/sync-events` 503，皆安全拒絕）。補設這些變數後重新部署即可恢復。
- 資料庫（Supabase `gqivwpmflnxlnotirqhe`）：唯讀確認 31 張表皆在且全部啟用 RLS；`store_safety` 已套用。
- 部署後檢查 PASS：首頁／manifest 200；無頭瀏覽器開登入頁（雲端模式）、訪客模式進首頁（淡水天氣載入）皆無頁面錯誤。
- 待辦：Supabase → Authentication → URL Configuration 加入新網域（忘記密碼、Email 確認信的導回網址），否則信件連結會指向舊站；`api/push.ts`、`api/push-reminders.ts` 的 VAPID 聯絡網址仍寫舊網域（只是標示，不影響功能）。

2026-11-12：正式站為 main `d81631f`（11/3 上架安全版＋11/12 活動主辦修正），Vercel 自動部署。App 不使用任何 AI／翻譯 API；伺服器只剩推播、活動同步（每日 04:00 台北，已確認每天有新增）、小工具。原生 App（Capacitor）在 `feat/native`（worktree `../tkuApp-native`），已合併最新 main、補齊 `remind.noteNative` 六語翻譯，252 tests／lint／typecheck／build 通過；尚未送審（需 Apple Developer 帳號，使用者決定）。

2026-10-26 上線版：App 不再使用任何 AI／翻譯 API。助理（本機規則引擎）、課表截圖辨識（Tesseract.js）、介面翻譯（預先翻好的語言檔）都在手機上執行；伺服器只剩推播、活動同步、小工具。Vercel 的 `GEMINI_API_KEY`（與誤建的 `AGEMINI_API_KEY`）可以刪除。lint、typecheck、171 單元、132 E2E 通過。

2026-10-22 Codex：推播訂閱補建／重連與伺服器推播測試修正（程式提交 `76b6f07`）已依使用者最新「部署」指示 fast-forward 合併 main 並發布至正式站。正式 GET `/api/push` 回 200、configured=true、含公開 key；未帶 token 的 POST 回 401「請先登入」。瀏覽器經 PWA 重新載入後確認最新版設定頁與資源版本；此瀏覽器的提醒開關原為關閉，沒有替使用者開啟權限或新增訂閱。先前線上 0 訂閱與手動排程 401 unauthorized 的問題仍待設定／真機驗證；部署成功不能視為上課通知已恢復。未更換線上密鑰、未修改使用者課表。

2026-10-21：課表截圖匯入改為手機上 OCR、助理本機模式加強、翻譯快取優先；不再需要 Gemini 金鑰（見 Latest Changes）。lint、typecheck、170 單元、132 E2E 通過。

收尾狀態（2026-10-19）：main 為正式版（Vercel 自動部署）。iOS 主畫面 App：滿版天氣、AI 助理收鍵盤自動恢復高度、啟動畫面依 App 外觀單色、自動更新、登入確認不會無限等待；校園活動已匯入 48 筆（快照，不自動更新）；桌面小工具（Scriptable 版）已上線待實機確認。lint、typecheck、138 單元、132 E2E 皆通過。

## Completed
- 專案骨架：Vite 6 + React 18 + TS strict + Tailwind 3 + React Router 6 + TanStack Query 5 + RHF + Zod + PWA
- Design System：tokens（主題色 `primary` = 宮燈紅 #A84643）、深色模式、字級、**開發者提供的正式標誌**（App Icon、Favicon、介面 Logo、Splash）、Loading、空狀態插畫、宮燈拱廊帶
- **App 版面**：所有螢幕只用手機版面（最大 480px 置中）＋底部 5 格導覽；已移除桌面 Sidebar；skip link、focus 樣式
- 資料層：`DataRepository` ＋ `LocalRepository` ＋ `SupabaseRepository`
- 首頁、課表（CRUD/節次/衝突/週檢視/學期/CSV/詳情）、作業考試、校園探索、活動、AI 助理 UI（本機引擎）、我的、登入/註冊、**忘記密碼與重設密碼**、關於與隱私
- Supabase migration（16 核心表＋ai_usage、RLS、觸發器、函式）與開發 seed
- 預覽版建置 `npm run build:preview`（範例資料、hash routing）
- 測試：Vitest 單元＋元件測試 39 項；Playwright E2E 36 項（桌面＋手機）

## Latest Changes
- **截圖辨識投票＋校園助理訓練 — Claude Code＋Codex（2026-11-19，未部署）**：(1) OCR：每行用 5 種渲染（放大／對比）各讀一次、去空白後逐字多數決；無過半時參考整張圖「多數渲染一致」的行用字。實測使用者真實 115-1 截圖（28 格、答案經使用者確認，截圖與答案只在本機、不進 repo）：老師 20→24/28、課名 25→28/28、教室 28/28；仍錯：「炤」「蕭」（字庫極限）。辨識時間約 ×4（桌機 1→4 秒）。(2) 助理：Codex 以 208 題訓練（27%→100%）；獨立 Codex 出 60 題盲測（未看程式）：29→49/60。剩餘 11 題中 6 題為日期格式（答案內容正確，評分要求 YYYY-MM-DD）、2 題題目問題、3 題真錯（兩課之間空檔 2、開學日 1）。Claude 審查：課程暱稱由寫死對照改為比對使用者自己的課名（避免只適用這位學生），完整課名優先、平手不猜；修「今天」被當成午夜。評測工具 `src/features/ai/__tests__/assistant.eval.test.ts`（預設略過，需外部題庫與課表檔）。驗證：Vitest 298、typecheck、lint、build、Playwright 136 全過。
  - **Next Step**：部署後實機量手機上的截圖辨識時間；可再補「兩課之間空檔」與「開學日」。
- **課表全部刪除＋截圖匯入同課一老師、連堂合併 — Claude Code＋Codex（2026-11-19，未部署）**：(1) Claude：課表頁新增「全部刪除」（確認視窗寫明學期、門數、無法復原；作業考試保留但解除課程連結），Repository 新增 `deleteCoursesInSemester`（local 與 Supabase，Supabase 靠 RLS 只刪本人），9 語言字串（zh-CN 手動補，本機無 opencc）。(2) Codex：新增 `src/lib/ocr/normalizeCells.ts`，同課只留出現最多的老師讀法（助教仍獨立）；同日同課相連節次合併、教室取多數讀法（修正高爾夫連堂被拆）；小字行放大後再 OCR；課名差一字統一。Claude 審查後補「只差序號（一／二、上／下、A／B）不合併」保護。驗證：Vitest 43 檔 251 項、typecheck、lint、build、新增 E2E「全部刪除」桌面＋手機通過。尚未用真實截圖量測老師名字辨識率（需使用者提供 2–5 張截圖做固定考題）。
- **活動主辦解析修正＋原生分支同步 — Claude Code（2026-11-12）**：正式站「校園活動」主辦前出現 `align='left'>`（`api/sync-events.ts` 以 `<td[\s>]` 切欄，屬性殘留）。改以 `<td\b[^>]*>` 切欄；每日同步更新既有活動時改為一併更新 title／category／summary／organizer（原只更新時間地點），舊錯誤資料於下次同步自動更正。新增 2 測試，239 tests 通過；使用者同意部署，push `d81631f`，Vercel success。同日 `feat/native` 合併 main（無衝突），補 es/id/ja/ko/th/vi 的 `remind.noteNative`。
  - **Next Step**：明早確認活動頁無 `align=` 殘留；原生 App 送審前在 Xcode 執行 `npx cap sync ios` 並實機測試；推播仍待 cron_secret／CRON_SECRET 同步後真機驗證；Supabase 外洩密碼保護待使用者開啟。
- **上線 — Claude Code（2026-11-03 19:10）**：使用者下令上線。push `d7f544b..4224f79`（含 11/2 上架安全修正 3 個 commit 與 11/3 優化），Vercel 自動部署 `tku-3zeb8u82x` Ready；接著用 Supabase MCP 套用 `store_safety`（與檔案逐字相同）。驗證：5 張新表 RLS 開啟、7 個函式、10 個禁用詞、`hidden_at` 欄位都在；正式站載入新 bundle（含獨立的 `PixelCampusScene` chunk），`/api/push` 200；`release-check --migrations-applied` 通過。Security advisor 的新項目都是刻意設計（`blocked_terms`、`suspended_users` 只給 service role；RPC 皆檢查 `auth.uid()`）。
  - **Next Step**：`VITE_SUPPORT_EMAIL` 仍未設定（法律頁的聯絡信箱目前隱藏），使用者決定信箱後設定並重新部署；Supabase Auth 的外洩密碼保護（HaveIBeenPwned）建議開啟；真人登入後實測市集同意規範、檢舉、封鎖。
- **補齊 6 語言安全字串、翻譯測試改為必須完整、首頁動畫延後載入 — Claude Code＋Codex＋OpenCode（2026-11-03）**：(1) 11/2 新增的檢舉／封鎖／市集規範／停權等 23 個 `safety.*` 字串與 `reminder.classRoomTitle`，原本在 ja、ko、vi、th、id、es 都沒翻譯（顯示英文）。OpenCode 翻譯，Claude 審查並統一用詞（日文「友達」、各語言沿用既有的「二手市集」名稱），寫入 `src/i18n/packs/*.ts`，只有新增。(2) Codex：`languages.test.ts` 由「超過 97% 即可」改為每個英文字串都必須翻譯，例外只有 `settings.zh`、`settings.en`、`course.periodSuffix`，失敗時一次列出所有缺少的 key（已用刪掉一個字串反向驗證會失敗）；`src/test/setup.ts` 補 `window.scrollTo` 與 canvas `getContext` 替身，單元測試的 jsdom「Not implemented」雜訊歸零。(3) Claude：新增 `LazyPixelCampusScene`，首頁與登入頁的像素動畫改為獨立 chunk（19 KB），首次載入的 index 由 172.9 KB 降到 154.1 KB；載入前顯示同名的無障礙佔位（不帶 `data-scene`，E2E 會等真正的場景）。驗證：lint、typecheck、Vitest 237、build、Playwright 134 全過。
  - **Next Step**：之後新增介面字串，6 個語言包要同時補，否則單元測試會失敗。
- **上架安全修正與原生殼 — Claude Code＋Codex（2026-11-02）**：`main` 本機領先 origin 3 個 commit，尚未 push；migration `20261102120000_store_safety.sql` 尚未套用。檢舉隱藏、封鎖、停權、照片清理與刪帳規則已修正，`supabase/tests/store_safety.verify.mjs` 在記憶體 Postgres（PGlite，auth、storage 為替身）45 項通過；單元 237 項、E2E 134 項通過。`feat/native`（`e605cd2`）含 API 連線與本機提醒，單元 249 項通過，iOS 模擬器可開到登入頁。
  - **真機（2026-11-02）**：`feat/native`（`b2a1df5`）裝到 iPhone 16 Pro，使用者回報 Email 登入、本機提醒與點擊跳轉、🦆 顯示都正常。
  - **Next Step**：填 `VITE_SUPPORT_EMAIL`；push 後立刻套用 migration（前端已要求規則同意）；線上驗證 Storage 刪除；加入 Apple Developer Program 後送 TestFlight；驗證 OpenCode 商店文案。Android 由使用者決定暫緩。
- **推上 main，但 Vercel 自動部署被擋 — Claude Code（2026-10-28）**：`becf3df`（含先前未推的 `cfe67c3`、`2653a5b`）已一般 push 到 origin/main，沒有 force push。GitHub 回報 Vercel 狀態為「Deployment was blocked」。原因：commit 作者信箱（另一個個人信箱）對應不到 GitHub 帳號（`76b6f07` 同樣被擋）。本機已 `vercel link` 到 campus-hub5/tku-app：`.vercel/` 已在 gitignore；`.env.local` 新增 `VERCEL_OIDC_TOKEN`，原本的 Supabase 設定保留。CLI 自動加到 `.gitignore` 的 `.env*` 已還原。在 git 資料夾內用 CLI 部署也被擋（CLI 會帶上最新 commit 作者）。最後的做法：用 `git archive becf3df` 匯出到暫存資料夾（不含 .git），在那裡 `vercel deploy --prod`。部署 dpl_7cjnodDBGGTNvtJMgJxq7ifjeSNV 成功並 alias 到 https://tku-app.vercel.app；確認首頁 200，新 bundle `index-p8ztJCKY.js` 含 `schoolMidterm`。因為沒有 git 資訊，關於頁版本顯示 `dev`；`vite.config.ts` 改成也讀 `BUILD_SHA`，從 archive 部署時要加 `--build-env BUILD_SHA=<sha>`。已依此重新部署 `566076b`（使用者下令），正式站 About bundle 含 `566076b`。長期解法：把該信箱加到 GitHub 帳號並驗證，或改用 GitHub 已驗證的信箱 commit。
- **學校考試期間加進首頁鼓勵語 — Claude Code（2026-10-28）**：使用者要求查學校期中考週，一學期讀一次即可。查核來源：教務處行事曆頁 `https://www.acad.tku.edu.tw/get_page?t=rtdoc&rtdoc_id=OAA201&lang=tw`，並與官方 PDF `https://fkwx-at.azurewebsites.net/at/115calendar.pdf`（SHA-256 600f753a…）交叉比對。**淡江 115 學年度行事曆沒有統一的期中考週**，只有「期中評量成績上傳」（第1學期 11/9–11/30、第2學期 4/19–5/10）。期末有官方「期末多元評量週」：12/28–1/10、6/7–6/20（畢業班 5/31–6/6 另計）。新增 `src/data/academicCalendar.ts`，收 115-1、115-2 兩學期日期、來源與 PDF 雜湊；行事曆一次涵蓋整學年，每年學校公布新行事曆時要補下一學年。`pickCheer` 新增 `schoolExamCheer()`：成績上傳開放前 14 天顯示「期中考季到了，段考加油鴨！🦆」（文案刻意不寫成「期中考週」），期末評量週前 7 天與期間另有兩句。優先順序排在個人考試、今天到期作業、稍後打工社團等之後，在「課上完」類之前。`src/data/sources.ts` 加入行事曆來源，供關於頁與本機助理引用。字串 3 個，8 個語言都已補，zh-CN 由腳本重新產生。測試共 11 項：既有個人化測試以 `terms: []` 隔離學校日期。驗證：lint、typecheck、Vitest 37 檔 182 項、build 都通過。本機無個人資料時，今天（10/28）首頁顯示「期中考季到了，段考加油鴨！🦆」。未 commit。
  - **Next Step**：116 學年度行事曆公布後，依同一頁面補 `ACADEMIC_TERMS`。
- **首頁個人化鼓勵語 — Claude Code（2026-10-28）**：使用者要求首頁問候下方那句（原本只依時段，例如晚上一律「今天辛苦了」）改成依個人行程給不同鼓勵，期中考前一週要說「段考加油鴨」。新增 `src/lib/encouragement.ts` `pickCheer()`，只用使用者自己的資料：作業考試（小考、期中、期末）、行事曆私人行程（打工、社團、約會、讀書，含每週重複）、今天的課數與剩餘數。優先順序：今天考試 → 今天剛考完 → 打工中 → 7 天內期中或期末（明天另有文案）→ 明天小考 → 今天到期作業 → 稍後打工、社團、約會、讀書 → 打工結束 → 週五課上完、上完 4 堂以上、課上完 → 週末 → 今天 4 堂以上還沒上 → 7 天內逾期作業；都不符合時用原本的時段句。`DashboardPage` 多讀 `useCalendarEvents()`（讀取失敗就忽略行程），`Hero` 新增 `cheer` prop。字串 `greeting.cheer.*` 共 22 個：zh-TW、en 與 6 個語言檔已補，zh-CN 用 `scripts/make-zh-cn.py` 重新產生（diff 只有新增）。**期中考週的判斷依據是使用者自己新增的「期中考」類型待辦，不是學校行事曆**：App 內沒有官方期中考週資料，未查核前不填。新增 `src/lib/__tests__/encouragement.test.ts`（9 項）。驗證：lint、typecheck、Vitest 37 檔 180 項、build 都通過。本機裝置模式 390px 實測：新增 5 天後的期中考，首頁顯示「期中考倒數 5 天（微積分期中考），衝刺加油鴨！🦆」。E2E 未重跑。另外：本機 node_modules 原本缺 `web-push`、`tesseract.js`（與 package.json 不同步），已 `npm ci`。未 commit。
- **上線版：移除所有 AI／翻譯 API — Claude Code（2026-10-26）**：使用者要求翻譯不要用 AI（會需要 API），直接翻好，並整理成可上線版本。(1) 介面語言改為隨 App 附帶的預先翻譯檔 `src/i18n/packs/{ja,ko,vi,th,id,es}.ts`（每個 893/896 字串，其餘 3 個為語言名稱與空字串，退回英文），依需要動態載入、Service Worker 預先快取，可離線；語言選單只列有檔案的語言（原本 28 種機器翻譯語言縮為這 6 種＋繁中／简中／English；之後要加語言就新增檔案並加進 `languages.ts`）。測試檢查每個檔案只含英文既有的 key、佔位符一致、涵蓋率 >97%、切換語言不發網路請求。舊版存在瀏覽器的 `tku.lang.pack.*` 會清掉。(2) 刪除 `api/chat.ts`、`api/translate.ts`、`api/_lib/{gemini,chat-schema,sse,store}.ts`、對應測試、`scripts/ingest.ts`、`npm run ingest`；`useChat` 只用本機引擎；隱私說明改為「提問與圖片都不會上傳」；`.env.example`、README、ARCHITECTURE、`api/README.md` 同步。資料庫裡舊的 AI 相關資料表與 `ui_translations` 保留不動、不再使用。(3) 助理在日韓越泰印西語介面：快速問題顯示當地語言、實際以英文問引擎，並提示「打字請用中文或英文」（引擎只懂中英文）。(4) 修正過時文字：課表空白提示提到截圖匯入、節次說明改 1–14 節、地圖說明改為 OSM 位置。
- **收尾檢查 — Claude Code（2026-10-26）**：線上狀態確認：推播排程每分鐘 200、1 個訂閱、push_sent 有紀錄；校園活動每日同步有在跑（最後更新 10/25 20:16 UTC，未來活動 54 筆）；正式站 `/ocr/*` 正常提供、CSP 含 `'wasm-unsafe-eval'`；在正式站以合成課表圖跑完整匯入流程成功（首次含下載約 32 秒）。修正：(1) 匯入確認畫面教室可直接修改（合成圖測到 OCR 把 B 118 讀成 B18；新增 `imageImport.room/roomFor`）。(2) `/api/translate`：有金鑰時若已存的語言包仍有英文片語（翻譯時某些區塊被額度擋下，例如 ko 只翻約 68%）會補翻缺的部分並更新（`untranslatedPhrases`）；所有 Gemini 等待最多 45 秒（`withDeadline`），避免超過函式時限。(3) 助理「課表是空的」提示改為提到截圖匯入。Supabase 建議：pg_net 在 public（低風險，維持）、密碼外洩保護未開（Auth 設定，需開發者自行決定）；SECURITY DEFINER 好友函式為刻意設計。Vercel MCP 目前對此專案回 403／找不到專案（連線授權問題），無法讀部署紀錄與執行錯誤。
- **部署設定 — Codex（2026-10-22）**：main 從 `0464d9d` fast-forward 至 `5eacf5e`，一般推送 main 與 feature 分支，沒有 force push。正式部署 `dpl_J6d6bYUpoEd4FDawKR5DV7t5t5yV`（來源 main／`5eacf5e`）READY，alias `https://tku-app.vercel.app`。實測 GET `/api/push` HTTP 200／configured=true，POST 無 token HTTP 401；只檢查公開 key 是否存在，不輸出其值或任何秘密。瀏覽器 `/me` 已載入 `/assets/index-BURZhrzU.js`，顯示新版推播說明；未切換該瀏覽器原本關閉的提醒開關。本段後續為純文件提交，需再發布最終提交以與 GitHub 對齊。Vercel npm ci／build 成功，仍報既有 34 項依賴漏洞（2 critical），未升級。
- **Codex — 正式發布準備（2026-10-22）**：使用者最新授權部署；已 fetch，main／origin/main 同為 `0464d9d`，與 `76b6f07` 無分歧。發布前重新執行 lint、typecheck、Vitest、build 全通過；沿用同程式版本的提醒桌面／手機 2 項 E2E 通過證據，不宣稱完整 E2E 全過。部署只沿用既有環境變數，不讀取或更換密鑰值。
- **Codex — 推播訂閱升級修正（2026-10-22）**：舊設定已開啟提醒且通知權限已授予的登入裝置，在 App 啟動／回到前景／網路恢復時補建或重存本人訂閱，不再只在切換開關時儲存；訂閱失敗保留本機備援，設定頁持續顯示錯誤及「重新連線推播提醒」。不自動要求系統通知權限。公開 VAPID key 改由 GET `/api/push` 取得，不依賴舊建置是否含 VITE_VAPID_PUBLIC_KEY。設定寫入事件同步 UI；避免非同步重連把使用者剛關閉的提醒再開啟。
- **Codex — 真正的推播測試與重試**：登入裝置的測試按鈕改為伺服器推播測試；POST `/api/push` 用 getUser 驗證 JWT，再以 JWT/RLS client 讀本人 endpoint 的儲存訂閱，不接受客戶端提供任意推播密鑰；push_sent 原子 claim 每人每分鐘最多測試一次，錯誤不洩漏上游內容。訪客仍為本機測試。排程若所有裝置傳送失敗，釋放該次 claim 讓下一分鐘在 grace 內重試；部分裝置成功時保留 claim 防止重複。非去重的資料庫 claim 錯誤改為回報失敗，不再靜默略過。
- **Codex — 線上診斷（未部署）**：只查統計／設定存在性；0 訂閱、0 push_sent；每分鐘 cron 在最近一小時成功執行 60 次，因無訂閱而未發 HTTP。Vault cron_secret 存在且只有一筆、非樣板、無首尾空白；Vercel Production 有 VAPID_PUBLIC_KEY、VAPID_PRIVATE_KEY、VITE_VAPID_PUBLIC_KEY、CRON_SECRET。使用者授權的一次手動排程實測回 401，API 回 unauthorized；沒有讀出或輸出任何秘密值，也沒有修改線上設定。此結果證明仍需修正正式站排程驗證設定，程式測試不能取代這項修復或真機收件確認。
- **拿掉 API 金鑰依賴 — Claude Code（2026-10-21）**：學校合作沒談成，使用者不想自付 API 費用，目標是刪掉 `GEMINI_API_KEY` 但功能照舊。(1) **課表截圖匯入改在手機上辨識**：Tesseract.js 7（WASM）＋ `chi_tra` best_int 模型，專為選課系統「查詢選課課表」頁設計：以格線找出 9 條直線／15 條橫線（節次欄＋週一～日、第 1–14 節），逐格切行、去掉底線、藍色連結行＝課名，再解析班級／課名／教師_教室；教室碼數字修正（B1l8→B118）、「X 教」→助教、同課教師一字之差取多數、「體育一」→「體育－」；畫面若從第 N 節開始則讀節次欄判斷。以使用者提供的截圖（含姓名學號，只在本機測試、未提交）驗證：28 個有課格子的星期／節次／教室 100% 正確，課名字元錯誤率約 3–6%（主要是老師姓名），使用者在確認畫面可修改。引擎與模型由 `scripts/copy-ocr-assets.mjs` 在 dev/build 前從 node_modules 複製到 `public/ocr/`（不進 Git，約 5.5 MB／裝置，Service Worker 執行時快取）；CSP `script-src` 加 `'wasm-unsafe-eval'`，worker 同源。以正式建置＋相同 CSP 的 Chromium 跑過整個匯入流程（3.6 秒）。訪客也能用（不再需要登入）。刪除 `api/timetable-import.ts`、其測試、`src/lib/imageResize.ts`、`GEMINI_VISION_MODEL`。(2) **本機助理加強**（`src/features/ai/localEngine.ts`）：現在／下一堂課（倒數、下課後接什麼、Google 地圖連結）、幾點下課、空堂、單一課程（部分課名即可，例「經濟在哪」）的時間／教室／老師、某課的作業與考試、本週課表總覽、學期第幾週、今天日期、自我介紹；第五節等中文數字；簡體中文提問（字元對照轉繁）；建築回答附地圖連結。`/api/chat` 回 503（沒金鑰）時 10 分鐘內直接用本機，429／5xx／網路錯誤也改用本機回答；標題說明依實際回答來源。(3) **`/api/translate` 沒金鑰也能用**：先找同版本快取；否則用該語言最新的舊版快取＋新字串補英文（`mergeStale`），有金鑰時只翻缺的字串再存新版本；完全沒快取且沒金鑰回 503。線上 `ui_translations` 目前只有 ja。
- **待辦**：使用者 push 後，若要保留 28 種機器翻譯語言，需在刪金鑰前把每種語言叫一次 `/api/translate?lang=xx` 產生快取（免費額度每分鐘有限，建議一分鐘一種）；之後即可在 Vercel 刪除 `GEMINI_API_KEY`（與誤建的 `AGEMINI_API_KEY`）。刪除後 AI 助理只剩本機模式，知識庫 RAG（本來就未建）不可用。
- **部署失敗修正 — Claude Code（2026-10-21）**：`d6c1d04`、`f7abdc4`、`0f5b4c5` 三次部署都失敗：Vercel Hobby 方案每次部署最多 12 個 Serverless Functions，而 `api/` 底下每個 .ts（含 helper 與 *.test.ts）都被當成一個 function（共 16 個）。改為共用程式放 `api/_lib/`（chat-schema、gemini、sse、store）、測試放 `api/_tests/`，底線開頭資料夾不會部署成 function；現在只有 6 個 function。`scripts/ingest.ts`、`api/README.md` 已更新路徑。
- **建築位置、夜間節次、多語言、好友通知 — Claude Code（2026-10-20）**：(1) 校園建築座標：取自 OpenStreetMap（使用者電腦上的瀏覽器查 Overpass，建物輪廓中心點），29 個代碼全部有座標並附 OSM way 編號（`src/data/places.ts` `OSM` 表、`coordsSource`）；宮燈教室取 6 棟平均、松濤館標 1 館、司令台取校內操場旁；T 驚聲紀念大樓名稱已依 OSM 核對；地圖現在會顯示標記。(2) 第 13、14 節 20:10–21:00、21:10–22:00：來源 淡江 112-1 日間部考試相關事項公告節次表（acc.tku.edu.tw），114-2 網路借用教室作業日程表載 11～14 節 18:10–22:00 佐證；課表、圖片匯入皆支援；共同空堂仍只算 1–12 節。(3) 語言：內建 繁中、简中（`scripts/make-zh-cn.py` 以 OpenCC t2s 逐字轉換自 zh-TW，改 zh-TW 後要重跑）、English；另 28 種語言（含日韓越泰印尼馬來菲律賓緬柬蒙印地尼泊爾孟加拉西葡法德義荷波捷瑞俄烏土阿波斯希伯來）由 `api/translate.ts` 用 Gemini 從英文機器翻譯，存 `ui_translations`（migration 已套用）＋CDN／瀏覽器快取，佔位符不符就保留英文、翻譯成功率 <50% 不快取；「我的 → 外觀 → 更多語言」選擇，標示機器翻譯；阿拉伯／波斯／希伯來設 `dir=rtl`（版面未逐頁調整）。AI 助理回答語言跟著介面語言。**機器翻譯未在正式站實際產生過**（需 GEMINI_API_KEY 與額度）。(4) 好友邀請通知：底部「課表」分頁顯示待回覆邀請數紅點；推播排程同時通知「新好友邀請」與「好友邀請已接受」（`dueFriendNotices`，10 分鐘內、push_sent 去重）。
- **功能檢查與補強 — Claude Code（2026-10-20）**：(1) AI 助理「目前無法產生回答」：`api/gemini.ts` 最後串流改帶同樣 tools 並 `functionCallingConfig.mode = 'NONE'`；串流為空時先用規劃回合的文字，再以非串流重試一次，仍空才顯示固定訊息並記錄 `finishReason`（新增測試）。(2) 二手市集照片：migration `20261020140000_market_photos.sql`（已套用：`market_posts.photos text[]` 最多 4 張；公開 bucket `market-photos`，只能上傳／刪除自己 `<uid>/` 資料夾，限 JPEG 2 MB）；發文表單可加照片（前端縮成 ≤1280px JPEG）、列表顯示縮圖、貼文頁可左右滑看照片；CSP `img-src` 加 `https://*.supabase.co`（新增測試）。(3) 提醒說明文字改為推播版。資料庫建議：`pg_net` 安裝在 public schema（Supabase 建議移到 extensions；搬移需重建擴充、已取消，影響低；migration 檔已改為 `with schema extensions` 供新環境使用）。
- **上課／截止提醒改用 Web Push — Claude Code（2026-10-20）**：使用者開了提醒卻沒跳出：原本只有 App 開著時由前端計時器提醒，iOS 主畫面 App 關閉或進背景後就不會執行。新增：migration `20261020120000_push_reminders.sql`（已套用線上：`push_subscriptions` RLS 僅本人、`push_sent` 只給 service role；pg_net＋pg_cron 每分鐘呼叫 `/api/push-reminders`，需 Vault 中有 `cron_secret` 才會呼叫）；`api/push-reminders.ts`（依台北時間算到點的上課〔連堂只提醒第一節、只用進行中的學期〕與作業提醒，先寫 push_sent 佔位再送，410/404 刪除失效訂閱）；`public/push-sw.js`（workbox importScripts：push 顯示通知、點通知開對應頁）；`src/services/pushSubscription.ts`＋提醒設定頁：登入且有 `VITE_VAPID_PUBLIC_KEY` 時開啟提醒會訂閱推播並把設定存到伺服器，前端計時器改不重複提醒。訪客仍只能在 App 開著時提醒。**需開發者設定**：Vercel 環境變數 `VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`、`VITE_VAPID_PUBLIC_KEY`（同公鑰）、`CRON_SECRET`；Supabase SQL `select vault.create_secret('<CRON_SECRET>', 'cron_secret');`。未在真機收過推播。
- **校園活動每日自動同步 — Claude Code（2026-10-19）**：新增 `api/sync-events.ts`＋Vercel Cron（`vercel.json` `crons`，每天 UTC 20:00＝台北 04:00）。抓 enroll.tku.edu.tw 列表（含分頁）與候選活動頁，條件：學生可參加、未額滿、10 週內開始、活動期間 ≤14 天、非招生／系友等；新活動以欄位組成的摘要寫入（不複製原文），既有活動只更新時間／地點（保留手寫摘要），變額滿或從列表消失的未來活動改 archived；列表少於 10 筆視為頁面異常、不動資料。`campus_events.source_url` 加唯一索引（migration `20261019060000`，已套用線上）。解析器依 WebFetch 看到的頁面結構寫成並以合成 HTML 測試（`api/sync-events.test.ts`），**未對真實 HTML 跑過**（此環境連不到 enroll.tku.edu.tw）。需開發者在 Vercel 設 `CRON_SECRET`（未設時端點回 503，不會執行）。
- **iPhone 桌面小工具（Scriptable 版）— Claude Code（2026-10-18）**：使用者要像 iOS 天氣小工具的桌面小工具，選「先 A（Scriptable）後 B（原生 App＋WidgetKit）」，內容：下一堂課、今天課表、淡水天氣、最近作業。網頁 App 無法提供 iOS 小工具，故由免費的 Scriptable App 承載。新增：(1) migration `20261018140000_widget_tokens.sql`（已用 Supabase MCP 套用到線上；每人一組密鑰，只存 SHA-256；RLS 僅本人可建立／讀／刪，已以 SQL 驗證不能替他人建立）；(2) `api/widget.ts`（GET＋Bearer 密鑰，service role 依雜湊找使用者，回傳本學期下一堂課／今日課表（連堂合併）／最近未完成作業／Open-Meteo 淡水天氣，`api/widget.test.ts`）；(3) 「我的 → 桌面小工具」（`WidgetSettings.tsx`）：產生／重新產生／停用、複製含密鑰的 Scriptable 腳本與步驟，訪客顯示需登入；(4) 腳本 `widgetScript.ts`（中型／小型，淡江紅漸層）。腳本以 Node 模擬 Scriptable API 跑過版面邏輯與錯誤畫面，**未在真的 Scriptable／iPhone 上執行過**。⚠ 範圍：`api/**` 與 migration 原屬 Codex，此次依使用者直接要求由 Claude Code 撰寫，Codex 之後可接手維護。B（原生 App）尚未開始。
- **啟動卡在載入畫面 — Claude Code（2026-10-17）**：使用者回報「載入不進去」。iOS 模擬器（訪客、Wi-Fi）可正常開啟，未能重現。程式中找到會無限等待的地方：`AuthProvider` 的 `supabase.auth.getSession()` 沒有逾時也沒有 catch——已登入且 token 過期時要先連線換新，手機網路慢／離線或 supabase-js 的儲存鎖卡住就永遠停在「確認登入狀態」。修正：最多等 6 秒（逾時當作未登入，之後拿到 session 會自動從登入頁回首頁）、錯誤也結束載入、`onAuthStateChange` 首次事件也結束載入。另加保險：啟動畫面（`#boot` 與 React `<BootScreen>`）超過 12 秒顯示「載入比平常久」與「重新載入」按鈕。新增 `AuthProvider.test.tsx`。
- **啟動畫面顏色跟 App 外觀一致 — Claude Code（2026-10-17）**：使用者手機系統深色、App「外觀」設淺色，開啟時先黑（iOS 依系統外觀選的 apple-touch-startup-image）再紅（網頁 splash 依 App 設定）。改為：App 設定為淺色／深色時，`theme-init.js`（最早）與 `ThemeProvider`（切換時）把所有啟動圖改指向該主題、移除 `prefers-color-scheme` 條件（`src/lib/startupImage.ts`）；「跟隨系統」維持原本依系統選圖。iOS 在啟動時讀啟動圖，所以切換外觀後下一次開啟才生效；若 iOS 只在加入主畫面時快取，需重新加入。**尚待 iPhone 確認**。
- **載入畫面下方淺色條（第二次）— Claude Code（2026-10-17）**：使用者回報 `4dbaee6` 後仍有淺色條。工作目錄中有一份來源不明、未提交的 `index.html` 修改（2026-10-17 00:55，非本對話所寫）：啟動畫面期間 `body` 透明、`#root` 不繪製（iOS 依頁面本身——body 底色與頁面底部內容，如淺色導覽列——決定下方空白條顏色）。檢查後採用並提交；因 `#root` 隱藏期間無法聚焦，E2E「skip link」改為等 `app-ready` 後才按 Tab。**尚待 iPhone 確認**。
- **載入畫面下方淺色條 — Claude Code（2026-10-16）**：使用者截圖：啟動畫面（紅）下方一條米白。iOS 26 啟動時頁面也可能少一個狀態列高（WebKit 301108），下方那條顯示 `html` 背景；`#boot` 結束後若 React 又顯示 `<BootScreen>`（登入確認、學期、lazy 頁），此時 `html.app-ready` 已是頁面底色。`BootScreen` 顯示期間加 `html.boot-screen`（淺色 #7F1A1F、深色 #141414，與啟動畫面相同），結束時與 `#boot` 移除時都重新嘗試恢復完整高度（`retryShortViewport`）。新增 `BootScreen.test.tsx`。**尚待 iPhone 確認**。
- **首頁右側被切掉 — Claude Code（2026-10-16）**：使用者 iPhone 截圖：有活動資料後，首頁內容比螢幕寬約 17px，右邊卡片與「查看全部」被 `overflow-x: clip` 切掉。推斷原因是 WebKit 對沒有指定欄數的 `grid`（隱含 `auto` 欄）依內容 max-content 撐寬；Chromium 不會（Playwright 量不到超出）。全域加 `.grid:not([class*='grid-cols']) { grid-template-columns: minmax(0, 1fr) }`。**尚待 iPhone 實機確認**。
- **校園活動資料 — Claude Code（2026-10-16）**：線上 `campus_events` 原本 0 筆。來源：淡江大學活動報名系統 https://enroll.tku.edu.tw/ （官方，列表 119 筆）。逐筆開啟活動頁取得時間、地點、主辦單位，匯入 48 筆 10/19–12/5、學生可報名且未額滿的活動（`status='published'`，`source_url`／`registration_url` 皆指向原活動頁，摘要為自行改寫）。排除：僅限教職員（教學研習、產學報帳、安全衛生訓練、DEI 座談）、已額滿、整學期線上課程與長期集點活動、招生說明會、系友會。資料是 2026-10-16 22:30 的快照，**不會自動更新**；建議下一步做 Vercel Cron 每日同步（伺服器端抓列表＋活動頁、依 `source_url` upsert、額滿／過期標為 archived）。其他仍空：`campus_places`（App 用 `src/data/places.ts`；建築座標仍 null——OSM Overpass／Nominatim 在此環境被 robots 擋下，未能查核，不填）、`knowledge_documents/chunks`（AI 助理知識庫，需在有 `GEMINI_API_KEY` 的環境執行 `npm run ingest`）、二手市集（使用者內容，不應預填）。
- **首頁左右晃動 — Claude Code（2026-10-16）**：使用者要首頁置中、不能左右滑。`html, body` 加 `overflow-x: clip` 與 `overscroll-behavior-x: none`（clip 不會建立捲動容器，視窗捲動與 sticky 正常）；任何元素即使超寬 1px，頁面也不會被拖離中央。E2E「no horizontal page scroll」每頁加測：塞入 150vw 元素並 `scrollTo(80)` 後 `scrollX` 必須仍為 0（移除修正時此測試失敗、加上後通過）。模擬器因使用者當時在全螢幕 App 無法操作，未在 iOS 模擬器上手動驗證。

## Files Changed
- Codex 推播修正：新增 `api/push.ts`、`api/_tests/push.test.ts`、`src/services/__tests__/pushSubscription.test.ts`、`src/hooks/__tests__/useReminderScheduler.test.tsx`；修改 `api/push-reminders.ts` 及其測試、`api/README.md`、`src/services/{pushSubscription,reminders}.ts`、`src/hooks/useReminderScheduler.ts`、`src/features/profile/ReminderSettings.tsx`、三個內建語系、`vite-dev-api.ts` 與交接文件。未改套件／lockfile／資料庫 schema。
- Claude Code iOS 鍵盤高度：`src/lib/iosViewportFix.ts`（新）＋測試、刪除 `src/lib/iosViewportGap.ts`＋測試、`src/main.tsx`、`src/styles/index.css`、`src/components/layout/AppShell.tsx`、`src/features/ai/AssistantPage.tsx`（`data-keep-scroll`）、本檔。
- Claude Code iOS 底部缺口：`src/lib/iosViewportGap.ts`（新）＋測試、`src/main.tsx`、`src/styles/index.css`、`src/components/layout/AppShell.tsx`、`src/features/ai/AssistantPage.tsx`、本檔。
- Claude Code 捲動／色差：`src/lib/noZoom.ts`、`src/components/layout/AppShell.tsx`、`src/styles/index.css`、`src/features/ai/AssistantPage.tsx`、本檔。
- Claude Code 通訊版面／舊版錯誤：`src/hooks/useVisualViewport.ts`（新）＋測試、刪除 `src/hooks/useKeyboardInset.ts`＋測試、`src/features/ai/AssistantPage.tsx`、`src/app/RouteError.tsx`（新）、`src/app/router.tsx`、`src/main.tsx`、`vercel.json`、兩語系 `common.{updatedTitle,updatedBody,errorTitle,errorBody}`、`src/styles/index.css` 註解、本檔。
- Claude Code AI 助理鍵盤／校園服務：`src/hooks/useKeyboardInset.ts`（新）＋測試、`src/features/ai/AssistantPage.tsx`、`src/components/layout/AppShell.tsx`（`bottom-nav` class）、`src/styles/index.css`、`src/data/sources.ts`、兩語系 `servicesNote`、`index.html`（splash 副標中英）、本檔。
- Claude Code 啟動圖層：`index.html`、`src/lib/splash.ts`（新）、`src/lib/__tests__/splash.test.ts`（新）、`src/components/brand/Logo.tsx`、`src/main.tsx`、`vite.config.ts`（background_color）、`public/splash/*`（新）、`design/brand/make-ios-splash.py`（新）、`src/features/ai/AssistantPage.tsx`、`src/features/auth/ResetPasswordPage.tsx`、`src/features/dashboard/DashboardPage.tsx`、`src/styles/index.css`、本檔。
- Claude Code 首頁骨架：`src/features/dashboard/{DashboardPage,Hero}.tsx`、本檔。
- Claude Code 載入畫面：`index.html`（splash 樣式與結構）、`src/components/brand/Logo.tsx`（`BootScreen`、`LoadingMark`）、`src/main.tsx`、`src/app/router.tsx`、`src/app/SemesterProvider.tsx`、`src/styles/index.css`（`.loading-in`）、`src/features/market/MarketPostPage.tsx`、`src/features/schedule/ImageImport.tsx`、`docs/DESIGN_SYSTEM.md`、本檔。
- Codex 行事曆：新增 `src/features/schedule/{StudentCalendar,CalendarEventForm}.tsx`、`src/lib/{studentCalendar,courseTitle}.ts`、對應單元／元件測試、`e2e/student-calendar.spec.ts`、migration `20261013123046_private_calendar_events.sql`、`supabase/tests/rls_calendar_events.sql`；修改 SchedulePage／DayTimeline／WeekGrid、ImageImport 測試、types／hooks／timetableImport、DataRepository／LocalRepository／SupabaseRepository、兩語系、截圖 fixture 測試與 CSV E2E 提示、本檔及 CHANGELOG。未改 package.json、lockfile 或 api。
- Codex Gemini：新增 `api/gemini.ts`；刪除 `api/openai.ts`；更新 `api/{chat,store,timetable-import}.ts`、`api/{chat,timetable-import}.test.ts`、`scripts/ingest.ts`、`vite-dev-api.ts`（環境變數清單與註解）、`.env.example`、`api/README.md`、本檔。沒有修改前端或既有 migration。
- Claude Code（合併 Gemini）：`src/i18n/locales/{zh-TW,en}.ts`、`src/features/profile/AboutPage.tsx`、`src/features/explore/ExplorePage.tsx`、`e2e/main-flows.spec.ts`、`README.md`、`ARCHITECTURE.md`、`.env.production` 註解、本檔。
- Codex AI backend：新增 `api/chat.ts`、`api/chat-schema.ts`、`api/openai.ts`、`api/store.ts`、`api/sse.ts`、`api/chat.test.ts`、`scripts/ingest.ts`、`supabase/tests/rls_user_isolation.sql`、migration `20261012080231_ai_backend_security.sql`；更新 `api/README.md`、`package.json` 與 lockfile，並加入 API-only i18n alias 型別宣告。
- 本輪新增：`src/i18n/{t.ts,locales/zh-TW.ts,locales/en.ts,__tests__/locales.test.ts}`、`src/app/LanguageRoot.tsx`、`src/services/reminders.ts`、`src/hooks/useReminderScheduler.ts`、`src/features/profile/ReminderSettings.tsx`、`public/theme-init.js`、`e2e/{a11y,csp,english,reminders}.spec.ts`、`src/services/__tests__/reminders.test.ts`；刪除 `src/i18n/resources.ts`
- 本輪修改：幾乎所有 `src/features/**` 與 `src/components/**`（文字改 `t()`）、`src/lib/{labels,time,periods,schedule,tasks,csv,hooks}.ts`、`src/data/{places,sources}.ts`（英文關鍵字與說明）、`src/features/ai/localEngine.ts`（重寫，中英文）、`vercel.json`、`index.html`、`src/styles/index.css`
- 新增：`src/components/campus-scene/{PixelCampusScene.tsx,PixelSky.ts,PixelClouds.ts,PixelRiver.ts,PixelBridge.ts,PixelTerrain.ts,PixelRain.ts,PixelLighting.ts,SceneController.ts,sceneTypes.ts,palettes.ts,pixel.ts,layout.ts}`、`src/services/weatherService.ts`、`src/hooks/{useCampusWeather,useTimeOfDay,useReducedMotion}.ts`、`src/lib/solar.ts`、`src/i18n/{index,resources}.ts`、相關測試、`e2e/campus-scene.spec.ts`
- 修改：`src/features/dashboard/{Hero,DashboardPage}.tsx`、`src/styles/index.css`、`tailwind.config.js`、所有使用 `*-blue` 連結色的元件（改 `*-link`）、`src/lib/labels.ts`、`src/features/explore/CampusMap.tsx`、`src/features/profile/ProfilePage.tsx`、`src/main.tsx`、`src/test/setup.ts`、`index.html`、`vite.config.ts`、`package.json`（i18next、react-i18next）、文件
- App 版面：`src/components/layout/AppShell.tsx`、`nav.ts`、`src/components/ui/Sheet.tsx`、`src/styles/index.css`、`tailwind.config.js`（`max-w-app`）、`src/features/schedule/WeekGrid.tsx`、`SchedulePage.tsx`、`src/features/profile/ProfilePage.tsx`、`EventsPage.tsx`、登入/重設密碼頁、所有含斷點 class 的頁面、`vite.config.ts`、`e2e/rwd-pwa.spec.ts`、`docs/DESIGN_SYSTEM.md`、`ARCHITECTURE.md`
- 標誌：`src/components/brand/Logo.tsx`、`index.html`（favicon、splash）、`vite.config.ts`（includeAssets）、`public/icons/*`、`public/brand/logo-*.png`、`design/brand/tku-campus-os-logo-1024.png`；刪除 `public/favicon.svg`、`public/icons/icon.svg`、`public/brand/*.svg`
- 樣式/品牌：`src/styles/index.css`、`tailwind.config.js`、`src/components/brand/*`、`src/components/layout/AppShell.tsx`、`src/features/dashboard/Hero.tsx`、`index.html`、`vite.config.ts`、`public/favicon.svg`、`public/icons/*`、`public/brand/*`、`docs/DESIGN_SYSTEM.md`
- 全部 `src/**/*.tsx` 中 `*-navy` class 改為 `*-primary`
- 認證：`src/features/auth/LoginPage.tsx`、`src/features/auth/ResetPasswordPage.tsx`、`src/app/router.tsx`
- 資料：`src/app/SemesterProvider.tsx`、`src/app/AuthProvider.tsx`（新增 `localRepository` prop 供測試注入）
- 測試：`src/test/*`、`src/features/**/__tests__/*`、`e2e/*`、`playwright.config.ts`、`tsconfig.node.json`、`package.json`（`test:e2e`）

## Database & API Changes
- 線上資料庫已套用：init（含 advisor 修正）、`20261012130000_social.sql`（使用者在 SQL Editor 執行）。
- Social migration：`profiles.friend_code`（unique）、`friendships`（只能讀自己的；寫入全走 RPC）、RPC `send_friend_request` / `respond_friend_request` / `remove_friendship` / `list_friends` / `get_friend_schedule(friend, semester_code)` / `regenerate_friend_code`（SECURITY DEFINER、明確檢查 auth.uid()、撤銷 anon）；`market_posts` / `market_comments` / `market_reports`（RLS；作者名由 trigger 從 profile 帶入、不可偽造或修改；每日 10 篇、每小時 60 則留言上限；已完成貼文不可留言）。Advisor：7 個「登入者可執行 SECURITY DEFINER」皆為刻意設計
- ⚠ 新 migration 檔名時間戳：Codex `20261012080231` 早於 social `20261012130000`，但線上套用順序為 init → advisor_fixes → social → (待套用) ai_backend_security；兩者互不相依。
⚠ `is_admin()` 已撤銷 authenticated 的 EXECUTE：若之後要在 RLS policy 中使用它，需改放 private schema 或重新授權（Codex 注意）。
- 前端直接呼叫 Open-Meteo（公開 API、免金鑰，不需伺服器端）。`POST /api/chat` 已實作 JWT 驗證、速率限制、只讀工具、RAG、SSE 與使用者 JWT 下的對話紀錄。
- 新增 `20261012080231_ai_backend_security.sql`：明確設定 Data API grants、限制 service-role RAG RPC，並提供原子知識文件/chunk 匯入函式；未套用至線上資料庫。
- `npm run ingest` 從 `src/data/sources.ts` 讀取公開 PDF/HTML，內容雜湊未變即跳過，文件/chunks 由 service role 原子寫入；Word、下載失敗或擷取內容不足會記錄並略過。
- `/api/chat` 接受可選 `lang: "zh-TW" | "en"`；前端已傳入目前介面語言。

## Technical Decisions
- i18n：切換語言時重新掛載整個 UI（LanguageRoot），標籤對照表在讀取時翻譯；新增文字必須同時加到 zh-TW 與 en 字典
- 本機提醒用 Service Worker showNotification；伺服器端 Web Push 留待 Codex/後端
- 所有「校園時間」判斷（時段、問候、日出日落日期）一律用 Asia/Taipei（`src/lib/taipei.ts`），不依賴裝置時區
- 像素場景用 Canvas 2D 自行繪製（不引入 PixiJS），程序化產生、可依寬度裁切，確保主塔在手機可見
- 天氣座標使用校園中心（25.175, 121.449）
- 產品為手機 App：不再使用 Tailwind 斷點；新增 UI 時只設計手機版面（寬 ≤ 480px）
- 主題色 token 命名為 `primary`；`navy` 保留為輔助色；課程顏色 key `navy` 不變（資料相容）
- 紅底上的宮燈改為金色 #F2C46B 以保持辨識度
- E2E 預設使用 `npx playwright install chromium` 安裝的瀏覽器；可用 `PW_CHROMIUM_PATH` 指定
- 其餘見 ARCHITECTURE.md

## Tests
- Codex 推播（2026-10-22）：lint、typecheck、Vitest 38 files／184 tests、build 通過；新增／相關通知測試 18 項通過；兩支推播 handler 經 esbuild 打包後以純 Node ESM 載入成功。聚焦 `npx playwright test e2e/reminders.spec.ts --workers=1`：桌面／手機 2 項全通過（37.9 秒）。完整 E2E **未全通過**：首輪因同時執行一般 build，覆蓋 E2E 無雲端測試建置，手機測試被導向登入頁；85 通過、6 失敗、2 中斷、39 未執行（exit 130）。改為序列重跑後，`csp.spec.ts` 的 `/explore` 在 page.goto 等待 load 時超過 30 秒；保留失敗並停止完整矩陣，65 通過、1 失敗、2 中斷、64 未執行（exit 130）。未修改天氣、登入、CSP 或全域測試斷言掩蓋問題。npm ci 首次在 audit 相依查詢耗時，停止後以 `npm ci --no-audit --prefer-offline` 完成；未以此宣稱依賴漏洞已修復。
- Claude Code iOS 鍵盤高度（2026-10-15）：lint ✅、Vitest 26 files／126 tests ✅、Playwright 132 passed ✅。Simulator iPhone 17 Pro 重現問題 ✅；第一版修法（切 display）部署後於模擬器驗證**無效**，經診斷面板改為聚焦／失焦唯讀欄位；最終版部署後的模擬器驗證結果見提交後紀錄。
- Claude Code iOS 底部缺口（2026-10-14）：`tsc -b` ✅、lint ✅、Vitest 26 files／127 tests ✅（新增缺口量測 3 項）、Playwright 全套 132 passed ✅。
- Claude Code 捲動／色差（2026-10-14）：`tsc -b` ✅、lint ✅、Vitest 25 files／124 tests ✅、Playwright 全套 132 passed ✅（含禁止縮放測試）。
- Claude Code 通訊版面／舊版錯誤（2026-10-14）：`tsc -b` ✅、lint ✅、Vitest 25 files／124 tests ✅、Playwright 全套 132 passed ✅。iPhone 13 尺寸截圖：空對話、多則對話、聚焦輸入框並把視窗縮到 500px 模擬鍵盤（標題留在上方、訊息區捲動、輸入列在最下方、導覽隱藏）。**真實 iOS 鍵盤與舊版自動重整仍待實機確認**。
- Claude Code AI 助理鍵盤／校園服務（2026-10-14）：`tsc -b` ✅、lint ✅、Vitest 25 files／124 tests ✅（新增 useKeyboardInset 1 項）、Playwright 全套 132 passed ✅（第一次跑英文介面 /tasks?add=1 因讀到 splash 中文副標失敗，splash 副標改為依語系顯示後重跑全過）。iPhone 尺寸截圖確認輸入列在底部導覽上方、對話不被遮住、服務卡片排版正常。**瀏覽器模擬無法開出螢幕鍵盤，鍵盤情境尚待使用者實機確認**。
- Claude Code 啟動圖層（2026-10-14）：`tsc -b` ✅、lint ✅、Vitest 24 files／123 tests ✅（新增 splash hold/release 2 項）、Playwright 全套 132 passed ✅。另以雲端模式建置＋模擬 Supabase（延遲 900ms）在 iPhone 13 尺寸逐 250ms 截圖，確認 splash → 淡出到已繪好的首頁（Hero＋骨架）→ 資料到位，AI 助理頁同樣無空白幀。瀏覽器模擬沒有安全區域與 iOS 啟動圖，**這兩項尚待使用者在實機確認**；iOS 啟動圖需重新「加入主畫面」才會套用。
- Claude Code 首頁骨架（2026-10-14）：`tsc -b` ✅、lint ✅、Vitest 23 files／121 tests ✅、Playwright 全套 132 passed ✅。本機模式資料是同步讀取，骨架只在雲端模式出現；**尚未在實機截圖確認骨架畫面**。
- Claude Code 載入畫面（2026-10-14，雲端工作區）：`tsc -b` ✅、lint ✅、build ✅、Vitest 23 files／121 tests ✅、Playwright 全套 132 passed ✅（含淺深色 axe、無水平捲動、CSP）。以手機尺寸截圖人工檢查 splash 淺／深色與頁內載入（延遲 lazy chunk 重現）。尚未在實機或正式站確認。
- Codex 行事曆：上一輪完整驗證 lint、typecheck、Vitest（23 files／121 tests）、build 全過；`npx playwright test --workers=2` 全套 132 passed，含桌面／手機的月年切換、私人行程儲存與 reload、淺深色 axe，以及既有主要流程回歸。初次測試的日期條件／斷言已修正；手機表單初始化競態改用 useLayoutEffect，重跑 6 項与全套通過。線上 `supabase/tests/rls_calendar_events.sql` 已實際執行通過，第一次 MCP requestState 逾期後重新執行成功；不是以模擬測試冒充線上驗證。本機保留一筆清楚標示「非真實排班」的 localhost 測試行程，未寫入使用者雲端行程。尚未實測新版雲端登入 CRUD 與圖片確認加入；私人行程通知／.ics 尚未實作。既有 jsdom Canvas、React Router、build chunk 與 npm audit 警告仍保留。
- Codex Gemini worktree（2026-10-13）：`npm install` 完成；`npm run lint` ✅、`npm run typecheck` ✅、`npm run test` ✅（21 files / 112 tests；聊天 API 15、圖片 API 9）、`npm run build` ✅。Mock fetch 覆蓋串流文字、function call→工具結果→最終回答、untrusted 文件／禁止 mutation、結構化 JSON／丟掉無效格子、Gemini 429／5xx 與請求中不夾帶 Supabase key/JWT。
- Codex Gemini：兩支 API 用 esbuild `--bundle --platform=node --format=esm --packages=external` 打包（專案來源被打包，npm dependencies 外部載入），確認輸出不含 `@/`，以純 Node ESM 載入 default handler ✅。暫存 bundle 已清除。
- Claude Code 審查並合併 `feat/gemini`（2026-10-13）：前端隱私文字改為揭露 Google Gemini（圖片匯入、助理提示、關於頁 p5）；修正 CSV e2e 路徑與探索頁 3px 橫向溢出。`tsc -b`、lint、build ✅；Vitest 21 檔 112 測試 ✅；Playwright 全套 126 測試（123 通過＋修正後重跑 3 項與 rwd/a11y/geolocation 68 項）✅；API 兩支以純 Node ESM 載入 ✅。**尚未用真實 Gemini 金鑰實測**。
- Codex Gemini 本機 `npm run dev`：真實 HTTP 驗證無金鑰時 `/api/chat` 回 503 SSE、`/api/timetable-import` 回 503 JSON，`/schedule` 預覽回 200 ✅；localhost:5173 預覽已恢復。提交前 staged diff 的 Gitleaks 機密掃描為零候選。
- Codex Gemini 真實問答／讀圖：**未實測**。原專案 `.env.local` 沒有 `GEMINI_API_KEY` 或 service role；新 worktree 沒有 `.env.local`。沒有將金鑰複製或寫入 Git／交接文件。既有 jsdom Canvas／React Router 測試提示與 build 大 chunk 警告仍存在，測試/建置本身成功。
執行於 Claude 雲端工作區（Node 22.22）：
- `npm run lint` ✅
- `npm run typecheck` ✅
- `npm run test` ✅ 14 files, 64 tests（本輪新增登入頁 5 項＋登出 2 項，共 66 tests：輸入驗證、錯誤訊息、註冊帶暱稱、顯示密碼、訪客模式）；先前 59 tests（新增提醒、翻譯 key 一致性）；在 UTC、America/Los_Angeles、Asia/Taipei、Europe/London 時區皆通過（新增天氣解析/錯誤分類/快取、場景與日出日落、太陽計算）
- `npm run build` ✅
- Codex worktree（Node 24.16.0）：`npm run lint` ✅、`npm run typecheck` ✅、`npm run test` ✅（15 files, 73 tests，含 9 項 API/SSE/錯誤分支與 prompt-injection mock）、`npm run build` ✅。
- 已新增 `supabase/tests/rls_user_isolation.sql` 覆蓋 A 無法讀 B 的 user_courses、schedule_entries、tasks、ai_messages；尚未執行，因 worktree 無 `supabase/config.toml`／本機資料庫。線上 migration 與真實 `/api/chat` 尚待開發者套用新 migration、設定伺服器環境變數後驗證。
- `npm run test:e2e` ✅ 118 passed（本輪新增：axe 無障礙 36、CSP 10、英文介面 20、提醒 2；先前：新增：即時天氣顯示、API 失敗備援不顯示虛構溫度、Canvas 真實像素與限制色盤且會動、reduced motion 靜態、英文切換、快捷操作）；原 38（desktop 1360×900、mobile Pixel 7）：主要流程、衝突、待辦、CSV 匯入、探索、AI 來源、深色模式、8 頁無水平捲動、App 版面（底部導覽＋480px 框）、週課表不超出手機寬度、PWA manifest＋service worker、skip link
- 登入頁（雲端建置）axe WCAG 2.2 AA：登入/註冊、淺/深色 0 violations
- 真實 Supabase 驗證 ✅（2026-10-12，以 REST 對線上專案）：註冊即登入、trigger 自動建立 profile（暱稱寫入）、本人可新增/讀取學期與作業、他人讀不到（RLS）、未登入讀不到、自行改 role=admin 被擋、`delete_my_account` 刪除帳號並連帶刪光資料（測試帳號已清除，資料表歸零）
- 好友/市集真實 Supabase 驗證 ✅（3 個暫時帳號，以 REST 對線上專案）：代碼大小寫不拘、重複邀請回 pending、自己代碼回 self、錯誤代碼 not_found；邀請者不能自行接受；接受前看不到課表、接受後看得到且無備註；陌生人看不到課表與好友關係、讀不到他人 profile；偽造 author_name/user_id 無效、他人無法修改貼文；留言作者名正確；未登入讀不到市集；重複檢舉被擋（23505）、刊登者看不到檢舉；已完成貼文不能留言；刊登者可刪他人留言；移除好友後立即看不到課表。測試帳號已刪除，資料表歸零
- 好友/市集元件測試：`src/features/friends/__tests__`（4）、`src/features/market/__tests__`（6）、`src/lib/social/__tests__`（4）
- 好友/市集畫面（雲端建置＋模擬 Supabase 回應）axe WCAG 2.2 AA：好友列表、好友週課表、市集列表、貼文、我的貼文、發文表單，淺/深色 0 violations
- 合併後 `npm run lint` ✅、`typecheck` ✅、`test` ✅ 18 files / 89 tests（含 Codex API 測試 9 項）、`build` ✅
- 圖片匯入測試：`src/lib/__tests__/timetableImport.test.ts`（以開發者提供的真實淡江課表截圖逐格轉錄為 fixture：11 門課、節次與時間正確）、`api/timetable-import.test.ts`、`src/features/schedule/__tests__/ImageImport.test.tsx`；以真實截圖上傳＋模擬 API 截圖檢查，axe 0 violations。**尚未用真實 Gemini 模型辨識**（需設定 `GEMINI_API_KEY`）
- 目前 `npm run test` ✅ 21 files / 103 tests、lint ✅、typecheck ✅、build ✅
- ⚠ 尚未重跑 `npm run test:e2e`（上一輪 118 passed；本輪底部導覽「探索」改名「校園」，e2e 未依名稱尋找該連結）
- 未執行：自動化 RLS 測試（Codex `supabase/tests/`）；重設密碼流程（雲端工作區無法連 supabase.co；Email 驗證信限制見 Known Issues）

## Known Issues
- 以下標「尚待 iPhone 確認」的版面修正只在模擬器或測試中驗證過
- 校園活動同步的解析器尚未對真實頁面驗證；若淡江網站改版或擋掉 Vercel 的連線，同步會失敗（Logs 會記錄，資料不會被清空）
- Supabase 安全建議：Auth 的「Leaked password protection」未開（需開發者在後台 Authentication → Settings 開啟）；SECURITY DEFINER 好友／刪帳號函式開放 authenticated 呼叫屬設計如此；ai_usage／knowledge_chunks／admin_audit_logs 只給 service role（無 policy 屬設計）
- 一位使用者 Email 網域為 gamil.com（疑似打錯），重設密碼信會收不到
- 淡江大橋塔身輪廓與單/雙索面待查核（目前為詮釋）
- Artifact 預覽環境無法連線 Open-Meteo，會顯示「暫時無法取得天氣」（實際部署正常）
- 重設密碼信件流程尚未實測（需 Site URL 與寄信服務）
- Supabase Auth 已關閉「Confirm email」（開發者 2026-10-12 決定）：註冊後可立即登入，但 Email 未驗證；正式上線前建議接自訂 SMTP 再開回驗證
- 建築代碼來源為學生整理、座標未查核；T 棟名稱待核對
- 淡江官方品牌規範未找到公開來源；紅色主題與標誌為開發者指定
- 新標誌細節多，favicon（32px）較難辨識；可考慮另做簡化版小圖示
- 預覽版（Artifact）無法顯示 OSM 地圖底圖、無法下載 CSV/.ics
- npm audit 有建置工具鏈警告，尚未處理

## Next Steps
- **推播阻擋項（Codex 2026-10-22）**：程式已發布；開發者仍需安全地把 Supabase Vault 的 cron_secret 與 Vercel Production CRON_SECRET 設為同一值（不要貼對話、Git 或文件；環境變數變更後須重新部署）。本輪部署沒有更換這些秘密，也沒有再使用一次性手動驗證授權。從已登入且通知權限已授予的主畫面 App 開啟以補建訂閱，確認訂閱數增加、cron HTTP 200，再點「伺服器推播測試」及確認真實到點上課通知；尚未做這些真機驗證。
- **桌面小工具**：使用者在 iPhone 裝 Scriptable 實測後依截圖微調；第二階段 B（原生 App＋WidgetKit，需 Xcode 與 Apple Developer）尚未開始
- **校園活動自動同步**：已實作；待開發者設 `CRON_SECRET` 後在 Vercel → Cron Jobs 手動 Run 一次，看 Logs 的 `sync-events {...}` 結果，並確認首頁活動
- **AI 知識庫**：在有 GEMINI_API_KEY 的環境執行 `npm run ingest`（knowledge_documents 目前 0 筆）
- **（2026-10-20 已由 Claude Code 修正，待正式站實測）** 正式站問「明天第一堂課在哪裡？」回「目前無法產生回答，請稍後再試。」——此句是 `api/gemini.ts` 在已呼叫工具（有 sources）但最後串流沒有任何文字時的備援。推測：最後一次 `streamGenerateContent` 沒帶 `tools`，但對話內含 functionCall／functionResponse，模型仍想呼叫工具而回空（或回傳只有 thought）。建議：(1) 第一輪 `generateContent` 若已有文字且無 function call，直接用該文字回應，不再多打一次串流；(2) 最後串流請求帶同樣 `tools` 並設 `toolConfig.functionCallingConfig.mode = 'NONE'`；(3) 記錄 `finishReason`（不含內容）方便查 Vercel logs。Claude Code 因裝置連線中斷未能查看 Vercel 執行紀錄。
- **開發者／Claude Code**：行事曆分支已依使用者授權合併並正式部署。私人行程 migration 已套用，勿重複建立表；真人登入後驗證雲端 CRUD，重新上傳截圖核對教師／助教，再由使用者確認加入。舊課程中已合併的正課／助教資料不會自動重建，需核對原圖。單日完整小時格已撤回，不要實作。後續可加私人行程提醒／.ics／可信校曆。誤建 `AGEMINI_API_KEY` 可由開發者自行刪除，保留正確 `GEMINI_API_KEY`。
- **Claude Code**：前端圖片匯入隱私提示改成「圖片會傳給 Google Gemini 辨識」；`ARCHITECTURE.md` 的 AI provider 文案與 `AGENTS.md` 的目前 Codex 分支可同步更新（本輪遵守範圍未修改）。
- **開發者**：合併 `feat/gemini` 後，設定伺服器端 Gemini/Supabase 環境變數，再登入實測真實問答與圖片課表辨識。執行 `npm run ingest` 重建 Gemini vectors，不能沿用舊 OpenAI vectors；免費額度以 Google 專案總用量計算。
- **Codex**：`api/timetable-import.ts` 由 Claude Code 新增（使用者要求），之後可由 Codex 維護。`feat/ai-backend` 已合併進 `main`；之後請從最新 `main` 開新分支。可補：好友/市集的 pgTAP RLS 測試（`supabase/tests/`）、市集檢舉的管理端 API
- **Claude Code（main）**：重跑 e2e 並新增好友/市集 e2e（需模擬 Supabase）
- **Claude Code（main）**：活動管理後台 UI（需 Codex 的 admin API）、Capacitor 打包 iOS/Android（待開發者決定）
- **開發者**：決定 Email 驗證策略（關閉或自訂 SMTP）；部署後在 Supabase Auth 設定 Site URL 與 Redirect URLs；建立 GitHub repo；Vercel 環境變數填 `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`（publishable key）
- **開發者**：在 Supabase SQL Editor 套用 `supabase/migrations/20261012080231_ai_backend_security.sql`；在 Vercel 設定 `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`GEMINI_API_KEY`（以及可選 Gemini 模型/限流變數），再驗證線上 `/api/chat` 與執行 RLS SQL。

## Git Status
- Codex 本輪：`../tkuApp-codex`／`codex/fix-push-reminders`，基於 main `0464d9d`。使用者最新改指示部署，已 fast-forward 整合並一般推送 main 與 feature 分支；保留 worktree，不 force push、不覆寫其他修改。
- Branch：`main`（Claude Code 直接在 main 提交，經使用者在自己電腦 `git push origin main` 推送，Vercel 自動部署）。
- 工作流程：雲端工作區 commit → git bundle → 透過裝置連線 `git pull --ff-only` 到使用者電腦 `~/Desktop/tkuApp` → 使用者推送。
- Remote：`origin`（GitHub `bryankccy-glitch/tkuApp`）。不可 force push。

## Important Notes
- 不可要求或儲存淡江校務系統帳密；不可爬取受限制校務資料
- 不可宣稱為淡江官方 App；不可使用淡江校徽
- Secrets 不得寫入 Git / HANDOFF
