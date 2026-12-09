# Lab 08 · Bug Hunt Notes (5-Step Debugging)

> **Ghi chú phạm vi (trung thực):** Đề Lab 08 Part B nhắc tới app mẫu 5 lỗi của giảng viên (`Instructor/demos/bug-hunt/`), nhưng **app mẫu này không có trong thư mục/repo khóa học được cấp**. Do đó phần thực hành với app 5 lỗi của giảng viên **cần làm tay** nếu giảng viên phát tại lớp. Thay vào đó, nhóm áp dụng đầy đủ quy trình **5 bước (Tái hiện → Khoanh vùng → Giả thuyết → Sửa → Test hồi quy)** cho **7 lỗi thật** được phát hiện qua peer review trên các PR #8, #10, #11 và #12 của Thất Lạc FPT.

## Tổng hợp

| Chỉ số | Kết quả thực tế |
|---|---|
| Số lỗi đã săn & sửa | `7 / 7` lỗi thật từ peer review (PR #8, #10, #11, #12) |
| App 5 bug của giảng viên | Không được cung cấp (`cần làm tay` nếu nhận từ giảng viên) |
| Quy trình áp dụng | Viết test đỏ tái hiện trước khi sửa (commit `3aae0e8` và `52205ca`) → sửa tận gốc (`fe7563d` và `b5b2e47`) |
| Thời gian mỗi bug | Ghi nhận `ước tính` theo mốc commit phiên làm việc (không có đồng hồ bấm giờ riêng cho từng lỗi): khoảng 5–12 phút/lỗi từ lúc tái hiện đến khi bộ test xanh |
| Tổng test sau khi sửa | `60` server tests + `12` client tests + `2` Chromium E2E tests đều pass |

---

## Bug 1 – Trang trắng hoàn toàn khi trình duyệt chặn `localStorage` (PR #12)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: Khi mở app trong trình duyệt chặn site storage (`SecurityError` từ `localStorage.getItem`/`setItem`), `#root` có `0` phần tử con và xuất hiện 2 page error `Storage access denied`. Tái hiện bằng test đỏ `client/src/theme.test.ts` (commit `52205ca`) giả lập `localStorage` ném `DOMException(..., 'SecurityError')`. |
| 2. Khoanh vùng | `client/src/theme.ts:8-31` (`useTheme` gọi trực tiếp `localStorage.getItem` trong `useState` initializer và `localStorage.setItem` trong `useEffect`) và `client/index.html:7` (`<script>` đồng bộ đọc `localStorage.getItem('theme')` trước khi React mount). |
| 3. Giả thuyết | **Giả thuyết 1 (thiếu):** "Chỉ bọc `useTheme` là đủ." → **Loại** vì `client/index.html:7` chạy trước bundle React; nếu không bọc `try/catch`, script trong `<head>` vẫn văng `SecurityError`. **Giả thuyết 2 (được chọn):** Cả `client/index.html:7` lẫn `stored`/`remember` trong `theme.ts` đều gọi `localStorage` không có `try/catch`, làm lỗi thoát ra ngoài khi render/mount → **Xác nhận**. |
| 4. Sửa | Commit `b5b2e47`: bọc `try/catch` cho `<script>` ở `client/index.html:7` (fallback `'light'`) và tách helper `stored()` / `remember()` có `try/catch` trong `client/src/theme.ts:8-22` để UI vẫn render sáng mặc định và đổi theme trong bộ nhớ khi storage bị khóa. |
| 5. Hồi quy | Test `client/src/theme.test.ts` (2 ca mới + 1 ca cũ) chuyển từ đỏ (`52205ca`) sang xanh (`b5b2e47`); toàn bộ `12` client tests pass. |

*Thời gian ước tính:* ~8 phút.

---

## Bug 2 – Xóa ảnh trên form tạo mới gửi `{ photo: null }` gây lỗi 400 (PR #10)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: Chọn *Post a found item* → chọn ảnh → bấm *Remove photo* → *Post item* bị API trả `400 "Photo is invalid"`, không đăng được bài. Tái hiện bằng test đỏ trong `client/src/components/FoundItemForm.test.tsx` (commit `52205ca`: tạo mới, chọn file ảnh, bấm `Remove photo`, bấm `Post item` và kiểm tra `onSubmit.mock.calls[0][0].photo` là `undefined`). |
| 2. Khoanh vùng | `client/src/components/FoundItemForm.tsx:175` (nút `Remove photo` gọi `set('photo', null)` bất kể đang tạo mới hay sửa) và `server/src/schemas/found-item.ts` (`createFoundItemSchema` chỉ nhận `photo.optional()`, khác `updateFoundItemSchema` nhận `nullable()` để xóa ảnh đã lưu). |
| 3. Giả thuyết | **Giả thuyết 1 (loại):** "Đổi `createFoundItemSchema` chấp nhận `null` trên server." → Không tối ưu vì tạo mới không có ảnh cũ cần xóa, gửi `null` là dư thừa trong contract tạo mới. **Giả thuyết 2 (được chọn):** Ở chế độ tạo mới (`!isEdit`), bỏ ảnh đã chọn trong form phải đưa `photo` về `undefined` (không gửi field `photo`), còn khi sửa (`isEdit`) mới gửi `null` để yêu cầu server xóa ảnh đang lưu → **Xác nhận**. |
| 4. Sửa | Commit `b5b2e47`, 1 dòng tại `client/src/components/FoundItemForm.tsx:175`: `onClick={() => set('photo', isEdit ? null : undefined)}`. |
| 5. Hồi quy | Cả ca tạo mới (`photo === undefined`) và ca sửa giữ xóa ảnh (`photo === null`) trong `FoundItemForm.test.tsx` đều pass (`52205ca` → `b5b2e47`), `12` client tests xanh. |

*Thời gian ước tính:* ~6 phút.

---

## Bug 3 – Khởi tạo `test.db` trên Windows dừng với `Schema engine error` (PR #8)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: Trên fresh clone Windows + Node `22.16.0`, `npm test -w server` dừng trước khi chạy bất kỳ test nào với `Schema engine error` từ `prisma migrate deploy`. Đồng thời `npm install` in cảnh báo `EBADENGINE` với `jsdom 31` / `undici 8`. |
| 2. Khoanh vùng | `server/tests/global-setup.ts:8-18` (gọi `rmSync` xóa `server/prisma/test.db` rồi chạy `npx prisma migrate deploy` với `DATABASE_URL=file:./test.db`) và `README.md:20` (chỉ ghi `Node.js 22 LTS`). |
| 3. Giả thuyết | **Trường hợp tái hiện/giả thuyết ban đầu lệch với thực tế máy dev:** Trên máy Windows 11 / Node `22.19.0` của nhóm, `npm test -w server` không tự văng `Schema engine error` như máy của Khôi (`22.16.0`), nên nếu chỉ tin vào lần chạy trên máy dev thì dễ kết luận nhầm là lỗi cấu hình máy review. Sau khi đối chiếu bước cô lập trong review PR #8 (cùng `DATABASE_URL=file:./test.db`: khi `test.db` chưa tồn tại thì `migrate deploy` lỗi, khi tạo sẵn file rỗng thì cả 2 migration chạy qua), xác nhận nguyên nhân do `rmSync` xóa hẳn file khiến Prisma Schema Engine không mở được file chưa tồn tại trên một số môi trường Windows/Node. |
| 4. Sửa | Commit `b5b2e47`: giữ `rmSync(database, { force: true })` để xóa sạch DB cũ, ngay sau đó gọi `writeFileSync(database, '')` tạo file SQLite rỗng trước `npx prisma migrate deploy` (`server/tests/global-setup.ts:9-13`), đồng thời cập nhật `README.md:20` yêu cầu tối thiểu `Node.js 22.22.2+`. |
| 5. Hồi quy | `npm test -w server` chạy qua toàn bộ `11` file (`60` tests) và `npm run test:e2e` pass `2/2` ca Chromium trên Windows. (Cần thành viên chạy Node 22.16 kiểm tra chéo lại trên máy đó nếu chưa nâng Node.) |

*Thời gian ước tính:* ~10 phút.

---

## Bug 4 – Hai admin hạ quyền nhau đồng thời khiến hệ thống còn `0` admin (PR #10, F6)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: Hệ thống có đúng 2 admin A và B; gửi đồng thời `PUT /api/admin/users/:id/role` (`A` hạ `B`, `B` hạ `A`) qua `Promise.all` → cả hai trả `200`, số admin còn `0`. Tái hiện bằng test đỏ `server/tests/peer-review.test.ts:14-28` (`3aae0e8`). |
| 2. Khoanh vùng | `server/src/routes/community.ts:145-166` (`adminRouter.put('/users/:id/role')`). |
| 3. Giả thuyết | Middleware `requireAdmin` chỉ đọc role *trước* khi vào handler và route chỉ kiểm tra `id !== req.user.id`, sau đó cập nhật trực tiếp không qua transaction khóa, nên hai request song song đều tưởng mình vẫn là admin tại thời điểm ghi → **Xác nhận**. |
| 4. Sửa | Commit `fe7563d`: bọc trong `prisma.$transaction`, khóa tập admin bằng `tx.user.updateMany({ where: { role: 'admin' }, data: { role: 'admin' } })`, kiểm tra lại `caller.role === 'admin'` bên trong transaction và trả `403` nếu người gọi vừa bị hạ quyền. |
| 5. Hồi quy | `last admin cannot be removed (UC-13)` trong `server/tests/peer-review.test.ts` đổi từ đỏ (`[200, 200]`, `0` admin) sang xanh (`[200, 403]`, `>= 1` admin); ca hạ quyền bình thường khi vẫn còn 1 admin khác vẫn pass. |

*Thời gian ước tính:* ~10 phút.

---

## Bug 5 – 10 request báo cáo song song vượt giới hạn 5 báo cáo mở (PR #10, F7)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: Gửi `Promise.all` 10 request `POST /api/found-items/:id/flags` trên bài chưa có report → cả 10 trả `201`, DB lưu `10` flag mở (giới hạn UC-04 là `5`). Test đỏ `server/tests/peer-review.test.ts:40-51` (`3aae0e8`). |
| 2. Khoanh vùng | `server/src/routes/community.ts:42-60` (`itemExtrasRouter.post('/:id/flags')`). |
| 3. Giả thuyết | **Giả thuyết ban đầu (gây timeout ở CI Linux):** Bọc `UPDATE "FoundItem"` trong `prisma.$transaction` chạy ổn trên Windows nhưng khi chạy 10 request `Promise.all` trên SQLite của GitHub Actions Ubuntu 2-vCPU, các interactive transaction tranh chấp connection pool và write lock SQLite (`5000ms` timeout, lỗi `Unexpected API error`). **Giả thuyết sau điều chỉnh:** Dùng đúng mẫu insert-trước-rồi-đếm (`itemFlag.create` → `count` các flag có `id < flag.id`) như `POST /claims`, không giữ lock dài qua transaction → **Xác nhận**. |
| 4. Sửa | Commit `fe7563d` và bản vá CI `d102c0d` (`server/src/routes/community.ts:49-59`): tạo `itemFlag` trước, đếm số flag mở có `id < flag.id`; nếu `>= 5` thì xóa flag vừa tạo và trả `429`. |
| 5. Hồi quy | `stores at most 5 open reports for 10 parallel requests` xanh với đúng `5×201`, `5×429`, tổng DB `5` flag mở. |

*Thời gian ước tính:* ~8 phút.

---

## Bug 6 – Mã nhận đồ dùng lại được sau `handover → reopen` và có thể double-handover (PR #11, F8)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: `claim (200) → handover(code) (200) → reopen (200) → handover(code) (200)` — mã đã dùng vẫn hợp lệ sau khi mở lại bài; hoặc hai request `handover` song song cùng chạy. Test đỏ `server/tests/peer-review.test.ts:66-81` (`3aae0e8`). |
| 2. Khoanh vùng | `server/src/routes/found-items.ts:294-332` (`foundItemsRouter.post('/:id/handover')`). |
| 3. Giả thuyết | **Giả thuyết đầu tiên sai nếu sửa máy móc:** Nếu *chỉ* thêm `handedOverAt: null` vào query `claimAttempt.findMany` mà không kiểm tra `item.status === 'returned'` trước, thì khi gọi `handover` trên một món đồ đã returned (chưa reopen), toàn bộ claim đã có `handedOverAt != null` nên hàm trả `400` ("does not match") thay vì `409` ("already returned"), làm vỡ regression test cũ trong `handover.test.ts`! **Giả thuyết hoàn chỉnh:** Phải kiểm tra `current.status === 'returned'` trước (trả `409`), sau đó lọc `handedOverAt: null`, rồi đặt `foundItem.updateMany` (`status: 'open'`) và `claimAttempt.update` (`handedOverAt`) trong cùng `prisma.$transaction` → **Xác nhận**. |
| 4. Sửa | Commit `fe7563d` (`server/src/routes/found-items.ts:302-331`). |
| 5. Hồi quy | Cả hai test mới (`400` sau reopen, đúng `1×200` khi gửi 2 handover đồng thời) và `3` test cũ ở `handover.test.ts` đều pass. |

*Thời gian ước tính:* ~12 phút.

---

## Bug 7 – Hơn 20 claim đúng khiến mã hợp lệ đầu tiên bị loại với lỗi 400 (PR #11, F9)

| Bước | Ghi chép chi tiết |
|---|---|
| 1. Tái hiện | Triệu chứng: Sau 21 lượt `POST /claims` trả lời đúng trên cùng 1 món đồ, `POST /handover` với mã đầu tiên trả `400 "does not match"` trong khi mã thứ 21 trả `200`. Test đỏ `server/tests/peer-review.test.ts:83-95` (`3aae0e8`). |
| 2. Khoanh vùng | `server/src/routes/found-items.ts:265-282` (`POST /claims` không giới hạn số mã chưa dùng) và `307-313` (`POST /handover` dùng `take: 20`). |
| 3. Giả thuyết | **Hai hướng sửa cạnh tranh nhau:** Nếu bỏ `take: 20` để quét hết mọi mã lịch sử, kẻ tấn công có thể tạo hàng trăm claim đúng và buộc `handover` chạy `scrypt` tuyến tính rất tốn CPU. Giải pháp đúng gốc hơn là giữ giới hạn kiểm tra `MAX_UNUSED_PICKUP_CODES = 20` ở `handover` và **chặn phát hành quá 20 mã chưa dùng ngay tại `POST /claims`** (trong transaction có khóa `FoundItem`, trả `429` trước khi cấp mã thứ 21) → **Xác nhận**. |
| 4. Sửa | Commit `fe7563d` (`server/src/routes/found-items.ts:26, 267-282, 311`). |
| 5. Hồi quy | Test `never hands out a code it will not honour` chứng minh 20 claim đầu cấp mã `200`, 6 claim tiếp theo trả `429`, và mã đầu tiên vẫn bàn giao thành công `200`. |

*Thời gian ước tính:* ~10 phút.

---

## Ghi chú về các trường hợp giả thuyết ban đầu sai

1. **Bug 3 (`global-setup.ts`):** Môi trường dev (Windows 11 / Node `22.19.0`) không tái hiện được `Schema engine error`, nên ban đầu dễ nghi do máy reviewer khác cấu hình; nhờ đọc kỹ dữ kiện cô lập trên Node `22.16.0` (tạo sẵn file rỗng thì pass) mới xác nhận `rmSync` xóa file làm Prisma Schema Engine lỗi ở một số phiên bản Node/Windows.
2. **Bug 5 (`POST /flags` trên Ubuntu CI):** Bọc `UPDATE "FoundItem"` trong `prisma.$transaction` pass trên Windows nhưng gây timeout `5000ms` và `Unexpected API error` trên runner Ubuntu 2-vCPU của GitHub Actions khi 10 request mở transaction cùng lúc trên SQLite; đổi sang mẫu `create` trước rồi đếm `id < flag.id` mới pass ổn định trên cả Windows lẫn Linux CI.
3. **Bug 6 (`handover` sau `reopen`):** Ý định ban đầu chỉ thêm `handedOverAt: null` vào điều kiện tìm mã sẽ vô tình biến phản hồi `409` ("This item has already been returned") thành `400` ("does not match"), nên phải thêm bước kiểm tra `status === 'returned'` trước khi tìm mã chưa dùng.
