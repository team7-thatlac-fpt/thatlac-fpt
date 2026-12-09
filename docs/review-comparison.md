# Review Comparison: Human vs. AI (Lab 08)

> **Câu hỏi nghiên cứu (RBL mini-study):** *So sánh chất lượng, độ chính xác, điểm mạnh và điểm mù giữa review của người thật (`NgyenKhoi`) và review AI độc lập (không xem bình luận của người) trên 5 PR thực tế của dự án Thất Lạc FPT.*

## 1. Thiết lập (Setup)

- **Phạm vi PR đánh giá (`5` PR liên tiếp trong stack `main` của Team 7):**
  - **PR #8** (`docs/lab03-log-triet` ← `chore/test-setup`, `+1712 / -15`): bộ test Vitest/Supertest/RTL, Playwright E2E, `test.db`, GitHub Actions CI.
  - **PR #9** (`chore/test-setup` ← `feat/us-04-mark-returned`, `+246 / -6`): US-04 đánh dấu đã trả (test-first).
  - **PR #10** (`feat/us-04-mark-returned` ← `feat/v2-roles-ui-deploy`, `+3749 / -418`): Release 2 (tài khoản/vai trò Guest–Member–Admin, ảnh, báo mất, báo cáo vi phạm, thống kê, CSV, Vercel).
  - **PR #11** (`feat/v2-roles-ui-deploy` ← `feat/pickup-code-and-landing`, `+876 / -51`): US-14 mã nhận đồ, trang chủ kỹ thuật, dialog đăng nhập mới, seed 240 món.
  - **PR #12** (`feat/pickup-code-and-landing` ← `feat/bright-theme-toggle`, `+240 / -2`): giao diện sáng mặc định và nút chuyển light/dark lưu `localStorage`.
- **Người review (`Human`):** Thành viên cùng nhóm **Khôi (`NgyenKhoi`)** — kiểm chứng chéo bằng cách đọc code, đối chiếu PRD/USE_CASES, chạy bộ test cục bộ và gửi API/browser probe trên SQLite test & Edge.
  - *Thời gian người:* Khoảng thời gian giữa 6 lượt đăng review trên GitHub (`06:04:21Z → 06:19:09Z` ngày 04/12/2026) là **15 phút** *(ước tính tối thiểu)*; thực tế thời gian công lao động lớn hơn vì Khôi đã dựng config test riêng, probe API và chạy Edge trước lúc đăng nhận xét — **số đo thủ công ghi "ước tính"**, chưa có đồng hồ bấm tay từng PR từ Khôi.
- **Công cụ review AI (`AI`, độc lập & chỉ đọc, không cho đọc bình luận của người):**
  - **PR #9:** Claude Code CLI (`claude -p`, Opus 4.8) chạy trong worktree riêng `wt-pr9`, chỉ đọc (`Read`, `Grep`, `Glob`, `git diff/log/show/status`) — đo thực tế **237 s** (~3.95 phút), 14 lượt, chi phí ~1.49 USD.
  - **PR #12, #8, #11, #10:** Do `claude -p` chạm session limit (`HTTP 429 · resets 6:10pm Asia/Saigon`) lúc 16:11 ngày 09/12/2026, 4 PR còn lại được chạy bằng **subagent chỉ đọc độc lập của Antigravity** trong các worktree cô lập (`wt-pr12`, `wt-pr8`, `wt-pr11`, `wt-pr10`), tuyệt đối không được đọc `reviews-khoi.txt` hay bất kỳ bình luận GitHub nào. Thời gian đo thực tế: PR #12 **292 s**, PR #8 **273 s**, PR #11 **253 s**, PR #10 **306 s** — tổng 5 PR = **1,361 s (22.68 phút)**.
- **Chấm điểm (Judged by):** Nhóm tác giả (`Team 7`) đối chiếu từng phát hiện trực tiếp trên mã nguồn của từng PR (và tái hiện bằng test đỏ ở `3aae0e8`, `52205ca` cho các lỗi P2).

