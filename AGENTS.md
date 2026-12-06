# AGENTS.md — Hướng dẫn cho Coding Agent (WAVE Hub)

Tài liệu này định nghĩa các quy tắc bắt buộc, giới hạn phạm vi, coding conventions và quy trình thực thi cho mọi Coding Agent khi làm việc trên dự án **WAVE Hub**.

---

## 1. Tài liệu nguồn sự thật (Source of Truth)

Trước khi thực hiện bất kỳ phase nào, Coding Agent **bắt buộc** đọc đầy đủ:

1. `AGENTS.md` — Quy tắc, coding conventions và quy trình làm việc (file này).
2. `PLAN.md` — Thiết kế kiến trúc hệ thống, database, API routes, cấu trúc thư mục.
3. `todo.md` — Nguồn quản lý yêu cầu, business rules, checklist và tiến độ chính của dự án *(lưu ý: các prompt template có thể gọi file này là `todolist.md`; không tạo thêm file checklist trùng lặp)*.
4. `README.md` — Tổng quan dự án, tech stack và biến môi trường.

Nếu có xung đột về yêu cầu nghiệp vụ hoặc phạm vi, **`todo.md` là nguồn ưu tiên cao nhất**.

---

## 2. Nguyên tắc cốt lõi (Golden Rules)

- **Keep it simple:** Ưu tiên giải pháp đơn giản, dễ đọc, dễ bảo trì, ít tầng trừu tượng nhất có thể.
- **Không overengineering:** Không thêm Repository Pattern, CQRS, Event Bus, Redis, Microservices hay thư viện bên ngoài khi Next.js + Prisma + PostgreSQL đã giải quyết gọn gàng.
- **Chỉ làm đúng phạm vi phase hiện tại:** Không tự ý triển khai trước các phase sau, không tự động chuyển sang phase tiếp theo.
- **Không thêm tính năng ngoài MVP:** Tuyệt đối không cài đặt hoặc thêm code cho bất kỳ hạng mục nào thuộc danh sách Out of Scope bên dưới.
- **Không hardcode business data:** Không hardcode danh sách sự kiện, câu hỏi form hay thông tin admin trong source code.
- **Không thêm dependencies thừa:** Chỉ sử dụng đúng tech stack đã chốt trong `todo.md` và `PLAN.md`.

### Danh sách Out of Scope (Cấm triển khai trong MVP v1.0)

- Email Service, Resend, Email Verification, Forgot Password via Email
- Image Storage, Upload Image, Supabase, Cloudinary, Google Drive Integration *(field `banner_url` chỉ là URL dạng text tùy chọn; ảnh tĩnh thương hiệu đặt trong `/public`)*
- Runner Authentication, OAuth, OTP, MFA, Advanced Role Management (RBAC)
- QR Code Check-in, Waitlist, Payment, Face Recognition, Strava Integration
- Microservices

---

## 3. Tech Stack cố định

- **Framework:** Next.js App Router + Route Handlers (full-stack monolith)
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS + shadcn/ui (+ Framer Motion chỉ khi thật sự cần thiết và giữ tối giản)
- **Database & ORM:** PostgreSQL (Neon) + Prisma ORM (`DATABASE_URL` pooled + `DIRECT_URL` direct)
- **Auth:** Auth.js (Credentials Provider) + bcrypt (`bcryptjs`) hoặc Argon2id
- **Validation:** Zod
- **Excel Export:** ExcelJS
- **Deployment:** Vercel

---

## 4. Business Rules & Data Invariants (Không được vi phạm)

Mọi thay đổi code phải bảo toàn tuyệt đối 23 business rules từ `todo.md`:

1. Runner đăng ký **không cần tài khoản**; chỉ Admin cần đăng nhập.
2. Admin chỉ được đăng ký tài khoản khi có `ADMIN_SIGNUP_CODE` hợp lệ (kiểm tra ở server-side bằng constant-time comparison).
3. Email luôn được chuẩn hóa (`trim().toLowerCase()`) cho cả `admins.email` và `registrations.normalized_email`.
4. Một email chỉ được đăng ký **một lần duy nhất** trong cùng sự kiện (unique constraint `(event_id, normalized_email)`). **MVP không cho đăng ký lại bằng email đã hủy.**
5. Chỉ sự kiện `status = PUBLISHED` mới hiển thị công khai và được phép đăng ký. Sự kiện `DRAFT` trả về `404` trên public route.
6. Đăng ký chỉ hợp lệ khi đồng thời thỏa:
   - `event.status === 'PUBLISHED'`
   - `event.registration_enabled === true`
   - `registration_open_at <= now <= registration_close_at`
   - `confirmed_registrations < event.capacity`
   - `normalized_email` chưa tồn tại trong sự kiện.
