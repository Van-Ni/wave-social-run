# WAVE Hub — WAVE Social Run Management System

> **Version:** 1.0 (MVP)  
> **Status:** Phase 3 — Basic Admin Authentication (Completed)  
> **Source of Truth:** [`todo.md`](./todo.md)

WAVE Hub là nền tảng web chính thức của cộng đồng chạy bộ **WAVE**, được xây dựng để quản lý các sự kiện **Social Run** hàng tháng và thay thế hoàn toàn quy trình đăng ký thủ công bằng Google Form.

Nguyên tắc cốt lõi của dự án: **Keep it simple. Không overengineering. Không bổ sung tính năng ngoài phạm vi MVP.**

---

## 1. Mục tiêu & Phạm vi MVP

### Tính năng cốt lõi (In Scope)

- **Quản lý sự kiện Social Run:** Tạo, chỉnh sửa, sao chép (duplicate), publish/unpublish, archive và lưu trữ lịch sử sự kiện.
- **Dynamic Form Builder:** Tùy chỉnh câu hỏi đăng ký riêng cho từng sự kiện mà không cần sửa code hay đổi database schema.
- **Runner Portal không cần tài khoản:** Runner mở link sự kiện trên điện thoại/desktop và đăng ký trực tiếp.
- **Kiểm soát giới hạn suất (Capacity Control):** Tự động đóng đăng ký khi đủ suất hoặc hết thời gian, đảm bảo không vượt capacity kể cả khi nhiều runner gửi đăng ký đồng thời.
- **Quản lý danh sách Runner:** Xem bảng dữ liệu động theo form của từng sự kiện, tìm kiếm, lọc, phân trang server-side và hủy đăng ký (soft-cancel).
- **Xuất Excel (`.xlsx`):** Xuất toàn bộ hoặc danh sách đã lọc ra file Excel hỗ trợ tiếng Việt, giữ số `0` đầu số điện thoại và chống spreadsheet formula injection.
- **Admin Authentication cơ bản:** Đăng ký bằng mã nội bộ (`ADMIN_SIGNUP_CODE`), đăng nhập, đăng xuất, đổi mật khẩu (vô hiệu hóa session cũ) và bảo vệ toàn bộ trang/API admin.

### Ngoài phạm vi MVP (Out of Scope)

Các hạng mục sau **không** triển khai trong v1.0:

- Email Service / Resend / Email Verification / Forgot Password via Email
- Image Storage / Upload Image / Supabase / Cloudinary / Google Drive Integration
- Runner Authentication / OAuth / OTP / MFA / Advanced Role Management (RBAC)
- QR Code Check-in / Waitlist / Payment / Face Recognition / Strava Integration
- Microservices hoặc hạ tầng phân tán không cần thiết

---

## 2. Tech Stack

| Thành phần           | Công nghệ              |
| -------------------- | ---------------------- |
| Frontend             | Next.js (App Router)   |
| Language             | TypeScript             |
| Styling              | Tailwind CSS           |
| UI Components        | shadcn/ui              |
| Animation (Optional) | Framer Motion          |
| Backend              | Next.js Route Handlers |
| Database             | PostgreSQL (Render)    |
| ORM                  | Prisma                 |
| Authentication       | Auth.js (Credentials)  |
| Validation           | Zod                    |
| Excel Export         | ExcelJS                |
| Deployment           | Vercel                 |
| Version Control      | GitHub                 |

---

## 3. Tài liệu dự án

| Tài liệu                   | Vai trò                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------- |
| [`todo.md`](./todo.md)     | Nguồn quản lý yêu cầu, business rules, checklist và theo dõi tiến độ chính (todolist) |
| [`PLAN.md`](./PLAN.md)     | Thiết kế kiến trúc hệ thống, database, API routes, cấu trúc thư mục và roadmap        |
| [`AGENTS.md`](./AGENTS.md) | Quy tắc, coding conventions và quy trình làm việc bắt buộc cho Coding Agent           |
| [`README.md`](./README.md) | Tổng quan dự án, tech stack, biến môi trường và hướng dẫn vận hành                    |

---

## 4. Biến môi trường (Environment Variables)

Từ Phase 1 trở đi, dự án sử dụng file `.env` (không commit lên Git) theo mẫu `.env.example`:

```env
DATABASE_URL=
AUTH_SECRET=
ADMIN_SIGNUP_CODE=
```

### Quy tắc bảo mật biến môi trường

- Không hardcode credentials trong source code.
- Không commit file `.env` lên GitHub.
- Không expose `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_SIGNUP_CODE` ra frontend (không dùng prefix `NEXT_PUBLIC_`).
- Mọi kết nối database chỉ thực hiện ở server-side.
- Mọi biến môi trường mới (nếu có) bắt buộc phải khai báo trong `.env.example`.

---

## 5. Lộ trình phát triển (Development Roadmap)

Tiến độ chi tiết từng hạng mục được theo dõi trong [`todo.md`](./todo.md):

| Phase | Module                       | Mô tả ngắn                                                        |
| ----- | ---------------------------- | ----------------------------------------------------------------- |
| 0     | Project Planning             | Khởi tạo tài liệu, phạm vi MVP, kiến trúc, DB, API, conventions   |
| 1     | Project Setup & Database     | Khởi tạo Next.js, Tailwind, shadcn/ui, Prisma & Render PostgreSQL |
| 2     | Design System & Layout       | Thiết lập WAVE Design System, Public Layout & Admin Layout        |
| 3     | Basic Authentication         | Admin Register (mã nội bộ), Login, Logout, Change Password        |
| 4     | Event Management             | CRUD sự kiện, Duplicate, Publish/Archive, kiểm soát capacity      |
| 5     | Dynamic Form Builder         | Form Builder 9 loại trường, Preview & `DynamicFormRenderer`       |
| 6     | Runner Portal & Registration | Homepage, trang chi tiết sự kiện, đăng ký & transaction locking   |
| 7     | Runner Management & Excel    | Admin Dashboard, quản lý runner, filter/search & Export Excel     |
| 8     | Testing & Security           | Kiểm thử nghiệp vụ, concurrency, bảo mật, UI/UX & code quality    |
| 9     | Deployment & Release         | Cấu hình Render DB, backup/restore, deploy Vercel & release v1.0  |

