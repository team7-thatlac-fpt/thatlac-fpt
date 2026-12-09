# Lab 06 · MVP Thất Lạc FPT

Màn hình trọng tâm là Found items. Sinh viên có thể tìm món đồ theo tên, mô tả hoặc nơi nhặt, lọc theo danh mục và mở bước xác minh để nhận đồ.

## Hai phương án giao diện

| Phương án | Khi dùng | Minh chứng |
|---|---|---|
| Danh sách | Dùng mặc định để quét nhanh vị trí nhặt, trạng thái và điểm nhận | [Bản desktop](lab06-evidence/shelf-list.png) |
| Thẻ | Phù hợp khi cần nhìn ảnh hoặc biểu tượng để phân biệt món đồ | [Bản desktop](lab06-evidence/shelf-cards.png) |

Hai phương án được dựng bằng Codex với React, TypeScript và CSS của repo. Bản tích hợp giữ cả hai lựa chọn, giữ router và state hiện có, gọi API Express thật và dùng SQLite. Màn hình có nhãn nhìn thấy cho tìm kiếm và bộ lọc, nhóm lựa chọn layout với `aria-pressed`, thông báo số kết quả, focus dễ nhận ra và tên liên kết chi tiết theo món đồ. Token nằm trong `client/src/styles/tokens.css`.

## Kiểm tra và demo

- Playwright thực hiện đăng ký, đăng đồ, đăng xuất, tìm và nhận đồ, rồi xác nhận bàn giao và xóa bản ghi.
- Test bổ sung kiểm tra hai layout, link chia sẻ từ khóa và danh mục, điều hướng bằng Tab và chiều rộng 375 px. [Ảnh 375 px](lab06-evidence/shelf-mobile.png)
- Ảnh món đồ có `alt` lấy từ tên vật phẩm. Icon trang trí của danh mục được tách khỏi tên truy cập.
- Lighthouse 12.8.2 trên Found items với một món đồ từ API local đạt 100/100 accessibility. Lượt đầu đạt 94/100, sau đó đã chỉnh độ tương phản của nhãn tài khoản và thứ tự heading của kết quả.

Kịch bản demo ba phút. Giới thiệu ngắn nhu cầu tìm đồ trong campus. Đăng một món đồ với tư cách Member, đổi sang Guest, tìm theo từ khóa tiếng Việt và trả lời câu hỏi xác minh. Dùng mã nhận đồ với tài khoản đăng đồ, rồi kiểm tra trạng thái Returned.

## Hạng mục cần nhóm xác nhận

- Đề yêu cầu dùng v0, Bolt hoặc Lovable và bỏ phiếu chọn phương án. Hai bản ở đây được dựng và kiểm tra cục bộ bằng Codex, danh sách là lựa chọn của lần triển khai này.
- Demo trước lớp và phản hồi của nhóm khác hoặc giảng viên cần được ghi nhận thực tế. Khi có phản hồi, Product Owner tạo issue trong GitHub và gắn `mvp-feedback`.
- Nhóm cần thống nhất vai trò xoay vòng sau Session 6 trước khi cập nhật bảng vai trò trong README.