7. `remaining_slots = capacity - confirmed_registrations`. Registration có trạng thái `CANCELLED` **không** tính vào `confirmed_registrations`.
8. **Chống vượt capacity khi concurrent requests:** Mọi thao tác đăng ký, cập nhật capacity, bật/tắt form, cập nhật `form_schema` và hủy registration **bắt buộc** chạy trong Prisma transaction và lock dòng sự kiện tương ứng bằng `SELECT id FROM events WHERE id = $1 FOR UPDATE`.
9. Không giảm `capacity` thấp hơn số `CONFIRMED` registrations hiện tại.
10. Không xóa cứng (`DELETE`) registration — chỉ chuyển `status = CANCELLED`.
11. Không xóa cứng (`DELETE`) event đã có registration — sử dụng `status = ARCHIVED`.
12. Hủy registration cập nhật lại `remaining_slots`, nhưng **không** tự đổi `registration_enabled = true` nếu form đã đóng thủ công và **không** mở lại nếu đã quá `registration_close_at`.
13. Duplicate event sao chép thông tin sự kiện + `form_schema`, tạo ID và slug mới, đặt trạng thái `DRAFT`, **không** sao chép registrations.
14. **Dynamic Form Schema:**
    - Lưu `form_schema` và `answers` bằng JSONB.
    - Mỗi custom field dùng **stable ID** (không dùng label làm key).
    - 2 system fields (`full_name`, `email`) luôn bắt buộc, không thể xóa, lưu ở cột riêng trong bảng `registrations` và **không nhân bản** trong `answers`.
    - Bảo toàn dữ liệu câu trả lời cũ: không cho xóa field đã có dữ liệu, không cho đổi `field.type` khi đã có dữ liệu, không cho xóa option đã được sử dụng trong câu trả lời cũ.
15. **Timezone:** Lưu tất cả timestamp theo **UTC** trong PostgreSQL (`TIMESTAMPTZ`); hiển thị, gom nhóm thống kê và xuất Excel theo **`Asia/Ho_Chi_Minh`**.
16. **Bảo mật & Quyền riêng tư:**
    - Chỉ Admin đã xác thực được xem danh sách/chi tiết runner và xuất Excel.
    - Không công khai danh sách hoặc thông tin cá nhân runner ở bất kỳ public page hay public API nào.
    - Đổi mật khẩu Admin phải tăng `admins.session_version` để vô hiệu hóa mọi session cũ và yêu cầu đăng nhập lại.
    - Xuất Excel phải chống spreadsheet formula injection và giữ nguyên số `0` đầu của số điện thoại.

---

## 5. Coding Conventions

### 5.1 TypeScript & Code Style

- Bật `strict: true` trong `tsconfig.json`.
- **Không dùng `any`** trừ trường hợp bất khả kháng có comment giải thích rõ; ưu tiên `unknown` kết hợp Zod parsing hoặc type narrowing.
- Tách biệt rõ ràng giữa **UI (`src/app`, `src/components`)**, **Validation (`src/lib/validations`)**, và **Business Logic / DB Transactions (`src/services`)**.
- Route Handlers phải mỏng (thin): xác thực (nếu là admin) -> parse & validate bằng Zod -> gọi service -> trả JSON response chuẩn.
- Không để logic gọi Prisma trực tiếp rải rác trong Client Components; chỉ truy cập database ở Server Components, Route Handlers hoặc `src/services/`.

### 5.2 Quy ước đặt tên (Naming Conventions)

| Loại                        | Quy ước            | Ví dụ                                        |
| --------------------------- | ------------------ | -------------------------------------------- |
| File component React        | `kebab-case.tsx` hoặc `PascalCase.tsx` *(chọn thống nhất `kebab-case.tsx` theo chuẩn shadcn/ui)* | `event-card.tsx`, `dynamic-form-renderer.tsx` |
| Tên React Component         | `PascalCase`       | `EventCard`, `DynamicFormRenderer`           |
| File utility / service / validation | `kebab-case.ts` | `registration.service.ts`, `event.schema.ts` |
| Hàm & biến                  | `camelCase`        | `createRegistration`, `remainingSlots`       |
| Constant & Enum values      | `UPPER_SNAKE_CASE` | `REGISTRATION_CLOSED`, `CONFIRMED`           |
| Database tables & columns   | `snake_case` (map qua `@map` / `@@map` trong Prisma) | `events`, `registration_open_at`, `form_schema` |
| Prisma model fields         | `camelCase`        | `registrationOpenAt`, `formSchema`           |
| URL routes & API paths      | `kebab-case`, số nhiều cho resource | `/api/admin/events/[id]/registrations`       |