---

## 2. Kết quả chi tiết từng phát hiện (`58` phát hiện: `8` Người + `50` AI)

Quy ước mức độ: **H** = hỏng chức năng, sai AC, lỗ hổng bảo mật hoặc chặn chạy test; **M** = cần sửa/cải thiện trước khi merge (UX, thiếu test quan trọng, độ bền); **L** = góp ý nhỏ (tài liệu, dọn dẹp, trường hợp biên phụ).

### 2.1. Phát hiện của người review (`NgyenKhoi` · 8 phát hiện)

| # | PR | Nhãn | Vị trí | Đúng? | Mức độ | AI cũng tìm ra? | Tóm tắt & ghi chú kiểm chứng |
|---|---|---|---|---|---|---|---|
| H8-1 | #8 | `tests` | `server/tests/global-setup.ts:9` | Có | H | **Không** | Fresh clone Windows/Node 22.16 lỗi `Schema engine error` vì `rmSync` xóa `test.db` trước `migrate deploy`; tạo file rỗng trước thì pass. |
| H8-2 | #8 | `docs` | `README.md` / `package.json` | Có | L | **Không** | `jsdom 31` / `undici 8` báo `EBADENGINE` trên Node 22.16 dù README ghi "Node 22 LTS+". |
| H10-1 | #10 | `correctness` | `client/src/components/FoundItemForm.tsx:174` | Có | H | **Có** (A10-1) | Xóa ảnh khi tạo bài mới gửi `{ photo: null }`, bị schema trả 400 `"Photo is invalid"`. |
| H10-2 | #10 | `correctness` | `server/src/routes/community.ts:49` | Có | H | **Có** (A10-4) | `count` rồi `create` tách rời: 10 `POST /flags` song song đều trả 201 (giới hạn UC-04 là 5). |
| H10-3 | #10 | `security` | `server/src/routes/community.ts:147` | Có | H | **Không** | Hai admin hạ quyền nhau đồng thời đều trả 200 → hệ thống còn `0` admin (khóa quản trị). |
| H11-1 | #11 | `correctness` | `server/src/routes/found-items.ts:285` | Có | H | **Có** (A11-1) | `handover` không lọc `handedOverAt: null`, cho phép dùng lại mã sau `handover → reopen`. |
| H11-2 | #11 | `performance` | `server/src/routes/found-items.ts:287` | Có | H | **Có** (A11-3) | `take: 20` loại bỏ mã hợp lệ thứ 1 sau 21 claim đúng trong khi `/claims` vẫn cấp mã. |
| H12-1 | #12 | `correctness` | `client/src/theme.ts:6`, `index.html:7` | Có | H | **Có** (A12-1) | Đọc/ghi `localStorage` không `try/catch` ném `SecurityError`, làm app trắng trang hoàn toàn. |

*Ghi chú PR #9:* Khôi không thấy lỗi code chặn nào ở PR #9, nhưng kiểm tra **thứ tự commit test-first** (`e5ce999` đỏ đứng trước `932ca70` xanh, assertions giữ nguyên) — điểm AI không kiểm tra.

### 2.2. Phát hiện của AI review độc lập (`50` phát hiện)

