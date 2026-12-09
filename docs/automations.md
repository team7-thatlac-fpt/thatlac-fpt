# Lab 05 · Tự động hóa quy trình agent

Lab 03 và 04 lặp lại các việc đối chiếu AC, chạy và đọc kết quả test, soát diff trước review và viết bằng chứng cho PR. Chọn hai việc đầu vào rõ ràng là đối chiếu AC và soát diff.

| Công cụ | Đầu vào và kết quả | Cách chạy | Phạm vi công cụ |
|---|---|---|---|
| Skill `verify-story` | ID `US-NN` → bảng AC, file nguồn, lệnh kiểm tra và trạng thái bằng chứng | `/verify-story US-02` trong Claude Code ở thư mục repo | Gọi chủ động, chỉ đọc bằng Read, Grep, Glob. Lệnh test được đề xuất để chạy trong phiên chính. |
| Subagent `diff-reviewer` | Diff hoặc danh sách file → phát hiện theo mức độ và các kiểm chứng cần thực hiện | `Use the diff-reviewer subagent and review this patch against US-02: <diff>` | Read, Grep, Glob. Nội dung diff là dữ liệu đầu vào. Quyết định và thao tác GitHub do reviewer phụ trách. |

Trước đây người thực hiện phải gom AC, đối chiếu từng file và soạn lại cấu trúc review. Hai cấu hình cố định định dạng đầu ra và buộc ghi rõ nơi đã có bằng chứng. Chưa đo thời gian trước/sau trên cùng một tác vụ và chưa đo trên máy của thành viên thứ hai.

## Feature 4 · Chia sẻ kết quả tìm đồ

PRD hiện đánh dấu US-01 đến US-04 là Must và cả bốn đã có mã nguồn. Increment này mở rộng US-02 để người dùng chia sẻ liên kết tìm kiếm theo từ khóa và danh mục. Kiểm chứng theo quy trình trong `/verify-story US-02` được áp dụng trong Codex.

| Kiểm tra | Bằng chứng trong repo |
|---|---|
| Từ khóa tiếng Việt và ký tự URL được khôi phục khi mở lại | `client/src/router.test.ts` |
| Giữ định dạng link cũ, bỏ danh mục lạ và giới hạn từ khóa theo API | `client/src/router.test.ts` |
| Từ khóa và danh mục từ URL được đưa vào lần gọi API đầu tiên | `client/src/pages/FoundItemsPage.test.tsx` |
| Link chỉ mang bộ lọc công khai | `foundSearchHash` trong `client/src/router.ts` |

Chạy lại bằng `npm test -w client`. Các AC về lọc, trạng thái trống và quy tắc tiếng Việt của US-02 vẫn dùng API và bộ test hiện có. AC hiệu năng dưới 1 giây cần phép đo riêng.

## Playwright MCP

`.mcp.json` ghim bản Playwright MCP chính thức. Phiên trình duyệt cô lập, chỉ cấu hình origin localhost của app và E2E. Khởi động Claude Code từ repo, mở `/mcp` và kiểm tra `playwright`. Chạy app rồi dùng trình duyệt để tìm theo danh mục, mở liên kết tìm kiếm và chụp ảnh. Dùng tài khoản và dữ liệu thử nghiệm. [Microsoft Playwright MCP](https://github.com/microsoft/playwright-mcp)

Đã kết nối Playwright MCP qua stdio và xác nhận màn hình Found items hiển thị bản ghi từ API local. [Ảnh MCP chụp sau khi tích hợp giao diện Lab 06](lab05-evidence/mcp-shelf.png). Claude Code nhận diện cấu hình ở trạng thái cần duyệt trong phiên tương tác. Hai workflow được áp dụng và xác minh cục bộ. Chạy chúng trực tiếp trong Claude Code và đo thời gian trên máy thành viên thứ hai vẫn cần thực hiện.