### 5.3 API & Error Handling

- Mọi API trả về JSON thống nhất (xem chi tiết tại `PLAN.md` mục 5):
  - Thành công: `{ data: ... }` (và `meta` nếu có phân trang).
  - Lỗi: `{ error: { code: "ERROR_CODE", message: "Thông báo thân thiện", details?: ... } }`.
- Không trả stack trace, lỗi Prisma thô hoặc dữ liệu nội bộ ra response client.
- Sử dụng đúng HTTP status code (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
- Mọi response của `/api/admin/*` phải đặt header `Cache-Control: no-store`.

### 5.4 Bảo mật & Logging

- Không tin tưởng dữ liệu gửi từ client; luôn validate bằng Zod ở server-side, bao gồm kiểm tra dynamic answers theo `event.form_schema` và từ chối unknown keys.
- Validate `banner_url` (nếu có) chỉ chấp nhận giao thức `http://` hoặc `https://`.
- Bảo vệ **cả** Admin Pages lẫn Admin APIs tại server bằng helper `requireAdmin()` (kiểm tra session hợp lệ và `session_version` khớp database).
- **Cấm tuyệt đối** ghi `password`, `password_hash`, `AUTH_SECRET`, `ADMIN_SIGNUP_CODE`, session token, hoặc PII của runner (`full_name`, `email`, phone, `answers`) vào `console.log` hoặc bất kỳ log nào.
- Không commit file `.env` hay bất kỳ credentials nào lên Git.

### 5.5 UI / UX

- **Mobile-first:** Thiết kế ưu tiên trải nghiệm điện thoại (đặc biệt là Runner Registration Form).
- Tái sử dụng component (`DynamicFormRenderer` dùng chung cho cả Admin Form Preview và Runner Registration Form).
- Mọi thao tác bất đồng bộ phải có đầy đủ **Loading / Empty / Error / Success states**; nút submit phải disable khi đang gửi để chống double submit; giữ nguyên dữ liệu runner đã nhập khi submit thất bại.
- Các hành động quan trọng (hủy registration, archive event, đóng đăng ký) phải có `Confirmation Dialog`.

### 5.6 Database & Migration Safety

- Sử dụng Prisma ORM; chỉ dùng `$queryRaw` có tham số hóa cho row locking (`SELECT ... FOR UPDATE`) hoặc query JSONB thực sự cần thiết — không nối chuỗi SQL.
- **Không bao giờ** reset production database.
- **Không bao giờ** chạy destructive migration (`DROP TABLE`, `DROP COLUMN`, `prisma migrate reset`) khi chưa có xác nhận rõ ràng từ người dùng.
- **Không bao giờ** tự ý chỉnh sửa dữ liệu production.

---

## 6. Quy trình làm việc bắt buộc theo từng Phase

### Trước khi bắt đầu phase

1. Đọc `AGENTS.md`, `PLAN.md`, `todo.md`, `README.md`.
2. Kiểm tra trạng thái source code hiện tại trong workspace.
3. Xác nhận phạm vi checklist và Acceptance Criteria của đúng phase đang được giao.

### Trong quá trình triển khai

- Giữ thay đổi gọn gàng, không phá vỡ chức năng đã hoàn thành ở các phase trước.
- Chỉ cập nhật checklist thuộc phase hiện tại.

### Sau khi hoàn thành phase

1. Review lại toàn bộ file vừa tạo/sửa.
2. Chạy đầy đủ các bước kiểm tra phù hợp với phase:
   - `npm run lint`
   - `npm run typecheck`
   - `npm run test` *(chạy các test liên quan; **không bao giờ** đánh dấu test passed nếu chưa thực sự chạy)*
   - `npm run build` *(khi phù hợp, bắt buộc từ Phase 1 trở đi)*
3. Cập nhật trạng thái checklist `[x]` và bảng `Development Progress` trong `todo.md` — **chỉ đánh dấu `[x]` cho công việc thực sự đã hoàn thành**.
4. Báo cáo kết quả theo đúng 6 mục chuẩn:
   1. **Completed Tasks**
   2. **Files Changed**
   3. **Test Results**
   4. **Remaining Issues**
   5. **Manual Testing Guide**
   6. **Ready for Next Phase: YES/NO**
5. **Dừng lại và chờ xác nhận từ người dùng. Không tự động chuyển sang phase tiếp theo.**

