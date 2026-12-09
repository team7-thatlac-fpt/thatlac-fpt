# Lab 06 · MVP Thất Lạc FPT

Màn hình trọng tâm là Found items. Sinh viên có thể tìm món đồ theo tên, mô tả hoặc nơi nhặt, lọc theo danh mục và mở bước xác minh để nhận đồ.

## Hai phương án giao diện

| Phương án | Khi dùng | Minh chứng |
|---|---|---|
| A · Danh sách | Dùng mặc định để quét nhanh vị trí nhặt, trạng thái và điểm nhận | [Bản desktop](lab06-evidence/shelf-list.png) |
| B · Thẻ (cards) | Phù hợp khi cần nhìn ảnh hoặc biểu tượng để phân biệt món đồ | [Bản desktop](lab06-evidence/shelf-cards.png) |

Hai phương án được dựng cục bộ bằng Codex với React, TypeScript và CSS của repo (chưa dùng v0/Bolt/Lovable). Bản tích hợp giữ cả hai lựa chọn, giữ router và state hiện có, gọi API Express thật và dùng SQLite. Màn hình có nhãn `<label>` nhìn thấy cho tìm kiếm và bộ lọc, nhóm lựa chọn layout với `aria-pressed`, thông báo số kết quả (`role="status"`), focus `:focus-visible` `3px`, xử lý đầy đủ `loading` / `error` / `empty` và tên liên kết chi tiết theo món đồ. Token nằm trong `client/src/styles/tokens.css`; `CLAUDE.md` đã bổ sung mục `## UI rules`.

## Ma trận vote theo tiêu chí PRD (khung chấm đề xuất)

Bảng dưới đây đối chiếu hai phương án theo đúng 4 tiêu chí từ PRD trong hướng dẫn Lab 06 (thang 1–3 mỗi tiêu chí). **Lưu ý:** cột điểm là đánh giá kỹ thuật đề xuất; **việc bỏ phiếu thực tế của các thành viên trong nhóm cần làm tay**.

| Tiêu chí (từ PRD US-02, US-03) | Phương án A (Danh sách) | Phương án B (Thẻ) | Kết hợp giữ cả hai |
|---|---|---|---|
| Hoàn thành luồng chính (tìm → claim) với ít thao tác nhất | 3 | 2 | 3 (mặc định A, cho phép chuyển B) |
| Thông tin quan trọng nhìn thấy ngay (tiêu đề, nơi nhặt, điểm nhận, trạng thái) | 3 | 2 | 3 |
| Dùng tốt trên điện thoại `375 px` (không cuộn ngang, nút không bị che) | 3 | 2 | 3 |
| Dễ ghép vào code hiện có (giữ `FoundItemCard`, `SearchBar`, không kéo thư viện mới) | 3 | 3 | 3 |
| **Tổng (tham khảo, max 12)** | **12** | **9** | **12** |

**Lý do chọn:** chọn **Phương án A (Danh sách)** làm mặc định vì quét được nhiều món hơn trên màn hình nhỏ và hiện đủ nơi nhặt/điểm nhận ngay tại mỗi dòng (phục vụ PRD US-02/US-03), đồng thời giữ nút chuyển **Cards** (Phương án B) khi sinh viên muốn xem ảnh lớn hơn.

## Kiểm tra lại 375 px / bàn phím / Lighthouse & UI rules

Kiểm tra thực tế ngày 09/12/2026 trên `http://localhost:5275/#found` với dữ liệu mẫu tiếng Việt qua API local + SQLite:

| Hạng mục | Kết quả đo thật | Bằng chứng |
|---|---|---|
| Chiều rộng `375 px` (`375×812`) | `scrollWidth = 375`, `clientWidth = 375` (không có thanh cuộn ngang). Ghi nhận UX nhỏ: thanh nav cuộn ngang ở `375 px` và nút theme nổi đôi lúc chạm nhẹ góc phải nút `+ Post a found item`. | [Ảnh 375 px](lab06-evidence/shelf-mobile.png) |
| Điều hướng bằng bàn phím | Đi qua `34` điểm dừng `Tab` liên tiếp (nav, search, category, `Show returned items`, `Sort`, `List`/`Cards`, `+ Post a found item`, `Claim`, `Details`, theme toggle), tất cả đều hiện viền `outline: 3px solid` (`--shelf-accent`). | `e2e/shelf.spec.ts` |
| Nhãn `<label>` & ảnh `alt` | Mọi input trong `ShelfControls` và `SearchBar` đều có `<label>` hiển thị (`visibleLabel: true`). Ảnh món đồ dùng `alt="Photo of <title>"`; icon danh mục trang trí đặt `aria-hidden="true"`. | Rà soát `FoundItemCard.tsx`, `SearchBar.tsx`, `ShelfControls.tsx` |
| Lighthouse `12.8.2` | **Accessibility 100/100**, **Best Practices 100/100** trên `#found` với 3 bản ghi tiếng Việt từ API local. | [Báo cáo Lighthouse](lab06-evidence/lighthouse-a11y.png) |
| Rà soát `UI rules` trong `client/src/` | `shelf.css`, `ShelfControls.tsx`, `FoundItemsPage.tsx` có `0` hex code, đủ 3 trạng thái `loading` / `error` / `empty`. Ghi chú minh bạch: các file CSS cũ trước Lab 06 (`App.css`, `auth.css`, `theme.css`, `v4.css`, `v5.css`) còn hex code legacy; `ClaimPanel.tsx` / `HandoverPanel.tsx` dùng `aria-label` + `placeholder`. | `CLAUDE.md` (`## UI rules`) |

