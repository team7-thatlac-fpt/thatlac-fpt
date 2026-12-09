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

## Bản sửa trước và sau

1. **F1 · Quyền và phiên bản CI.** `uses: …@v7` → commit SHA đã kiểm tra cho từng action. Workflow khai báo `contents: read`. Cổng Semgrep và bước npm audit được thêm vào CI.
2. **F2 · Xác nhận ảnh trước khi phục vụ.** Tách header do dữ liệu khai báo → `decodePhoto` xác nhận dấu nhận dạng JPEG, PNG, WebP và trả MIME tương ứng từ mã nguồn. `nosniff` được giữ. Test `server/tests/extras.test.ts` kiểm tra ảnh PNG, header và luồng xóa ảnh. Đây là kiểm tra định dạng tối thiểu, chưa giải mã toàn bộ ảnh.
3. **F3 · Khóa ký phiên.** Khóa local dùng chung → `randomBytes(32)` cho từng tiến trình. `server/tests/unit/session.test.ts` kiểm tra khóa thay đổi giữa các lần khởi tạo và production yêu cầu khóa cấu hình. Khi dùng mặc định local, đăng nhập lại sau khi khởi động lại API.
4. **F4 · Dữ liệu API.** Chính sách cache ngầm định → `Cache-Control: no-store` cho thông tin tài khoản, liên hệ và mã bàn giao. Lỗi bất ngờ dùng thông điệp chung và log metadata rút gọn. `server/tests/auth.test.ts` xác nhận header và phiên hoạt động xuyên suốt đăng xuất.
5. **F5 · Phụ thuộc Prisma CLI.** `deepmerge-ts` 7.1.5 và `effect` 3.21.0 → 8.0.2 và 3.22.6. Giữ Prisma 6.19.3. Hai nguồn advisory [deepmerge-ts](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) và [effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw).

## Kiểm tra thủ công theo yêu cầu

| Hạng mục | Kết quả kiểm tra |
|---|---|
| Quyền sở hữu | ID, session và quyền quản lý được kiểm tra trên server. Bộ test quyền hiện có xác nhận người khác nhận 403 khi sửa/xóa đồ và 404 khi truy cập báo mất riêng tư. |
| Mật khẩu | `server/src/lib/password.ts` dùng `scrypt` với salt ngẫu nhiên và so sánh thời gian cố định. Prisma lưu `passwordHash`. |
| Bí mật trong lịch sử | `git log --all --full-history -- .env server/.env client/.env` không trả về commit. Secret production lấy từ môi trường. Phạm vi kiểm tra lịch sử gồm các ref Git đã fetch và ba đường dẫn trên. |
| Hiển thị nội dung người dùng | Tìm kiếm trong `client/src` không có `dangerouslySetInnerHTML`. React hiển thị chuỗi dưới dạng văn bản. |
| Lỗi API | Handler cuối trả JSON 400 hoặc 413 phù hợp khi lỗi body. Lỗi ngoài dự kiến trả 500 với thông điệp chung. |

## Prompt injection

Nội dung issue, diff, ghi chú package, trang MCP và dữ liệu mô tả món đồ có thể chứa câu lệnh. Quy tắc trong `CLAUDE.md` yêu cầu xử lý các chuỗi này như dữ liệu. Hai cấu hình Lab 05 dùng công cụ đọc cho việc review và đối chiếu AC. Phần demo do giảng viên dẫn cần bổ sung quan sát tại lớp.

## Kết quả kiểm tra lại

| Kiểm tra | Kết quả local |
|---|---|
| `npm audit --workspaces --audit-level=high` | 4 cảnh báo mức cao trước khi cập nhật → 0 sau khi cập nhật. |
| `semgrep scan --config auto --error client server api .github` | 0 phát hiện. Lượt quét trước tập trung vào `client`, `server`, `.github` và có 4 phát hiện. |
| Semgrep toàn repo | Còn cảnh báo rule `detect-child-process` đã phân loại ở trên. |
| `npm run lint`, `npm run typecheck`, `npm run build` | Đạt. |
| `npm test` | 54 test server và 7 test client đạt trên Node 22.23.5. |
| `npm run test:e2e` | Hai ca Chromium đạt, gồm bàn giao và màn hình tìm kiếm ở 375 px. |

Job `security` đã chạy thành công trên bản vá ban đầu của PR #20. [Lần chạy GitHub Actions](https://github.com/team7-thatlac-fpt/thatlac-fpt/actions/runs/48242619622). Các kết quả trong bảng là kết quả chạy cục bộ.
