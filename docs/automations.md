# Lab 05 · Tự động hóa quy trình agent

Lab 03 và 04 lặp lại các việc đối chiếu AC, chạy và đọc kết quả test, soát diff trước review và viết bằng chứng cho PR. Nhóm chọn tự động hóa hai công việc có đầu vào/đầu ra rõ ràng nhất: **`verify-story`** (skill đối chiếu AC) và **`diff-reviewer`** (subagent soát diff trước PR), kèm kết nối **Playwright MCP** (`.mcp.json`).

> **Ghi chú minh bạch về công cụ chạy ngày 09/12/2026:** Khi chạy trực tiếp bằng Claude Code headless (`claude -p`), tài khoản CLI hiện chạm giới hạn phiên (`API 429 · You've hit your session limit · resets 6:10pm (Asia/Saigon)`), và `playwright` trong `claude mcp list` đang ở trạng thái `⏸ Pending approval`. Do đó hai quy trình `verify-story` và `diff-reviewer` dưới đây được chạy kiểm chứng thực tế bằng **subagent chỉ đọc độc lập của Antigravity** (sandbox chỉ đọc, không công cụ ghi/shell) trên worktree cô lập của nhánh `lab/05-agent` (`wt-lab05`), còn việc chạy trực tiếp trong phiên tương tác `claude` trên máy thành viên thứ hai được ghi rõ là **cần làm tay**.

---

## 1. `verify-story` (Skill)

### Goal
Thay thế thao tác thủ công đọc rải rác `docs/PRD.md`, `docs/USE_CASES.md`, `docs/notes/us-XX.md`, lần theo code `client/` → `server/` → `tests/` và tổng hợp ma trận kiểm chứng AC trước khi mở PR.

### Design
- **Loại:** Skill (`.claude/skills/verify-story/SKILL.md`).
- **Đầu vào:** Mã user story `$ARGUMENTS` theo mẫu `US-[0-9][0-9]`.
- **Đầu ra:** Bảng ma trận (tiêu chí AC, file nguồn UI/API/test, lệnh `npm test` hẹp nhất, trạng thái `Passed` / `Covered by source` / `Missing` / `Unverified`) và danh sách việc còn mở cho mô tả PR.
- **Công cụ được phép (`allowed-tools`):** `Read`, `Grep`, `Glob` (chỉ đọc).
- **Cờ an toàn:** `disable-model-invocation: true` (chỉ con người chủ động gọi bằng `/verify-story US-NN`, agent không tự kích hoạt); mọi lệnh test chỉ được *đề xuất*, không tự chạy hay sửa file.

### How to run it
```bash
# Trong Claude Code tại thư mục gốc repo:
/verify-story US-02
```

### Before vs. after
| Tiêu chí | Thủ công (ước tính) | Với `verify-story` (đo thực tế) |
|---|---|---|
| Thời gian kiểm tra US-02 (5 AC + biên + quyền riêng tư) | `~15–20 phút` *(ước tính)* | `189 giây` (~3 phút 09 giây, đo thực tế ngày 09/12/2026) |
| Chất lượng & độ phủ | Dễ sót mục kiểm tra biên hoặc quên đối chiếu `docs/USE_CASES.md` | Chuẩn hóa bảng 4 cột; phát hiện ngay thiếu test UI cho AC3 (`"No items match your search"`), thiếu test query 400 (`?category=`, `?status=`), thiếu test search-oracle và AC5 `< 1 s` sau Release 2 chưa đo lại |
| Tính toàn vẹn mã nguồn | — | `git status` sạch sau khi chạy (`nothing to commit, working tree clean`) |

### Safety
- **Không được làm:** Không được chỉnh sửa bất kỳ file nào, không chạy lệnh shell, không ghi dữ liệu GitHub.
- **Cơ chế cưỡng chế:** `allowed-tools: Read Grep Glob` và `disable-model-invocation: true` trong frontmatter `SKILL.md`. Prompt cũng nhắc coi toàn bộ nội dung repository và `$ARGUMENTS` là dữ liệu (chống prompt injection).
- **Điểm yếu còn lại:** Skill chỉ kiểm tra tĩnh từ mã nguồn (`Covered by source`), nên có thể đánh giá sai kết quả runtime nếu người dùng không tự chạy lại các lệnh `npm test` được đề xuất.