## Checklist PR (mẫu cho PR `feat/ui-found-items`)

- [x] Works at `375 px` (`scrollWidth === 375`), no horizontal scroll
- [x] Main controls reachable with keyboard (`Tab`), `3px` solid focus outline visible
- [x] Search, category, sort and filter inputs have visible `<label>` elements
- [x] Lighthouse Accessibility: `100/100` (≥ 90)
- [x] Content images have descriptive `alt` text
- [x] E2E tests green (`found-items.spec.ts`, `shelf.spec.ts`)
- [x] No server files modified (`git diff --stat lab/05-agent..feat/ui-found-items -- server/` empty)

## Kịch bản demo 3 phút

1. **0:00–0:20 · Người dùng và vấn đề:** Sinh viên FPT hiện phải lướt trôi tin trên Facebook/Zalo khi mất đồ, dễ lộ thông tin cá nhân hoặc bị nhận nhầm.
2. **0:20–2:30 · Luồng chính live:** Đăng một món đồ với tư cách **Member** (có câu hỏi bí mật), đổi sang **Guest**, tìm theo từ khóa tiếng Việt không dấu (`vi da`) và lọc danh mục, trả lời câu hỏi để nhận mã lấy đồ + liên hệ; quay lại tài khoản người đăng để nhập mã nhận đồ và xác nhận trạng thái **Returned**.
3. **2:30–3:00 · Tiếp theo:** Rà soát bảo mật, sửa lỗi đồng thời và hoàn thiện quy trình review trước khi đóng gói phát hành.

## Đề xuất luân phiên vai trò (sau Session 6 · cần nhóm xác nhận)

Bảng dưới đây là **đề xuất** luân phiên theo hướng dẫn Lab 06 để mọi thành viên trải nghiệm một vai trò mới (các vai trò thực tế và MSSV còn trống trong `docs/problem-statement.md` **cần nhóm chốt và cập nhật trực tiếp vào `README.md`** cùng 3–5 dòng bàn giao giữa vai cũ và vai mới):

| Thành viên (GitHub / Tên) | Vai trò đề xuất (S1–S5) | Vai trò đề xuất (S6–S10) | Việc bàn giao cần làm tay |
|---|---|---|---|
| Nguyễn Hữu Triết (`DE180336`) | Tech lead (team lead) | Reviewer / QA phối hợp | Bàn giao lệnh chạy DB/Vercel, luồng PR xếp chồng |
| Đạt (`datmnt-dev`) | Product/Spec / UI integration | Security & DevOps lead | Bàn giao PRD, tiêu chí UX, token CSS |
| Khôi (`NgyenKhoi`) | Reviewer / QA | Tech lead | Bàn giao checklist review, kịch bản test Windows |
| Thành viên thứ 4 (`mingsensei`) | Security & DevOps / QA | Product/Spec owner | Bàn giao cấu hình CI, quản lý `mvp-feedback` issues |

## Hạng mục cần người thật làm tay (không giả lập)

- **App generator & bỏ phiếu nhóm:** Đề yêu cầu thử 2 phương án bằng v0, Bolt hoặc Lovable và cả nhóm tự bỏ phiếu chọn; hiện tại 2 phương án đã được dựng cục bộ bằng Codex, cần cả nhóm chốt phiếu nếu giảng viên yêu cầu bằng chứng generator/vote.
- **Demo 3 phút trên lớp & GitHub issues `mvp-feedback`:** Cần trình bày trực tiếp trước lớp, ghi nguyên văn góp ý của nhóm bạn/giảng viên và Product Owner tạo issue thật có nhãn `mvp-feedback`.
- **Đổi vai thật trong `README.md`:** Cần cả nhóm thống nhất danh sách cuối cùng rồi mới ghi bảng vai trò chính thức vào `README.md` và `docs/problem-statement.md`.