---

## 6. Cài đặt & Chạy dự án

### Yêu cầu môi trường

- **Node.js `>= 20.9.0`** (khuyến nghị `22.20.0`, xem [`.nvmrc`](./.nvmrc))
- **npm** (`>= 10`)
- **PostgreSQL Database trên Render** (không dùng database giả lập)

Nếu máy dùng `nvm`, chuyển sang Node 22 trước khi chạy:

```bash
nvm use 22.20.0
```

### Bước 1 — Cài đặt dependencies

```bash
npm install
```

### Bước 2 — Tạo PostgreSQL Database trên Render & cấu hình `.env`

1. Đăng nhập [Render Dashboard](https://dashboard.render.com/), chọn **New +** -> **PostgreSQL**.
2. Đặt tên database (ví dụ `wave-hub-dev`), chọn region gần Việt Nam (ví dụ **Singapore**), chọn plan phù hợp và nhấn **Create Database**.
3. Sau khi database chuyển sang trạng thái **Available**, vào mục **Connect** -> **External** và sao chép **External Database URL**.
4. Tạo file `.env` từ mẫu `.env.example` (tuyệt đối **không** commit `.env`):
   - `DATABASE_URL`: dán External Database URL từ Render và đảm bảo có tham số SSL `?sslmode=require` ở cuối (nếu chưa có).
   - `AUTH_SECRET`: chuỗi bí mật ngẫu nhiên dài ít nhất 32 ký tự (có thể tạo bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
   - `ADMIN_SIGNUP_CODE`: mã nội bộ để đăng ký tài khoản Admin (tối thiểu 6 ký tự).

### Bước 3 — Chạy Migration & Kiểm tra kết nối Database

```bash
# Áp dụng initial migration đã chuẩn bị sẵn lên development database
npm run db:migrate:deploy

# Kiểm tra kết nối Render PostgreSQL và xác nhận 3 bảng admins, events, registrations
npm run db:check
```

> **Lưu ý an toàn:** Không chạy migration lên **production database** khi chưa được xác nhận rõ ràng.

### Bước 4 — Chạy ứng dụng & Kiểm tra chất lượng code

```bash
# Chạy môi trường development tại http://localhost:3000
npm run dev

# Kiểm tra chất lượng code & test
npm run lint
npm run typecheck
npm run test
npm run build
```

### Danh sách Scripts

| Script                      | Mô tả                                                          |
| --------------------------- | -------------------------------------------------------------- |
| `npm run dev`               | Khởi chạy Next.js development server (`http://localhost:3000`) |
| `npm run build`             | Sinh Prisma Client và chạy Next.js production build            |
| `npm run start`             | Khởi chạy bản production build                                 |
| `npm run lint`              | Kiểm tra ESLint toàn bộ project                                |
| `npm run typecheck`         | Kiểm tra TypeScript strict mode (`tsc --noEmit`)               |
| `npm run test`              | Chạy unit/integration tests bằng Vitest                        |
| `npm run db:generate`       | Sinh Prisma Client từ `prisma/schema.prisma`                   |
| `npm run db:validate`       | Kiểm tra tính hợp lệ của `prisma/schema.prisma`                |
| `npm run db:migrate:dev`    | Tạo/áp dụng migration trong quá trình phát triển               |
| `npm run db:migrate:deploy` | Áp dụng các migration đã chuẩn bị sẵn                          |
| `npm run db:check`          | Kiểm tra kết nối PostgreSQL và sự tồn tại của 3 bảng chính     |

### Cấu hình Authentication (Admin Only)

Hệ thống chỉ yêu cầu đăng nhập cho **Admin** (Auth.js v5 Credentials + JWT session, `bcryptjs` cost 12, kiểm tra `session_version` ở server). Runner đăng ký sự kiện **không** cần tài khoản.

1. **Tạo `AUTH_SECRET` an toàn (>= 32 ký tự):**
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. **Thiết lập `ADMIN_SIGNUP_CODE`:** Chọn chuỗi mã nội bộ khó đoán (>= 6 ký tự, khuyến nghị 16+ ký tự cho production) và đặt vào `.env` (local) hoặc Vercel Environment Variables (production). Khi đã tạo xong các tài khoản admin cần thiết, bạn có thể đổi mã này bất kỳ lúc nào.
3. **Luồng sử dụng:**
   - Đăng ký tài khoản quản trị mới tại `/admin/register` (bắt buộc nhập đúng `ADMIN_SIGNUP_CODE`, kiểm tra constant-time tại backend).
   - Đăng nhập tại `/admin/login` (có giới hạn cơ bản 5 lần sai / 15 phút cho từng cặp IP + email trong tiến trình serverless).
   - Đổi mật khẩu tại `/admin/settings/password`: hệ thống tăng `admins.session_version`, vô hiệu hóa toàn bộ session cũ trên mọi thiết bị và yêu cầu đăng nhập lại.

---

## 7. Hướng dẫn sử dụng cho Admin

Phần hướng dẫn vận hành chi tiết cho Admin (tạo tài khoản đầu tiên, tạo/sao chép sự kiện, tùy chỉnh form, theo dõi runner và xuất Excel) sẽ được bổ sung hoàn chỉnh trước khi release ở **Phase 9**.