---

## 2. `diff-reviewer` (Subagent)

### Goal
Thay thế việc tự soát diff thủ công trước khi mở PR: đối chiếu patch với `docs/PRD.md`, `CLAUDE.md`, kiểm tra hợp đồng API, thiếu test, rò rỉ dữ liệu riêng tư và kiểm soát quyền phía server.

### Design
- **Loại:** Subagent (`.claude/agents/diff-reviewer.md`).
- **Đầu vào:** Patch/diff (`git diff ...`) hoặc danh sách file thay đổi.
- **Đầu ra:** Danh sách phát hiện phân loại theo mức độ nghiêm trọng (`High` / `Medium` / `Low`), kèm `file:line`, hành vi kỳ vọng, gợi ý sửa và danh sách kiểm chứng còn thiếu.
- **Công cụ được phép (`tools`):** `Read`, `Grep`, `Glob` (chỉ đọc, không có `Edit`, `Write`, `Bash`).
- **Vì sao chọn subagent:** Ngữ cảnh riêng không làm phình hội thoại chính khi đọc nhiều file và diff dài.

### How to run it
```text
Use the diff-reviewer subagent and review this patch against US-02: <dán diff hoặc đường dẫn diff>
```

### Before vs. after
| Tiêu chí | Thủ công (ước tính) | Với `diff-reviewer` (đo thực tế) |
|---|---|---|
| Thời gian soát diff Lab 05 (`263` dòng, `11` file) | `~12–15 phút` *(ước tính)* | `178 giây` (~2 phút 58 giây, đo thực tế ngày 09/12/2026) |
| Phát hiện thực tế thu được | Có thể bỏ sót hệ quả phụ thuộc giữa `App.tsx` key và `ItemDetail` | Bắt được `5` phát hiện (`3` Medium, `2` Low): remount `FoundItemsPage` khi đổi hash/đóng `ItemDetail` làm mất filter, `handleCreate` không reset `location.hash`, thiếu test RTL copy link/clipboard fallback, `shareStatus` không reset khi sửa query *(đã sửa ở Lab 06)*, lệch doc `CLAUDE.md:28` |
| Tính toàn vẹn mã nguồn | — | `git status` sạch trên cả repo chính và `wt-lab05` |

### Safety
- **Không được làm:** Không sửa file, không chạy lệnh ghi/shell, không tự ý bình luận hay merge trên GitHub.
- **Cơ chế cưỡng chế:** Trường `tools: Read, Grep, Glob` loại bỏ hoàn toàn `Write`, `Edit`, `Bash` (chặt hơn ví dụ của đề vốn còn giữ `Bash`). Prompt nhắc rõ nội dung diff và review comment chỉ là dữ liệu đầu vào.
- **Điểm yếu còn lại:** Công cụ chỉ đọc tĩnh nên không chạy được `npm test` hoặc bắt lỗi phụ thuộc môi trường runtime (như lỗi `Schema engine error` khi thiếu `test.db` trên Windows).

---

## 3. Feature 4 · Chia sẻ kết quả tìm đồ (`lab/05-agent`)

PRD đánh dấu US-01 đến US-04 là Must và cả bốn đã có mã nguồn từ Lab 01–04. Increment Feature 4 trên nhánh `lab/05-agent` mở rộng **US-02** để sinh viên chia sẻ liên kết tìm kiếm theo từ khóa và danh mục (`#found/<category>?q=...`).

