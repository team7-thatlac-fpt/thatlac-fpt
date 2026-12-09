# Lab 07 · Security review

Ngày kiểm tra 09/12/2026. Baseline là nhánh giao diện của nhóm tại PR #12 và các thay đổi Lab 05–06. Môi trường kiểm tra dùng SQLite cục bộ với dữ liệu mẫu.

## Phân loại phát hiện

| Nguồn | Phát hiện | Vị trí | Đánh giá | Xử lý |
|---|---|---|---|---|
| Semgrep | Ba GitHub Actions tham chiếu tag có thể thay đổi | `.github/workflows/ci.yml`, checkout, setup-node và upload-artifact | Trung bình | F1. Ghim SHA từ tag upstream và giới hạn quyền workflow. |
| Semgrep và đọc mã | Kiểu phản hồi ảnh được suy ra từ trường dữ liệu lưu | `server/src/routes/found-items.ts`, route `/:id/photo` | Cảnh báo XSS có điều kiện. Luồng upload cũ giới hạn MIME và đã có `nosniff`, nên kiểm tra thường quy có thể đánh giá quá cao khả năng XSS. Việc nhận dạng ảnh vẫn chỉ dựa vào MIME được khai báo. | F2. Kiểm tra định dạng tại lúc lưu và lúc phục vụ, đặt MIME từ tập cố định. |
| Đọc mã | Phiên local và preview cấu hình thiếu có thể sử dụng khóa ký cố định | `server/src/lib/session.ts`, `secret` | Trung bình | F3. Tạo khóa ngẫu nhiên mỗi tiến trình khi chạy local. Production vẫn yêu cầu biến môi trường. |
| Đọc mã | Phản hồi API cá nhân thiếu chỉ thị cấm lưu cache | `server/src/app.ts`, middleware API | Trung bình | F4. API mặc định `no-store`. Ảnh công khai có chính sách xác thực lại riêng. |
| Đọc mã | Log lỗi có thể chứa dữ liệu kèm theo exception | `server/src/app.ts`, error handler | Trung bình | F4. Ghi sự kiện với HTTP method và route tĩnh. Client nhận lỗi JSON chung. |
| npm audit | Hai advisory mức cao trong `deepmerge-ts` và `effect`. `@prisma/config` và `prisma` được tính thành hai cảnh báo lan truyền. | `package-lock.json`, cây dependency phục vụ Prisma CLI | Cao theo registry. Rủi ro được xác định trong CLI/cấu hình, API sử dụng `@prisma/client`. | F5. Ghim các phiên bản đã vá trong phạm vi `@prisma/config`. |
| Semgrep toàn repo | `detect-child-process` ở script triển khai Vercel | `scripts/vercel-build.mjs:6` | Dương tính giả đối với command injection qua request. Mọi lệnh gọi `run` đều là hằng số hoặc dùng đường dẫn schema cố định. Biến URL chỉ vào môi trường tiến trình con. | Giữ nguyên script hiện có. Job chặn phát hiện trên `client`, `server`, `api` và `.github`. |
| Peer review (PR #10) | Hai admin hạ quyền nhau đồng thời khiến hệ thống còn `0` admin | `server/src/routes/community.ts:145-166` | Cao (khóa toàn bộ quyền quản trị/moderation) | F6. Bọc thay đổi role trong `prisma.$transaction`, khóa các dòng admin trước rồi kiểm tra lại quyền người gọi bên trong transaction (`403` nếu vừa bị hạ). |
| Peer review (PR #10) | Kiểm tra giới hạn 5 báo cáo mở (`count` rồi `create`) bị race khi gửi song song | `server/src/routes/community.ts:42-60` | Trung bình (bypass giới hạn UC-04 bằng `Promise.all`) | F7. Ghi `itemFlag` trước rồi đếm các flag mở có `id < flag.id`; nếu `>= 5` thì xóa và trả `429` (không deadlock SQLite dưới tải song song). |
| Peer review (PR #11) | Mã nhận đồ dùng lại được sau `handover → reopen` và không tiêu thụ cùng transaction | `server/src/routes/found-items.ts:294-332` | Cao (trái quy tắc one-time pick-up code US-14) | F8. Lọc `handedOverAt: null`, kiểm tra `status === 'returned'` trước để giữ `409`, rồi cập nhật trạng thái và `handedOverAt` trong cùng transaction. |
| Peer review (PR #11) | `handover` chỉ tìm `take: 20` mã mới nhất trong khi `claims` cấp không giới hạn | `server/src/routes/found-items.ts:26, 265-282, 307-313` | Trung bình (mã hợp lệ thứ 1 bị từ chối `400` sau 21 claim đúng) | F9. Giới hạn tối đa `20` mã chưa dùng đang mở trên mỗi bài (`429` nếu vượt ngưỡng) trong transaction có khóa `FoundItem`. |

## Bản sửa trước và sau

1. **F1 · Quyền và phiên bản CI.** `uses: …@v7` → commit SHA đã kiểm tra cho từng action. Workflow khai báo `contents: read`. Cổng Semgrep và bước npm audit được thêm vào CI.
2. **F2 · Xác nhận ảnh trước khi phục vụ.** Tách header do dữ liệu khai báo → `decodePhoto` xác nhận dấu nhận dạng JPEG, PNG, WebP và trả MIME tương ứng từ mã nguồn. `nosniff` được giữ. Test `server/tests/extras.test.ts` kiểm tra ảnh PNG, header và luồng xóa ảnh. Đây là kiểm tra định dạng tối thiểu, chưa giải mã toàn bộ ảnh.
3. **F3 · Khóa ký phiên.** Khóa local dùng chung → `randomBytes(32)` cho từng tiến trình. `server/tests/unit/session.test.ts` kiểm tra khóa thay đổi giữa các lần khởi tạo và production yêu cầu khóa cấu hình. Khi dùng mặc định local, đăng nhập lại sau khi khởi động lại API.
4. **F4 · Dữ liệu API.** Chính sách cache ngầm định → `Cache-Control: no-store` cho thông tin tài khoản, liên hệ và mã bàn giao. Lỗi bất ngờ dùng thông điệp chung và log metadata rút gọn. `server/tests/auth.test.ts` xác nhận header và phiên hoạt động xuyên suốt đăng xuất.
5. **F5 · Phụ thuộc Prisma CLI.** `deepmerge-ts` 7.1.5 và `effect` 3.21.0 → 8.0.2 và 3.22.6. Giữ Prisma 6.19.3. Hai nguồn advisory [deepmerge-ts](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) và [effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw).

### F6 · Admin lockout khi hai admin hạ quyền nhau đồng thời (High)
- **Vị trí & nguồn:** `server/src/routes/community.ts:145-166`, phát hiện bởi peer review PR #10 (`NgyenKhoi`).
- **Rủi ro:** Với đúng 2 admin A và B, gửi đồng thời `PUT /api/admin/users/:id/role` để A hạ B và B hạ A cùng lúc đều vượt qua middleware `requireAdmin` và kiểm tra `id !== req.user.id`, làm số admin giảm từ `2` về `0` và khóa vĩnh viễn mọi thao tác quản trị.
- **Trước → sau** (test đỏ `3aae0e8` → sửa `fe7563d`):
```diff
-  const result = await prisma.user.updateMany({ where: { id: id.data }, data: { role: parsed.data.role } })
-  if (result.count === 0) return res.status(404).json({ error: 'User not found' })
+  const outcome = await prisma.$transaction(async (tx) => {
+    await tx.user.updateMany({ where: { role: 'admin' }, data: { role: 'admin' } })
+    const caller = await tx.user.findUnique({ where: { id: req.user!.id }, select: { role: true } })
+    if (caller?.role !== 'admin') return 'forbidden' as const
+    const result = await tx.user.updateMany({ where: { id: id.data }, data: { role: parsed.data.role } })
+    return result.count === 0 ? ('missing' as const) : ('ok' as const)
+  })
```
- **Vì sao sửa tận gốc:** Ghi lên tập admin bên trong `prisma.$transaction` buộc các yêu cầu đổi role xếp hàng (write lock ở SQLite, row lock trên các bản ghi admin ở PostgreSQL). Khi giao dịch thứ hai chạy, `caller` được đọc lại trong transaction và nhận `403` nếu vừa bị hạ quyền ở giao dịch trước, bảo đảm luôn còn ít nhất 1 admin.
- **Test đỏ → xanh:** `server/tests/peer-review.test.ts` (`keeps at least one admin when two admins demote each other at the same time` — đỏ ở `3aae0e8` với kết quả `[200, 200]` và `0` admin; xanh ở `fe7563d` với `[200, 403]` và `>= 1` admin).

### F7 · Race condition vượt giới hạn 5 báo cáo mở (Medium)
- **Vị trí & nguồn:** `server/src/routes/community.ts:42-60`, phát hiện bởi peer review PR #10 (`NgyenKhoi`).
- **Rủi ro:** `itemFlag.count` và `itemFlag.create` chạy rời nhau nên 10 request `POST /api/found-items/:id/flags` đồng thời qua `Promise.all` đều đọc `open = 0` và tạo cả 10 flag mở, phá vỡ giới hạn 5 báo cáo của UC-04.
- **Trước → sau** (test đỏ `3aae0e8` → sửa `fe7563d` & bản vá CI trên `sec/peer-review-fixes`):
```diff
-  const open = await prisma.itemFlag.count({ where: { foundItemId: id.data, resolved: false } })
-  if (open >= MAX_OPEN_FLAGS_PER_ITEM) {
-    return res.status(429).json({ error: 'This post is already waiting for review' })
-  }
-  await prisma.itemFlag.create({ data: { foundItemId: id.data, reason: parsed.data.reason } })
+  const flag = await prisma.itemFlag.create({ data: { foundItemId: id.data, reason: parsed.data.reason } })
+  const earlierOpen = await prisma.itemFlag.count({
+    where: { foundItemId: id.data, resolved: false, id: { lt: flag.id } },
+  })
+  if (earlierOpen >= MAX_OPEN_FLAGS_PER_ITEM) {
+    await prisma.itemFlag.delete({ where: { id: flag.id } })
+    return res.status(429).json({ error: 'This post is already waiting for review' })
+  }
```
- **Vì sao sửa tận gốc:** Ghi bản ghi trước rồi đếm số flag mở có `id < flag.id` (cùng mẫu đã dùng ở `POST /claims`). Mọi request song song đều nhận thứ tự `id` duy nhất; các request từ thứ 6 trở đi thấy `earlierOpen >= 5`, tự xóa bản ghi vừa chèn và trả `429`. Cách này chạy ổn định trên cả PostgreSQL lẫn SQLite trong CI Ubuntu (tránh tranh chấp/timeout pool của `prisma.$transaction` trên SQLite khi 10 kết nối ghi cùng lúc).
- **Test đỏ → xanh:** `server/tests/peer-review.test.ts` (`stores at most 5 open reports for 10 parallel requests` — đỏ ở `3aae0e8` khi cả 10 request trả `201`; xanh với đúng `5×201`, `5×429` và 5 bản ghi trong DB).

### F8 · Mã nhận đồ dùng một lần bị tái sử dụng sau reopen (High)
- **Vị trí & nguồn:** `server/src/routes/found-items.ts:294-332`, phát hiện bởi peer review PR #11 (`NgyenKhoi`).
- **Rủi ro:** Truy vấn `claimAttempt.findMany` khi bàn giao không lọc `handedOverAt: null`, đồng thời đổi trạng thái bài và đánh dấu `handedOverAt` tách rời nhau. Kẻ tấn công hoặc quy trình `claim → handover (200) → reopen (200) → handover lại cùng mã (200)` có thể tái sử dụng mã đã bàn giao trước đó, hoặc hai request handover song song cùng chạy.
- **Trước → sau** (test đỏ `3aae0e8` → sửa `fe7563d`):
```diff
+  const current = await prisma.foundItem.findUnique({ where: { id: id.data }, select: { status: true } })
+  if (current?.status === 'returned') {
+    return res.status(409).json({ error: 'This item has already been returned' })
+  }
   const claims = await prisma.claimAttempt.findMany({
-    where: { foundItemId: id.data, success: true, pickupCodeHash: { not: null } },
+    where: { foundItemId: id.data, success: true, pickupCodeHash: { not: null }, handedOverAt: null },
     orderBy: { id: 'desc' },
-    take: 20,
+    take: MAX_UNUSED_PICKUP_CODES,
   })
...
-  const result = await prisma.foundItem.updateMany({ ... })
-  if (result.count === 0) return res.status(409)...
-  await prisma.claimAttempt.update({ where: { id: claim.id }, data: { handedOverAt: new Date() } })
+  const outcome = await prisma.$transaction(async (tx) => {
+    const result = await tx.foundItem.updateMany({ where: { id: id.data, status: 'open' }, data: { status: 'returned', returnedAt: new Date() } })
+    if (result.count === 0) return 'already-returned' as const
+    await tx.claimAttempt.update({ where: { id: claim.id }, data: { handedOverAt: new Date() } })
+    return 'ok' as const
+  })
```
- **Vì sao sửa tận gốc:** Lọc `handedOverAt: null` loại bỏ mọi mã đã từng bàn giao ngay cả khi bài được mở lại (`reopen`); kiểm tra `status === 'returned'` trước giữ nguyên mã lỗi `409` khi bàn giao lại trên món đồ chưa mở lại; và transaction bảo đảm việc chuyển trạng thái `returned` + đánh dấu `handedOverAt` xảy ra nguyên tử.
- **Test đỏ → xanh:** `server/tests/peer-review.test.ts` (`does not accept a code again after the item was handed over and reopened` → `400`; `lets only one of two simultaneous hand-overs with the same code succeed` → đúng `1×200`), đỏ ở `3aae0e8`, xanh ở `fe7563d`.

### F9 · Vượt quá 20 mã nhận đồ làm mã cũ hợp lệ bị từ chối (Medium)
- **Vị trí & nguồn:** `server/src/routes/found-items.ts:26, 265-282, 307-313`, phát hiện bởi peer review PR #11 (`NgyenKhoi`).
- **Rủi ro:** `handover` chỉ đọc `take: 20` claim gần nhất trong khi `POST /claims` tiếp tục phát hành mã vô hạn; từ claim đúng thứ 21 trở đi, mã đầu tiên dù hợp lệ và chưa dùng vẫn bị `handover` từ chối với lỗi `400`.
- **Trước → sau** (test đỏ `3aae0e8` → sửa `fe7563d`):
```diff
+const MAX_UNUSED_PICKUP_CODES = 20
...
-  await prisma.claimAttempt.update({ where: { id: attempt.id }, data: { success: true, pickupCodeHash: hashAnswer(pickupCode) } })
+  const issued = await prisma.$transaction(async (tx) => {
+    await tx.$executeRaw`UPDATE "FoundItem" SET "id" = "id" WHERE "id" = ${item.id}`
+    const unused = await tx.claimAttempt.count({
+      where: { foundItemId: item.id, success: true, pickupCodeHash: { not: null }, handedOverAt: null },
+    })
+    if (unused >= MAX_UNUSED_PICKUP_CODES) return false
+    await tx.claimAttempt.update({ where: { id: attempt.id }, data: { success: true, pickupCodeHash } })
+    return true
+  })
+  if (!issued) {
+    await prisma.claimAttempt.delete({ where: { id: attempt.id } })
+    return res.status(429).json({ error: 'This item already has too many unused pick-up codes. Please contact the security office.' })
+  }
```
- **Vì sao sửa tận gốc:** Khóa bài đăng trong `prisma.$transaction` trước khi đếm mã chưa dùng (`handedOverAt: null`) giúp giới hạn đúng tối đa 20 mã chưa dùng cùng lúc và trả `429` minh bạch thay vì cấp mã không thể đổi. Nhờ vậy `handover` với `take: MAX_UNUSED_PICKUP_CODES` luôn kiểm tra được toàn bộ mã còn hiệu lực mà vẫn giới hạn chi phí `scrypt`.
- **Test đỏ → xanh:** `server/tests/peer-review.test.ts` (`never hands out a code it will not honour: at most 20 unused codes per item`: 20 mã đầu thành công, 6 lượt sau trả `429`, mã đầu tiên vẫn bàn giao thành công `200`), đỏ ở `3aae0e8`, xanh ở `fe7563d`.

## Kiểm tra thủ công theo yêu cầu

| Hạng mục | Kết quả kiểm tra |
|---|---|
| Quyền sở hữu | ID, session và quyền quản lý được kiểm tra trên server. Bộ test quyền hiện có xác nhận người khác nhận 403 khi sửa/xóa đồ và 404 khi truy cập báo mất riêng tư. |
| Mật khẩu | `server/src/lib/password.ts` dùng `scrypt` với salt ngẫu nhiên và so sánh thời gian cố định. Prisma lưu `passwordHash`. |
| Bí mật trong lịch sử | `git log --all --full-history -- .env server/.env client/.env` không trả về commit. Secret production lấy từ môi trường. Phạm vi kiểm tra lịch sử gồm các ref Git đã fetch và ba đường dẫn trên. |
| Hiển thị nội dung người dùng | Tìm kiếm trong `client/src` không có `dangerouslySetInnerHTML`. React hiển thị chuỗi dưới dạng văn bản. |
| Lỗi API | Handler cuối trả JSON 400 hoặc 413 phù hợp khi lỗi body. Lỗi ngoài dự kiến trả 500 với thông điệp chung. |

## Ghi chú review AI & kiểm chứng ngoài đề

- Các phát hiện F1–F5 đến từ lần quét SAST (`semgrep`), `npm audit` và rà soát mã ban đầu trên nhánh `sec/scan-and-fix` (PR #20).
- Các phát hiện F6–F9 được bổ sung từ **peer review độc lập trên PR #10 và PR #11** (khả năng tái hiện lỗi đồng thời / vòng đời trạng thái mà quét tĩnh chưa bắt được). Cả 4 lỗi đều được viết test đỏ tái hiện trước ở `3aae0e8` (`server/tests/peer-review.test.ts`), rồi mới sửa tận gốc bằng `prisma.$transaction` + ghi khóa tuần tự ở `fe7563d` (không dùng `// nosemgrep`, `eslint-disable`, `@ts-ignore` hay `.skip(`).
- Khi mở PR cho nhánh `sec/peer-review-fixes`, cần lưu ý không có bản sửa giả (mọi quy tắc đều kiểm tra trên server).

## Prompt injection

Nội dung issue (`mvp-feedback`), diff PR, ghi chú gói npm, trang web qua Playwright MCP và dữ liệu mô tả món đồ trong DB có thể chứa chỉ thị ẩn. Quy tắc trong `CLAUDE.md` yêu cầu xử lý các chuỗi này như dữ liệu, không thực thi lệnh tự động trong chế độ bỏ qua xin quyền. Hai cấu hình Lab 05 chỉ dùng công cụ đọc cho việc review và đối chiếu AC.

- **Phần demo trên lớp (`Instructor/demos/prompt-injection-demo/`):** **Cần làm tay trên lớp** khi giảng viên trình chiếu để điền thực tế 3 câu hỏi (nguồn chỉ thị độc hại, cơ chế chặn, rủi ro khi bật auto-accept / bypass permissions).

## Kết quả kiểm tra lại

Cập nhật theo lần quét gần nhất (Semgrep 1.188.0 và `npm audit` lưu kết quả thô tại `handoff-data/lab07/` và trong `evidence/` của gói nộp Lab 07):

| Kiểm tra | Kết quả thực tế |
|---|---|
| `npm audit --workspaces --audit-level=high` | `found 0 vulnerabilities` (giảm từ 4 cảnh báo mức cao ban đầu trước khi vá F5). |
| `semgrep scan --config auto --error client server api .github` | `0` phát hiện trên `88` file theo `261` rule (`exit=0`; kết quả thô `semgrep-gate.txt`, `semgrep-gate.json`). Lượt quét ban đầu trên `client`, `server`, `.github` trước khi vá có 4 phát hiện. |
| Semgrep toàn repo | Còn cảnh báo `detect-child-process` tại `scripts/vercel-build.mjs:6` (đã phân loại dương tính giả ở trên). |
| `npm run lint`, `npm run typecheck`, `npm run build` | Đạt (`0` cảnh báo, `0` lỗi). |
| `npm test` | `60` test server (gồm 6 test mới trong `peer-review.test.ts` cho F6–F9) và `7` test client đạt (trên nhánh `lab08/review-and-debug` bổ sung thêm test bug-hunt thành `12` test client). |
| `npm run test:e2e` | `2` ca Chromium đạt (`found-items.spec.ts`, `shelf.spec.ts`). |

Job `security` đã chạy thành công trên bản vá ban đầu của PR #20 ([Lần chạy GitHub Actions](https://github.com/team7-thatlac-fpt/thatlac-fpt/actions/runs/48242619622)), và sẽ chạy lại trên nhánh `sec/peer-review-fixes` khi mở PR. Kết quả thô cục bộ (`semgrep-gate.json`, `semgrep-gate.txt`, `npm-audit.txt`) được đính kèm trong `evidence/` của gói nộp Lab 07.