| # | PR | Nhãn | Vị trí | Đúng? | Mức độ | Người cũng tìm? | Ghi chú xác minh trên mã nguồn |
|---|---|---|---|---|---|---|---|
| A9-1 | #9 | `ux` | `FoundItemsPage.tsx:29,138-141` | Có | L | Không | `isFiltering` bỏ qua `showReturned`: khi mọi món đã trả, màn hình báo nhầm chưa có đồ nào. |
| A9-2 | #9 | `tests` | `e2e/found-items.spec.ts` | Có | M | Không | E2E chưa phủ luồng `Mark as returned` + toggle `Show returned items`, và thiếu test nhánh `409` trên client. |
| A9-3 | #9 | `docs` | `README.md:67` | Có | L | Không | Bảng API dòng `/return` thiếu mã lỗi `400` cho `id` sai dù server xử lý và có test. |
| A12-1 | #12 | `correctness` | `client/src/theme.ts:6`, `index.html:7` | Có | H | **Có** (H12-1) | Trùng lỗi `SecurityError` khi trình duyệt chặn `localStorage` gây trắng trang. |
| A12-2 | #12 | `correctness` | `client/src/theme.ts:18`, `App.tsx:141` | Có | M | Không | Race `ViewTransition` khi bấm liên tiếp và kích hoạt bằng bàn phím truyền tọa độ `(0, 0)`. |
| A12-3 | #12 | `correctness` | `client/src/theme.css:37` | Có | M | Không | Selector light mode thiếu `:not(.auth-submit):not(.big)` (lệch với rule dark mode dòng 167). |
| A12-4 | #12 | `ux` | `client/src/theme.css:121`, `App.css:107` | Có | M | Không | `.collage figure` giữ nền `#fff` ở dark mode nhưng `--ink` đổi thành `#eef0ff` (tương phản 1.13:1). |
| A12-5 | #12 | `ux` | `client/src/theme.css:128`, `v4.css:125` | Có | M | Không | `.actor-member` thiếu override dark mode, chữ `#ff9d5c` trên nền `#fff0e5` (1.85:1). |
| A12-6 | #12 | `ux` | `client/src/theme.css:37,59-60,86-89` | Có | M | Không | Chữ `#fff` cỡ thường trên nền gradient sáng (`#ff7a2f`, `#38bdf8`, `#22c55e`) dưới chuẩn 4.5:1. |
| A12-7 | #12 | `ux` | `client/src/theme.css:22`, `v4.css:8` | Có | L | Không | `.topbar` có `view-transition-name: topbar` nên bị tách khỏi hiệu ứng lan tròn `spread`. |
| A12-8 | #12 | `readability` | `client/src/theme.css:19,103,162-164` | Có | L | Không | Lặp verbatim rule `.cta-light` (dòng 99 & 103) và block `@media` chết (dòng 162–164). |
| A12-9 | #12 | `tests` | `e2e/found-items.spec.ts:20` | Có | M | Không | Sau khi bấm `Switch to light mode` không assert `data-theme="light"`; thiếu unit test `useTheme`. |
| A8-1 | #8 | `tests` | `playwright.config.ts:17` | Có | M | Không | `e2e.db` không được xóa/reset trước mỗi lần chạy và chạy bằng `tsx watch`. |
| A8-2 | #8 | `tests` | `server/vitest.config.ts:10`, `client/` | Có | L | Không | `passWithNoTests: true` có thể làm CI pass giả nếu glob test bị lệch. |
| A8-3 | #8 | `tests` | `FoundItemForm.test.tsx:5` | Có | M | Không | Client mới có 1 test rỗng tiêu đề; thiếu test cho `ClaimPanel`, `FoundItemCard`, edit mode. |
| A8-4 | #8 | `tests` | `e2e/found-items.spec.ts:3` | Có | M | Không | E2E chưa kiểm tra `page.reload()`, sửa bài, lọc/tìm kiếm, hay khóa 429 sau 3 lần sai. |
| A8-5 | #8 | `tests` | `server/tests/found-items.test.ts:47` | Có | M | Không | Test AC5 chưa assert chuỗi `verificationAnswer` thô và chưa kiểm tra response của `PUT`. |
| A8-6 | #8 | `tests` | `server/tests/found-items.test.ts:29,66` | Có | M | Không | Thiếu test giữ `answerHash` khi `PUT`, thiếu test API tìm chữ `đ` (`?q=den`), `?q=zzz`, query `400`. |
| A8-7 | #8 | `tests` | `server/tests/claims.test.ts:41` | Có | L | Không | Test `429` chưa assert body thông báo lỗi và thiếu các ca `400` / `404` trên `/claims`. |
| A8-8 | #8 | `correctness` | `.github/workflows/ci.yml:17` | Có | M | Không | Dùng `npm run lint --if-present`, thiếu bước `npm run build` và thiếu `timeout-minutes`. |
| A8-9 | #8 | `tests` | `server/tests/global-setup.ts:9` | Có | L | Không | Không xóa `test.db-journal` và dùng `stdio: 'pipe'` làm ẩn lỗi — **nhưng AI bỏ sót lỗi `Schema engine error` trên Windows**. |
| A8-10 | #8 | `correctness` | `package.json:16`, `tsconfig.app.json:26` | Có | L | Không | `typecheck` bỏ sót `e2e/` và `vitest.config.ts` *(nhận định phụ về `tsconfig.app.json` hơi lệch vì Vite cố ý kiểm tra type test với `noEmit`)*. |
| A8-11 | #8 | `docs` | `CLAUDE.md:67` | Có | L | Không | Gõ nhầm `/s+/` thành `/s+/` thay vì `/\s+/` ngay trong câu nhắc lỗi regex. |
| A11-1 | #11 | `correctness` | `server/src/routes/found-items.ts:284-292` | Có | H | **Có** (H11-1) | Trùng lỗi dùng lại mã nhận đồ đã sử dụng sau khi gọi `/reopen`. |
| A11-2 | #11 | `correctness` | `server/src/routes/found-items.ts:282-300` | Có | H | Không | Kiểm tra mã trước `status === 'returned'` (trả 400 thay vì 409 khi sai mã trên đồ đã trả) và 2 lệnh ghi ngoài transaction. |
| A11-3 | #11 | `performance` | `server/src/routes/found-items.ts:284-289` | Có | H | **Có** (H11-2) | Trùng lỗi `take: 20` bỏ sót mã cũ sau >20 claim + vòng lặp `scryptSync` đồng bộ. *(Gợi ý đổi sang HMAC khác quy ước `scrypt` của nhóm.)* |
| A11-4 | #11 | `ux` | `client/src/components/HandoverPanel.tsx:16-17` | Có | M | Không | Bỏ qua `{ claimantName, claimantContact }` trả về từ `/handover`, đóng panel ngay và không cập nhật `returnedAt`. |
| A11-5 | #11 | `ux` | `client/src/components/ItemDetail.tsx:104-123` | Có | M | Không | Modal chi tiết thiếu nút `Enter pick-up code` (`HandoverPanel`) dù có `Reopen` và `ClaimPanel`. |
| A11-6 | #11 | `ux` | `client/src/pages/FoundItemsPage.tsx:36` | Có | M | Không | `limit` không reset về 24 khi đổi bộ lọc; phân trang chỉ cắt mảng client sau khi tải hết 240 món. |
| A11-7 | #11 | `ux` | `AuthDialog.tsx:88-96`, `auth.css:56` | Có | M | Không | `role="tablist"` thiếu `tabpanel`/`aria-controls`, nút submit trắng trên nền `#f26f21` (~2.96:1). *(Lỗi phụ: AI ghi sai số dòng `auth.css:121` trong file chỉ dài 67 dòng.)* |
| A11-8 | #11 | `correctness` | `server/scripts/seed-bulk.mjs:9,87-175` | Có | M | Không | Chỉ kiểm tra `SEED_ADMIN_PASSWORD` (bỏ qua `SEED_MEMBER_PASSWORD`) và ghi user mốc trước không qua transaction. |
| A11-9 | #11 | `docs` | `ProcessPage.tsx:29`, `USE_CASES.md`, `ARCHITECTURE.md` | Có | L | Không | Sơ đồ model `ClaimAttempt` và Mermaid thiếu `U14`, `pickupCodeHash`, `handedOverAt`. |
| A11-10 | #11 | `tests` | `server/tests/handover.test.ts:23-51` | Có | M | Không | Thiếu test dùng lại mã sau `reopen`, sai mã trên đồ đã trả (409), 400/404 và test component `HandoverPanel`. |
| A10-1 | #10 | `correctness` | `FoundItemForm.tsx:174` | Có | H | **Có** (H10-1) | Trùng lỗi bấm `Remove photo` khi tạo mới gửi `photo: null` → API báo lỗi `400`. |
| A10-2 | #10 | `correctness` | `server/src/schemas/lost-report.ts:9-12` | Có | M | Không | `lostDate` thiếu kiểm tra `isRealDate` nên nhận cả ngày vô lý như `2026-02-30`. |
| A10-3 | #10 | `correctness` | `server/src/routes/auth.ts:21-27` | Có | M | Không | `POST /register` kiểm tra `findUnique` rồi mới `create`, thiếu bắt lỗi `P2002` khi đăng ký trùng email đồng thời (500 thay vì 409). |
| A10-4 | #10 | `correctness` | `server/src/routes/community.ts:49-53` | Có | H | **Có** (H10-2) | Trùng lỗi race condition `POST /flags` khi `count` và `create` tách rời. |
| A10-5 | #10 | `correctness` | `client/src/lib.ts:6-9`, `ItemDetail.tsx:99` | Có | M | Không | `formatDate` cắt chuỗi UTC ISO thay vì đổi sang `Asia/Ho_Chi_Minh`, làm sai ngày lúc 00:00–06:59 giờ VN. |
| A10-6 | #10 | `correctness` | `LostReportsPage.tsx:67-78,137-162` | Có | M | Không | Form báo mất có nhập `Details` (`description`) nhưng card danh sách không hiển thị; nút submit thiếu trạng thái `saving`. |
| A10-7 | #10 | `correctness` | `FoundItemsPage.tsx:71-80` | Có | L | Không | `handleCreate` xóa bộ lọc nhưng quên reset `oldestFirst = false`, nên bài mới hiện ở cuối nếu đang đảo thứ tự. |
| A10-8 | #10 | `ux` | `router.ts:18,32`, `App.tsx:131-141` | Có | M | Không | Đóng `ItemDetail` đặt cứng `location.hash = 'found'` và tăng `shelfVersion`, làm mất trang/bộ lọc/vị trí cuộn trước đó. |
| A10-9 | #10 | `ux` | `App.tsx:52`, `AdminTools.tsx:12-26` | Có | M | Không | Nháy trang chủ khi F5 `#dashboard` trước khi `/me` xong; `AdminTools` không xóa `error` cũ và không refresh số liệu `Dashboard`. |
| A10-10 | #10 | `ux` | `FoundItemForm.tsx:170`, `lib.ts:15-31` | Có | M | Không | Không reset `fileInput.value` sau `Remove photo` (không chọn lại cùng file được) và thiếu `bitmap.close()`. *(Nhận định phụ SVG `0x0` trả `"data:,"` không xảy ra trên Chromium vì `createImageBitmap` throw trước.)* |
| A10-11 | #10 | `ux` | `ItemDetail.tsx:50-70,122-138` | Có | M | Không | Lỗi `flagItem`/`reopenItem` hiển thị bằng `.notice` thay vì `.error`/`role="alert"`, report thiếu `busy`, đóng `ClaimPanel` không reload timeline. |
| A10-12 | #10 | `performance` | `community.ts:92-98,160` | Có | L | Không | `/api/activity` có vòng lặp `count` N+1 theo từng lost report *(nhận định phụ `export.csv` `findMany` không `select` là quá khắt khe vì CSV chỉ chọn 8 cột công khai)*. |
| A10-13 | #10 | `performance` | `app.ts:17`, `found-items.ts:104-107` | Có | M | Không | `attachUser` truy vấn DB cho cả `/photo` và `/stats`; `/photo` đặt `no-cache` không `ETag` (sau này PR #17 phải tối ưu lại). |
| A10-14 | #10 | `api-design` | `community.ts:71`, `schemas/found-item.ts:120` | Có | L | Không | `/reopen` trả `{ ok: true }` lệch với `/return` (trả item); `?mine=` rỗng trả 400 thay vì "không lọc". |
| A10-15 | #10 | `security` | `server/src/lib/session.ts:9-14,24-32` | Có | M | Không | Kiểm tra `SESSION_SECRET` lười đến lúc `sign()` mới ném 500 trên production *(nhận định phụ về `token.split('.')` dư đoạn `.suffix` không thể giả mạo chữ ký nên không khai thác được)*. |
| A10-16 | #10 | `docs` | `docs/PRD.md:10-16,114-131`, `CLAUDE.md:8` | Có | L | Không | PRD v1 còn ghi "Photo upload / Admin tools out of scope" và `CLAUDE.md` ghi "no router yet" dù đã thêm router. |
| A10-17 | #10 | `tests` | `client/`, `e2e/`, `server/tests/` | Có | M | Không | Thiếu test client cho các màn mới (`AuthDialog`, `ItemDetail`, `AdminTools`, `LostReportsPage`) và thiếu test E2E admin/reopen/ảnh. |