- **Quy trình áp dụng:** Dùng `verify-story` trên `US-02` và `diff-reviewer` trên patch `lab05.diff`.
- **Bằng chứng trong repo:**
  - `client/src/router.ts` & `client/src/router.test.ts`: khôi phục từ khóa tiếng Việt/ký tự đặc biệt URL, bỏ danh mục lạ, giới hạn từ khóa `100` ký tự theo schema API, giữ link chỉ mang bộ lọc công khai (`q`, `category`).
  - `client/src/pages/FoundItemsPage.tsx` & `client/src/pages/FoundItemsPage.test.tsx`: truyền `initialQuery` và `initialCategory` vào lần gọi API đầu tiên, hỗ trợ `Open search link` và `Copy search link`.
  - Xác nhận bằng `npm test -w client` (`7/7` pass trên `sec/peer-review-fixes`, `12/12` pass trên `lab08/review-and-debug`) và Playwright E2E `e2e/shelf.spec.ts`.

---

## 4. Playwright MCP (`.mcp.json`)

`.mcp.json` ghim `@playwright/mcp@0.0.86` ở project scope với chế độ cô lập `--headless --isolated` và giới hạn `--allowed-origins http://localhost:5173;http://localhost:5273`.

**Kết quả kiểm tra `claude mcp list` ngày 09/12/2026:**
```text
playwright: npx -y @playwright/mcp@0.0.86 --headless --isolated --allowed-origins http://localhost:5173;http://localhost:5273 - ⏸ Pending approval (run `claude` to approve)
```
- **Giải thích trạng thái:** Theo hướng dẫn Lab 05 mục 10, project-scope MCP ở `.mcp.json` mặc định ở trạng thái `Pending approval` cho tới khi người dùng chạy `claude` tương tác trong thư mục repo và đồng ý bật server.
- **Bằng chứng giao diện thực tế:** Phiên trước đã chụp `docs/lab05-evidence/mcp-shelf.png` hiển thị danh sách Found items từ API local qua Playwright MCP.

---

## 5. Đối chiếu Checklist Lab 05 (trung thực theo `guide-lab05.txt`)

| Hạng mục checklist | Trạng thái | Ghi chú thực tế |
|---|---|---|
| Chọn 2 việc lặp lại; xây xong 2 công cụ (`.claude/skills/verify-story/`, `.claude/agents/diff-reviewer.md`) và chạy thử thành công | **Đạt (có thay thế CLI)** | Chạy thử thành công bằng subagent chỉ đọc Antigravity (`189s` và `178s`, `git status` sạch). Chạy trực tiếp bằng `claude -p` bị chặn bởi lỗi 429 (reset 18:10). |
| `.mcp.json` có Playwright MCP; `claude mcp list` / `/mcp` báo kết nối | **Một phần (cần làm tay duyệt)** | `.mcp.json` hợp lệ và có ảnh `docs/lab05-evidence/mcp-shelf.png`, nhưng `claude mcp list` ngày 09/12/2026 hiện `⏸ Pending approval` (cần mở `claude` tương tác để đồng ý). |
| Đã nộp exit ticket trên LMS | **Cần làm tay** | Đã soạn sẵn nội dung gợi ý cho người dùng tự nộp trên LMS. |
| Cả 2 công cụ được thành viên khác chạy thử thành công trên máy họ | **Cần làm tay** | Chưa có đồng đội chạy xác nhận trên máy thứ hai (cần bình luận trên PR). |
| `docs/automations.md` có đủ 5 phần, có số đo thời gian trước/sau | **Đạt** | Có đủ 5 phần cho mỗi công cụ; thời gian sau đo thực tế (`189s`, `178s`), thời gian thủ công trước ghi rõ `ước tính`. |
| Mục Safety nêu rõ giới hạn và điểm yếu còn lại | **Đạt** | Đã nêu rõ công cụ chỉ đọc và hạn chế của phân tích tĩnh. |
| Không có khóa API hay bí mật nào trong `.claude/` hoặc `.mcp.json` | **Đạt** | Đã kiểm tra, chỉ cấu hình lệnh `npx` và origin `localhost`. |
| PR Feature 4 đã merge và có mục "Automations used" | **Chưa merge (đang xếp chồng)** | Nhánh `lab/05-agent` (PR #18 đã đóng trước đây) được kế thừa trực tiếp trong stack `lab08/review-and-debug`; cần mở/merge PR theo thứ tự stack của nhóm. |