---

## 3. Số liệu tổng hợp (Metrics)

| Chỉ số | Người (`NgyenKhoi`) | AI review độc lập (`5` PR) |
|---|---|---|
| Tổng số phát hiện (defects/improvements) | `8` | `50` |
| Số phát hiện đúng (`Đúng? = Có`) | `8` | `50` *(4 phát hiện có chi tiết phụ bịa dòng/chưa chính xác)* |
| Độ chính xác (Precision) | **100%** (`8/8`) | **100%** (`50/50` phát hiện cốt lõi có thật) |
| Phát hiện mức **H** đúng | **`7`** (`87.5%` tổng comment) | **`6`** (`12.0%` tổng comment) |
| Phát hiện mức **M / L** đúng | `0` M / `1` L | `30` M / `14` L |
| Phát hiện đúng **chỉ bên này tìm ra** | **`3`** (`H8-1`, `H8-2`, `H10-3`) + kiểm tra thứ tự commit TDD PR #9 | **`45`** (`1` mức H là `A11-2`, `30` M, `14` L) |
| Độ trùng lặp giữa hai bên (`Overlap`) | `5` | `5` (`H10-1`, `H10-2`, `H11-1`, `H11-2`, `H12-1`) |
| Thời gian review | `~15 phút` theo timestamp đăng (`ước tính` tối thiểu; thực tế cao hơn do chạy probe/test local) | **`22.68 phút`** đo thực (`1,361 s`: PR #9 `237s`, #12 `292s`, #8 `273s`, #11 `253s`, #10 `306s`) |
| Phát hiện đúng mỗi 10 phút | `~5.3` *(theo mốc `ước tính` 15 phút; cần Khôi xác nhận thời gian thực)* | **`22.0`** tổng phát hiện / 10 phút (**`2.65` mức H / 10 phút**) |

### Phân bổ phát hiện đúng theo hạng mục (`By category`)

| Hạng mục | Người (`NgyenKhoi`) | AI review độc lập | Ghi chú |
|---|---|---|---|
| `correctness` | `4` (4 H) | `15` (4 H, 8 M, 3 L) | Trùng `H10-1`, `H10-2`, `H11-1`, `H12-1`; AI thêm `A11-2` (400 vs 409) và nhiều lỗi biên/timezone |
| `security` | `1` (1 H: `H10-3` admin lockout) | `1` (1 M: `A10-15` lazy secret) | **Chỉ người** tìm ra race condition 2 admin hạ quyền nhau (`H10-3`) |
| `performance` | `1` (1 H: `H11-2` `take: 20`) | `3` (1 H, 1 M, 1 L) | Trùng `H11-2/A11-3`; AI bắt thêm `attachUser`/`no-cache` ảnh (`A10-13`) và `/activity` N+1 (`A10-12`) |
| `tests` | `1` (1 H: `H8-1` Windows `test.db`) | `12` (0 H, 9 M, 3 L) | **Chỉ người** chạy thật phát hiện lỗi Windows runtime (`H8-1`); AI rất mạnh ở rà soát độ phủ test thiếu |
| `ux` | `0` | `13` (0 H, 11 M, 2 L) | AI tìm nhiều lỗi tương phản màu, ARIA, trạng thái UI mà người không liệt kê khi tập trung blocker |
| `docs` | `1` (1 L: `H8-2` Node 22.16) | `4` (0 H, 0 M, 4 L) | Người bắt `EBADENGINE` qua `npm install` thật; AI bắt lệch PRD/README/CLAUDE.md |
| `api-design` | `0` | `1` (0 H, 0 M, 1 L) | AI phát hiện `/reopen` vs `/return` và `?mine=` |
| `readability` | `0` | `1` (0 H, 0 M, 1 L) | AI phát hiện CSS trùng và `@media` chết |

---

## 4. Ví dụ tiêu biểu (trích dẫn thực tế)

- **Lỗi nghiêm trọng chỉ Người tìm ra (`H10-3` – Security / Multi-actor race condition):**
  > *Khôi (`PR #10`):* "`server/src/routes/community.ts:147`: Chặn đổi role của chính mình chưa ngăn hai admin hạ quyền lẫn nhau: trên DB test có đúng 2 admin A/B, gửi đồng thời A hạ B và B hạ A; cả hai response 200, số admin từ 2 về 0."
  *Phân tích:* AI đã thấy `requireAdmin` + `id === req.user!.id` và thấy `count/create` race ở dòng 49 (`A10-4`), nhưng bỏ sót hoàn toàn bài toán bất biến hệ thống qua **hai tác nhân song song**.
- **Lỗi môi trường chạy chỉ Người tìm ra (`H8-1` – Windows runtime):**
  > *Khôi (`PR #8`):* "`server/tests/global-setup.ts:9`: Trong fresh clone trên Windows/Node 22.16.0, `npm test -w server` dừng trước mọi test với `Schema engine error` vì dòng này xoá `test.db`."
  *Phân tích:* AI (`A8-9`) đọc đúng file `global-setup.ts:9`, nhận xét được `test.db-journal` và `stdio: 'pipe'`, nhưng không chạy được phần mềm trên OS thật nên bỏ sót lỗi chặn toàn bộ test suite trên Windows.
- **Lỗi nghiêm trọng chỉ AI tìm ra (`A11-2` – Sai thứ tự kiểm tra trạng thái & thiếu transaction):**
  > *AI (`PR #11`):* "`server/src/routes/found-items.ts:282-300`: `POST /api/found-items/:id/handover` matches the pick-up code against claims before checking whether the `FoundItem` already has `status === 'returned'`, and performs the item update (`updateMany`) and claim update (`update`) outside a transaction."
  *Phân tích:* Đúng thực tế và quan trọng khi sửa F8: nếu không kiểm tra `status === 'returned'` trước, gọi handover sai mã trên món đồ đã trả sẽ trả `400` thay vì `409`.
- **Chi tiết sai / bịa số dòng hoặc phóng đại của AI (`A11-7`, `A10-15`, `A10-10`):**
  - Trong `A11-7`, AI kết luận đúng về tương phản nút `.auth-submit`, nhưng trích dẫn **`client/src/auth.css:121`** trong khi toàn bộ file `auth.css` ở PR #11 chỉ có **67 dòng** (`.auth-submit` nằm ở dòng `56`).
  - Trong `A10-15`, AI cảnh báo `readToken` (`session.ts:25`) nhận thêm đoạn `.suffix` sau `token.split('.')` là lỗi `[security]`, nhưng thực tế chữ ký HMAC chỉ bảo vệ `${userId}.${expires}` nên không thể giả mạo phiên đăng nhập.

---

## 5. Heuristic rút ra từ số liệu (Khi nào tin AI review)

1. **Dùng AI làm lượt quét rộng (broad sweep), không dùng thay thế kiểm tra chặn merge của người:** AI tạo **`22.0` phát hiện/10 phút** (`50` comment qua 5 PR, bắt tốt `ux` 13/50 và `tests` 12/50), nhưng **88%** (`44/50`) là `M`/`L` và chỉ **12%** (`6/50`) là `H`, trong khi người đạt **87.5%** mật độ `H` (`7/8`).
2. **Bắt buộc người kiểm tra mọi bất biến đa người dùng / đồng thời (multi-actor concurrency) và quy trình commit:** AI bắt được race đơn giản kiểu `count → create` trên 1 tài nguyên (`A10-4`), nhưng bỏ sót **1/2** lỗi race đa tác nhân (`H10-3` 2 admin hạ quyền nhau) và không kiểm tra lịch sử commit test-first ở PR #9.
3. **Không bao giờ tin AI khi đánh giá khả năng chạy trên OS/runtime thực tế nếu chưa tự chạy lệnh:** Dù đọc đúng `global-setup.ts:9` (`A8-9`), AI không phát hiện lỗi Windows `Schema engine error` (`H8-1`) hay cảnh báo `EBADENGINE` Node 22.16 (`H8-2`) vì chỉ đọc tĩnh.
4. **Luôn tự mở đúng file:line trước khi tin hoặc bác bỏ phát hiện AI:** AI từng trích sai số dòng (`A11-7` ghi dòng `121` cho file `67` dòng) và phóng đại rủi ro bảo mật lý thuyết (`A10-15` `readToken` `.suffix`), dù nhận định gốc cùng file vẫn có phần đúng.
5. **Đối chiếu gợi ý sửa của AI với `CLAUDE.md` trước khi áp dụng:** Ở `A11-3` (nhận diện đúng lỗi `take: 20` như `H11-2`), AI đề xuất thay `scrypt` bằng `HMAC-SHA256` kèm biến bí mật mới — trái quy ước đơn giản của dự án; giải pháp giữ `scrypt` và giới hạn `MAX_UNUSED_PICKUP_CODES = 20` vẫn giải quyết tận gốc mà không thêm phức tạp.

---

## 6. Giới hạn của nghiên cứu (Limitations)

- **Review cùng nhóm, chưa phải review chéo khác nhóm:** Theo đề Lab 08, hai nhóm ghép cặp review chéo PR 100–400 dòng của nhau; ở đây sử dụng dữ liệu 5 PR thật của chính Team 7 do thành viên Khôi (`NgyenKhoi`) review (kích thước từ `+240` đến `+3749` dòng). Việc review chéo với nhóm khác vẫn **cần làm tay** theo phân công giảng viên nếu có.
- **Công cụ không đồng nhất hoàn toàn trên 5 PR:** PR #9 chạy bằng Claude Code CLI (`claude -p`, Opus 4.8); PR #12, #8, #11, #10 chạy bằng Antigravity read-only subagent do `claude -p` chạm giới hạn phiên `429` tới 18:10 ngày 09/12/2026; phía người (Khôi) cũng sử dụng Codex + probe cục bộ hỗ trợ kiểm chứng.
- **Thời gian review của người là ước tính:** Mốc `15 phút` chỉ tính khoảng thời gian đăng 6 lượt review trên GitHub (`06:04Z–06:19Z`), không đo riêng thời gian thiết lập DB/Edge trước đó.
- **Thiên lệch người chấm:** Team 7 là nhóm tác giả tự đối chiếu kết quả trên code mình; một phần đánh giá dựa vào các test đỏ đã tái hiện lại (`3aae0e8`, `52205ca`).
