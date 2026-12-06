# WAVE Hub — TODO List

> Version: 1.0 (MVP)
> Status: In Progress
> Project: WAVE Social Run Management System

## 1. Project Overview

WAVE là cộng đồng chạy bộ tổ chức Social Run mỗi tháng một lần.

Mục tiêu của dự án là xây dựng website riêng mang thương hiệu WAVE
để thay thế quy trình đăng ký bằng Google Form.

### Core Features

- Tạo và quản lý sự kiện Social Run.
- Tạo form đăng ký động cho từng sự kiện.
- Runner đăng ký không cần tài khoản.
- Giới hạn số lượng người tham gia.
- Tự động đóng form khi đủ số lượng.
- Quản lý danh sách runner.
- Tìm kiếm và lọc dữ liệu.
- Xuất danh sách runner ra Excel.
- Quản lý lịch sử sự kiện.

## 2. Tech Stack

| Component            | Technology             |
| -------------------- | ---------------------- |
| Frontend             | Next.js App Router     |
| Language             | TypeScript             |
| Styling              | Tailwind CSS           |
| UI Components        | shadcn/ui              |
| Animation (Optional) | Framer Motion          |
| Backend              | Next.js Route Handlers |
| Database             | PostgreSQL - Neon      |
| ORM                  | Prisma                 |
| Authentication       | Auth.js Credentials    |
| Validation           | Zod                    |
| Excel Export         | ExcelJS                |
| Deployment           | Vercel                 |
| Version Control      | GitHub                 |

## 3. Out of Scope

Các chức năng chưa triển khai trong MVP:

- Email Service.
- Resend.
- Image Storage.
- Upload Image.
- Supabase.
- Cloudinary.
- Google Drive Integration.
- Runner Authentication.
- OAuth.
- OTP.
- MFA.
- Email Verification.
- Forgot Password via Email.
- Advanced Role Management.
- QR Code Check-in.
- Waitlist.
- Payment.
- Face Recognition.
- Strava Integration.
- Microservices.

Nguyên tắc: Keep it simple. Không overengineering.

---

# DEVELOPMENT CHECKLIST

## Phase 0 — Project Planning

Status: In Progress

### Tasks

- [ ] Tạo repository wave-hub.
- [x] Tạo README.md.
- [x] Tạo AGENTS.md cho Coding Agent.
- [x] Tạo PLAN.md.
- [x] Tạo todolist.md.
- [x] Xác định phạm vi MVP.
- [x] Xác định business rules.
- [x] Thiết kế kiến trúc hệ thống.
- [x] Thiết kế database.
- [x] Thiết kế API routes.
- [x] Thiết kế cấu trúc thư mục.
- [x] Xác định coding conventions.

### Acceptance Criteria

- Tài liệu mô tả đầy đủ dự án.
- Coding Agent hiểu rõ phạm vi và kiến trúc.
- Có thể triển khai từng phase độc lập.
- Chưa cần implement code nghiệp vụ.

---

## Phase 1 — Project Setup & Database

Status: Completed

### Project Setup

- [x] Khởi tạo Next.js App Router.
- [x] Cấu hình TypeScript.
- [x] Cấu hình ESLint.
- [x] Cấu hình Tailwind CSS.
- [x] Cài đặt shadcn/ui.
- [x] Thiết lập folder structure.
- [x] Thiết lập import aliases.
- [x] Cấu hình Git và .gitignore.
- [x] Thiết lập scripts lint, typecheck, test, build.

### Database Setup

- [x] Tạo PostgreSQL Database trên Neon (chuyển từ Render sang Neon).
- [x] Cấu hình Pooled (`DATABASE_URL`) và Direct (`DIRECT_URL`) connection strings.
- [x] Cài đặt Prisma ORM.
- [x] Cấu hình Prisma.
- [x] Tạo Prisma Client.
- [x] Thiết kế bảng admins.
- [x] Thiết kế bảng events.
- [x] Thiết kế bảng registrations.
- [x] Thiết lập primary keys.
- [x] Thiết lập foreign keys.
- [x] Thiết lập unique constraints.
- [x] Thiết lập database indexes.
- [x] Tạo initial migration.
- [x] Chạy migration trên development database.
- [x] Kiểm tra database connection.

### Environment

- [x] Tạo .env.
- [x] Tạo .env.example.
- [x] Cấu hình DATABASE_URL và DIRECT_URL.
- [x] Cấu hình AUTH_SECRET.
- [x] Cấu hình ADMIN_SIGNUP_CODE.
- [x] Đảm bảo không commit credentials lên GitHub.

### Acceptance Criteria

- Project chạy được trên localhost.
- Kết nối thành công Neon PostgreSQL.
- Prisma hoạt động bình thường.
- Không có lỗi TypeScript.
- Build thành công.

---

## Phase 2 — WAVE Design System & Layout

Status: Completed

### Design Direction

- Sporty.
- Minimalist.
- Modern.
- Street Running Culture.
- Bold Typography.
- Mobile-first.
- Strong Visual Hierarchy.

### Design System

- [x] Xác định brand colors.
- [x] Xác định typography.
- [x] Xác định spacing system.
- [x] Xác định border radius.
- [x] Xác định button variants.
- [x] Thiết lập design tokens.
- [x] Thêm logo WAVE vào public folder.
- [x] Thêm static images nếu có.

### Public Layout

- [x] Public Navbar.
- [x] Mobile Navigation.
- [x] Hero Section.
- [x] Event Card.
- [x] Registration Button.
- [x] Footer.
- [x] Registration Status Component.

### Admin Layout

- [x] Admin Sidebar.
- [x] Admin Header.
- [x] Admin Navigation.
- [x] Dashboard Layout.
- [x] Breadcrumb.
- [x] Statistics Card.
- [x] Data Table Layout.

### Shared Components

- [x] Button.
- [x] Input.
- [x] Textarea.
- [x] Select.
- [x] Checkbox.
- [x] Radio Group.
- [x] Dialog.
- [x] Confirmation Dialog.
- [x] Toast Notification.
- [x] Badge.
- [x] Loading State.
- [x] Empty State.
- [x] Error State.
- [x] Success State.
- [x] Pagination.

### Responsive

- [x] Mobile responsive.
- [x] Tablet responsive.
- [x] Desktop responsive.
- [x] Kiểm tra accessibility cơ bản.

### Acceptance Criteria

- Giao diện mang phong cách WAVE.
- Public UI và Admin UI có layout riêng.
- Các component có thể tái sử dụng.
- Giao diện responsive.
- Chưa cần tích hợp business APIs.

---

## Phase 3 — Basic Admin Authentication

Status: Completed

### Scope

Chỉ triển khai Authentication cơ bản:

- Register.
- Login.
- Logout.
- Change Password.
- Session.
- Protected Routes.

Không triển khai OAuth, OTP, MFA, Email Verification
hoặc phân quyền phức tạp.

### Register

- [x] Tạo trang /admin/register.
- [x] Form họ và tên.
- [x] Form email.
- [x] Form password.
- [x] Form confirm password.
- [x] Form admin signup code.
- [x] Validate thông tin đăng ký.
- [x] Kiểm tra email trùng.
- [x] Kiểm tra signup code ở backend.
- [x] Hash password bằng bcrypt hoặc Argon2id.
- [x] Lưu admin vào database.
- [x] Thông báo đăng ký thành công.

### Login

- [x] Tạo trang /admin/login.
- [x] Form email và password.
- [x] Tích hợp Auth.js Credentials.
- [x] Validate thông tin đăng nhập.
- [x] Kiểm tra password hash.
- [x] Thiết lập session.
- [x] Thiết lập cookie bảo mật.
- [x] Redirect đến Admin Dashboard.
- [x] Hiển thị lỗi đăng nhập.
- [x] Giới hạn số lần đăng nhập thất bại ở mức cơ bản.

### Logout

- [x] Tạo chức năng logout.
- [x] Xóa session.
- [x] Redirect về trang login.

### Change Password

- [x] Tạo trang /admin/settings/password.
- [x] Nhập mật khẩu hiện tại.
- [x] Nhập mật khẩu mới.
- [x] Xác nhận mật khẩu mới.
- [x] Validate mật khẩu hiện tại.
- [x] Validate mật khẩu mới.
- [x] Hash và cập nhật password.
- [x] Thông báo đổi mật khẩu thành công.
- [x] Vô hiệu hóa session cũ.
- [x] Yêu cầu đăng nhập lại.

### Route Protection

- [x] Bảo vệ Admin Routes.
- [x] Bảo vệ Admin APIs tại server.
- [x] Redirect nếu chưa đăng nhập.
- [x] Xử lý session hết hạn.
- [x] Không công khai thông tin admin.

### Acceptance Criteria

- Admin có thể đăng ký bằng mã nội bộ.
- Admin có thể đăng nhập.
- Admin có thể đăng xuất.
- Admin có thể đổi mật khẩu.
- Người chưa đăng nhập không truy cập được admin.
- Người ngoài không thể tự cấp quyền admin.
- Không lưu plaintext password.

---

## Phase 4 — Event Management

Status: Completed

### Event Information

- [x] Event title.
- [x] Event slug.
- [x] Event description.
- [x] Event location.
- [x] Event date.
- [x] Event time.
- [x] Registration open time.
- [x] Registration close time.
- [x] Maximum participants.
- [x] Banner URL (Optional).
- [x] Event status.
- [x] Registration status.

### Event Management UI

- [x] Tạo trang /admin/events.
- [x] Hiển thị danh sách sự kiện.
- [x] Tạo sự kiện mới.
- [x] Xem chi tiết sự kiện.
- [x] Chỉnh sửa sự kiện.
- [x] Sao chép sự kiện.
- [x] Archive sự kiện.
- [x] Tìm kiếm sự kiện.
- [x] Lọc theo trạng thái sự kiện.

### Event Status

- [x] DRAFT.
- [x] PUBLISHED.
- [x] ARCHIVED.

### Registration Availability

- [x] NOT_OPEN.
- [x] OPEN.
- [x] SOLD_OUT.
- [x] CLOSED.

### Registration Control

- [x] Publish Event.
- [x] Unpublish Event.
- [x] Open Registration.
- [x] Close Registration.
- [x] Thiết lập giới hạn runner.
- [x] Thay đổi giới hạn runner.
- [x] Tự động ngừng đăng ký khi đủ số lượng.
- [x] Tự động ngừng đăng ký khi hết thời gian.

### Duplicate Event

- [x] Sao chép thông tin sự kiện.
- [x] Sao chép form configuration.
- [x] Tạo event ID mới.
- [x] Tạo slug mới.
- [x] Đặt trạng thái DRAFT.
- [x] Không sao chép danh sách runner.

### Validation

- [x] Validate event title.
- [x] Validate unique slug.
- [x] Validate capacity > 0.
- [x] Validate event date.
- [x] Validate registration time.
- [x] Không giảm capacity thấp hơn số runner hợp lệ.
- [x] Không xóa cứng sự kiện đã có runner.

### Acceptance Criteria

- Admin có thể tạo sự kiện mới.
- Admin có thể chỉnh sửa và sao chép sự kiện.
- Admin có thể publish sự kiện.
- Admin có thể mở và đóng form.
- Admin có thể thiết lập giới hạn runner.
- Không cần sửa source code khi tổ chức sự kiện mới.

---

## Phase 5 — Dynamic Form Builder

Status: Completed

### Supported Field Types

- [x] Short Text.
- [x] Long Text.
- [x] Email.
- [x] Phone.
- [x] Number.
- [x] Radio.
- [x] Dropdown.
- [x] Checkbox.
- [x] Date.

### Field Configuration

- [x] Field ID.
- [x] Field Label.
- [x] Field Type.
- [x] Placeholder.
- [x] Description.
- [x] Required.
- [x] Options.
- [x] Validation Rules.
- [x] Display Order.

### Form Builder Features

- [x] Tạo giao diện Form Builder.
- [x] Thêm câu hỏi mới.
- [x] Chỉnh sửa câu hỏi.
- [x] Xóa câu hỏi chưa có dữ liệu.
- [x] Thay đổi thứ tự câu hỏi.
- [x] Cấu hình required/optional.
- [x] Thêm option.
- [x] Chỉnh sửa option.
- [x] Xóa option chưa được sử dụng.
- [x] Preview Form.
- [x] Save Form.
- [x] Reload Form.

### System Fields

- [x] Họ và tên.
- [x] Email.
- [x] Không cho xóa system fields.
- [x] System fields luôn bắt buộc nhập.

### Form Data

- [x] Lưu form schema bằng JSONB.
- [x] Sử dụng stable field ID.
- [x] Không sử dụng label làm key.
- [x] Validate form schema ở server.
- [x] Bảo toàn dữ liệu câu trả lời cũ.
- [x] Không cho xóa field đã có câu trả lời.
- [x] Không cho thay đổi field type khi đã có dữ liệu.
- [x] Khóa thay đổi cấu trúc có thể làm sai lệch dữ liệu cũ.

### Dynamic Form Renderer

- [x] Tạo DynamicFormRenderer component.
- [x] Render field theo field type.
- [x] Render required fields.
- [x] Render field options.
- [x] Render validation errors.
- [x] Sử dụng chung cho Admin Preview và Runner Form.

### Acceptance Criteria

- Admin có thể tạo form riêng cho từng sự kiện.
- Form hỗ trợ nhiều loại câu hỏi.
- Form configuration được lưu trong PostgreSQL.
- Preview hiển thị chính xác.
- Không cần thay đổi database schema khi thêm câu hỏi.
- Dữ liệu cũ không bị mất khi chỉnh sửa form.

---

## Phase 6 — Runner Portal & Registration

Status: Completed

### Homepage

- [x] Tạo Homepage mang thương hiệu WAVE.
- [x] Hero Section.
- [x] Giới thiệu cộng đồng WAVE.
- [x] Hiển thị Upcoming Events *(sự kiện nổi bật trên Homepage + danh sách đầy đủ trên `/events` & `/api/events`)*.
- [x] Hiển thị Past Events *(tab Đã diễn ra trên `/events` & `/api/events` + carousel Social Run Highlights trên Homepage)*.
- [x] Hiển thị Join the WAVE CTA.

### Event Detail

- [x] Tạo route /events/[slug].
- [x] Hiển thị tên sự kiện.
- [x] Hiển thị mô tả.
- [x] Hiển thị ngày giờ.
- [x] Hiển thị địa điểm.
- [x] Hiển thị tổng số suất.
- [x] Hiển thị số lượng đã đăng ký.
- [x] Hiển thị số suất còn lại.
- [x] Hiển thị Registration Progress.
- [x] Hiển thị trạng thái đăng ký.

### Registration Form

- [x] Load form schema từ database.
- [x] Render dynamic form.
- [x] Validate frontend.
- [x] Validate backend.
- [x] Submit registration.
- [x] Loading state.
- [x] Disable button khi submit.
- [x] Chống double submit.
- [x] Hiển thị validation errors.
- [x] Giữ dữ liệu đã nhập nếu submit thất bại.
- [x] Hiển thị đăng ký thành công.

### Registration Validation

- [x] Kiểm tra event tồn tại.
- [x] Kiểm tra event đã publish.
- [x] Kiểm tra registration open time.
- [x] Kiểm tra registration close time.
- [x] Kiểm tra manual registration status.
- [x] Kiểm tra remaining slots.
- [x] Chuẩn hóa email trim + lowercase.
- [x] Kiểm tra duplicate email.
- [x] Validate answers theo form schema.
- [x] Từ chối các field không hợp lệ.

### Database Transaction

- [x] Tạo registration transaction.
- [x] Sử dụng PostgreSQL locking theo event.
- [x] Kiểm tra capacity bên trong transaction.
- [x] Kiểm tra trạng thái event bên trong transaction.
- [x] Lưu registration.
- [x] Lưu answers bằng JSONB.
- [x] Xử lý unique constraint violation.
- [x] Đồng bộ locking với thay đổi capacity.
- [x] Đồng bộ locking với mở/đóng form.
- [x] Đồng bộ locking với thay đổi form.
- [x] Đồng bộ locking với hủy đăng ký.
- [x] Đảm bảo không vượt capacity.

### Registration States

- [x] Registration Success.
- [x] Sold Out.
- [x] Registration Closed.
- [x] Registration Not Open.
- [x] Event Not Found.
- [x] Duplicate Registration.
- [x] Server Error.

### Security

- [x] Basic rate limiting.
- [x] Chống spam registration.
- [x] Không công khai danh sách runner.
- [x] Không công khai thông tin cá nhân runner.

### Acceptance Criteria

- Runner đăng ký không cần tài khoản.
- Form hoạt động trên điện thoại.
- Đăng ký thành công được lưu vào database.
- Không đăng ký trùng email trong cùng event.
- Form tự động đóng khi đủ số lượng.
- Không vượt capacity khi nhiều runner đăng ký đồng thời.

Ví dụ:

Event còn 1 suất, có 10 người đăng ký cùng lúc.

Expected Result:

- Chỉ 1 registration thành công.
- 9 registration còn lại bị từ chối phù hợp.
- Không vượt quá capacity.

---

## Phase 7 — Runner Management & Export Excel

Status: Not Started

### Admin Dashboard

- [ ] Tổng số sự kiện.
- [ ] Tổng số runner.
- [ ] Sự kiện đang mở đăng ký.
- [ ] Tổng số suất của sự kiện.
- [ ] Số lượng đã đăng ký.
- [ ] Số suất còn lại.
- [ ] Registration Progress.
- [ ] Registration Statistics.
- [ ] Thống kê theo thời gian đăng ký.
- [ ] Thống kê theo câu hỏi có dữ liệu phân loại.

### Runner Management

- [ ] Tạo trang danh sách runner theo event.
- [ ] Hiển thị STT.
- [ ] Hiển thị họ tên.
- [ ] Hiển thị email.
- [ ] Hiển thị các câu trả lời động.
- [ ] Hiển thị registration date.
- [ ] Hiển thị registration status.
- [ ] Dynamic table columns.
- [ ] Xem chi tiết registration.

### Search & Filter

- [ ] Search theo họ tên.
- [ ] Search theo email.
- [ ] Filter theo registration status.
- [ ] Filter theo dynamic form answers.
- [ ] Sorting.
- [ ] Server-side pagination.
- [ ] Reset Filters.

### Registration Management

- [ ] Hủy registration.
- [ ] Confirmation dialog khi hủy.
- [ ] Không xóa cứng registration.
- [ ] Cập nhật số suất còn lại sau khi hủy.
- [ ] Không tự mở lại form đã đóng thủ công.
- [ ] Không tự mở lại form đã hết thời gian đăng ký.

### Registration Status

- [ ] CONFIRMED.
- [ ] CANCELLED.

### Export Excel

- [ ] Cài đặt ExcelJS.
- [ ] Tạo server-side export API.
- [ ] Export toàn bộ runner.
- [ ] Export danh sách theo filter hiện tại.
- [ ] Export danh sách theo search hiện tại.
- [ ] Không giới hạn export theo pagination.
- [ ] Tạo file .xlsx.
- [ ] Thêm cột STT.
- [ ] Thêm cột họ tên.
- [ ] Thêm cột email.
- [ ] Thêm các dynamic form columns.
- [ ] Thêm registration status.
- [ ] Thêm registration date.
- [ ] Format header.
- [ ] Freeze header.
- [ ] Auto Filter.
- [ ] Auto column width.
- [ ] Hỗ trợ tiếng Việt.
- [ ] Giữ số 0 đầu tiên của số điện thoại.
- [ ] Hỗ trợ câu trả lời nhiều lựa chọn.
- [ ] Phòng tránh spreadsheet formula injection.
- [ ] Tải file trực tiếp về máy.
- [ ] Không lưu file lên cloud storage.
- [ ] Chỉ cho phép admin export.

### File Naming

WAVE*[event-slug]*[YYYY-MM-DD].xlsx

### Acceptance Criteria

- Admin xem được toàn bộ runner.
- Admin tìm kiếm và lọc được dữ liệu.
- Admin có thể hủy registration.
- Admin có thể xuất toàn bộ danh sách Excel.
- Excel chứa đầy đủ các câu hỏi động.
- Dữ liệu Excel chính xác với database.

---

## Phase 8 — Testing & Security

Status: Not Started

### Authentication Testing

- [ ] Test register thành công.
- [ ] Test signup code không hợp lệ.
- [ ] Test duplicate admin email.
- [ ] Test login thành công.
- [ ] Test login sai password.
- [ ] Test logout.
- [ ] Test change password.
- [ ] Test mật khẩu hiện tại không chính xác.
- [ ] Test session sau khi đổi mật khẩu.
- [ ] Test unauthorized admin route.
- [ ] Test unauthorized admin API.

### Event Testing

- [ ] Test create event.
- [ ] Test edit event.
- [ ] Test duplicate event.
- [ ] Test publish event.
- [ ] Test unpublish event.
- [ ] Test archive event.
- [ ] Test open registration.
- [ ] Test close registration.
- [ ] Test capacity validation.

### Dynamic Form Testing

- [ ] Test add field.
- [ ] Test edit field.
- [ ] Test delete field.
- [ ] Test reorder fields.
- [ ] Test required fields.
- [ ] Test field options.
- [ ] Test form preview.
- [ ] Test save và reload schema.
- [ ] Test bảo toàn dữ liệu cũ.

### Registration Testing

- [ ] Test successful registration.
- [ ] Test invalid registration.
- [ ] Test duplicate email.
- [ ] Test uppercase/lowercase email.
- [ ] Test concurrent registration.
- [ ] Test capacity limit.
- [ ] Test sold out event.
- [ ] Test draft event.
- [ ] Test registration not open.
- [ ] Test registration expired.
- [ ] Test manually closed registration.
- [ ] Test concurrent capacity update.
- [ ] Test concurrent form update.
- [ ] Test cancellation.
- [ ] Test remaining slots.

### Excel Testing

- [ ] Test export toàn bộ runner.
- [ ] Test export filtered runner.
- [ ] Test export nhiều trang dữ liệu.
- [ ] Test dynamic columns.
- [ ] Test tiếng Việt.
- [ ] Test số điện thoại.
- [ ] Test multiple choice answers.
- [ ] Test spreadsheet formula injection.
- [ ] Test unauthorized export.

### Security Review

- [ ] SQL Injection.
- [ ] XSS.
- [ ] CSRF.
- [ ] IDOR.
- [ ] Authentication Bypass.
- [ ] Input Validation.
- [ ] Rate Limiting.
- [ ] Password Hashing.
- [ ] Session Security.
- [ ] Environment Variables.
- [ ] Sensitive Data Exposure.
- [ ] Public API Data Exposure.
- [ ] Kiểm tra không ghi dữ liệu cá nhân vào logs.
- [ ] Kiểm tra không cache dữ liệu admin công khai.

### UI/UX Testing

- [ ] Mobile responsive.
- [ ] Tablet responsive.
- [ ] Desktop responsive.
- [ ] Loading states.
- [ ] Empty states.
- [ ] Error states.
- [ ] Success states.
- [ ] Accessibility cơ bản.

### Code Quality

- [ ] Review folder structure.
- [ ] Review naming conventions.
- [ ] Review reusable components.
- [ ] Remove unused code.
- [ ] Remove unused dependencies.
- [ ] Review database queries.
- [ ] Review error handling.
- [ ] Review hardcoded data.
- [ ] Run ESLint.
- [ ] Run TypeScript typecheck.
- [ ] Run automated tests.
- [ ] Run production build.

### Acceptance Criteria

- Không còn lỗi blocking.
- Không có lỗi TypeScript.
- Build thành công.
- Các business rules quan trọng được kiểm thử.
- Không có lỗi bảo mật nghiêm trọng.
- Không đánh dấu test passed nếu chưa chạy test.

---

## Phase 9 — Deployment & Release

Status: Not Started

### GitHub

- [ ] Tạo GitHub repository.
- [ ] Push source code.
- [ ] Kiểm tra .gitignore.
- [ ] Kiểm tra không có credentials trong source code.

### Neon PostgreSQL

- [ ] Tạo production database.
- [ ] Kiểm tra database plan.
- [ ] Kiểm tra thời hạn database.
- [ ] Kiểm tra database connection limits.
- [ ] Cấu hình TLS.
- [ ] Cấu hình connection pooling phù hợp.
- [ ] Tách development/test và production database.
- [ ] Chuẩn bị production migration.
- [ ] Thiết lập phương án backup.
- [ ] Thiết lập phương án restore.

### Vercel

- [ ] Tạo Vercel project.
- [ ] Kết nối GitHub repository.
- [ ] Cấu hình environment variables.
- [ ] Cấu hình DATABASE_URL và DIRECT_URL.
- [ ] Cấu hình AUTH_SECRET.
- [ ] Cấu hình ADMIN_SIGNUP_CODE.
- [ ] Kiểm tra production build.
- [ ] Review production migration.
- [ ] Chạy migration sau khi được xác nhận.
- [ ] Deploy website sau khi được xác nhận.
- [ ] Cấu hình custom domain nếu có.

### Production Testing

- [ ] Test Homepage.
- [ ] Test Admin Register.
- [ ] Test Admin Login.
- [ ] Test Change Password.
- [ ] Test Admin Logout.
- [ ] Test Event Management.
- [ ] Test Form Builder.
- [ ] Test Runner Registration.
- [ ] Test Capacity Limit.
- [ ] Test Runner Management.
- [ ] Test Export Excel.
- [ ] Test Mobile UI.

### Release

- [ ] Tạo admin account đầu tiên.
- [ ] Thay đổi signup code nếu cần.
- [ ] Tạo test event.
- [ ] Kiểm tra end-to-end flow.
- [ ] Cập nhật README.md.
- [ ] Viết hướng dẫn sử dụng cho Admin.
- [ ] Thiết lập quy trình quản lý dữ liệu cá nhân.
- [ ] Tạo sự kiện WAVE Social Run đầu tiên.
- [ ] Publish sự kiện.
- [ ] Release MVP v1.0.

### Acceptance Criteria

- Website hoạt động trên Vercel.
- Database hoạt động trên Neon.
- Admin quản lý được toàn bộ sự kiện.
- Runner đăng ký được từ public link.
- Admin export Excel thành công.
- Dữ liệu có phương án lưu trữ lâu dài và backup.

---

# 4. Database Design

## Table: admins

| Field           | Description             |
| --------------- | ----------------------- |
| id              | Primary key             |
| name            | Admin name              |
| email           | Unique normalized email |
| password_hash   | Hashed password         |
| session_version | Session invalidation    |
| created_at      | Created time            |
| updated_at      | Updated time            |

## Table: events

| Field                 | Description                 |
| --------------------- | --------------------------- |
| id                    | Primary key                 |
| title                 | Event title                 |
| slug                  | Unique public slug          |
| description           | Event description           |
| location              | Event location              |
| event_date            | Event date and time         |
| capacity              | Maximum participants        |
| status                | DRAFT/PUBLISHED/ARCHIVED    |
| registration_enabled  | Manual registration control |
| registration_open_at  | Registration start          |
| registration_close_at | Registration deadline       |
| banner_url            | Optional banner URL         |
| form_schema           | Dynamic form JSONB          |
| created_at            | Created time                |
| updated_at            | Updated time                |

## Table: registrations

| Field            | Description                |
| ---------------- | -------------------------- |
| id               | Primary key                |
| event_id         | Foreign key to events      |
| full_name        | Runner name                |
| email            | Runner email               |
| normalized_email | Normalized runner email    |
| answers          | Dynamic form answers JSONB |
| status           | CONFIRMED/CANCELLED        |
| created_at       | Registration time          |
| updated_at       | Updated time               |

## Database Relationships

events (1) ---- (N) registrations

## Unique Constraints

- admins.email
- events.slug
- registrations(event_id, normalized_email)

## Indexes

- registrations(event_id, status)
- registrations(event_id, created_at)

## Database Rules

- Sử dụng JSONB cho form_schema.
- Sử dụng JSONB cho answers.
- Dynamic fields sử dụng stable ID.
- Họ tên và email lưu ở cột riêng.
- Không nhân bản system fields trong answers.
- Lưu thời gian theo UTC.
- Hiển thị thời gian theo Asia/Ho_Chi_Minh.

---

# 5. Business Rules

1. Runner không cần tạo tài khoản.
2. Chỉ admin cần đăng nhập.
3. Admin đăng ký tài khoản bằng mã nội bộ.
4. Một email chỉ đăng ký một lần trong cùng sự kiện.
5. Chỉ sự kiện PUBLISHED mới được đăng ký.
6. Chỉ nhận đăng ký trong thời gian cho phép.
7. Không cho đăng ký khi sự kiện bị đóng thủ công.
8. Không cho đăng ký khi hết suất.
9. Không cho vượt capacity khi concurrent requests.
10. Capacity phải được kiểm tra tại backend.
11. Registration CANCELLED không tính vào capacity.
12. Không giảm capacity thấp hơn số runner hợp lệ.
13. Không xóa cứng registration.
14. Không xóa cứng event đã có registration.
15. Duplicate event không sao chép runner.
16. Duplicate event luôn ở trạng thái DRAFT.
17. Không làm mất câu trả lời cũ khi sửa form.
18. Chỉ admin được xem thông tin runner.
19. Chỉ admin được export Excel.
20. Không triển khai Email Service.
21. Không triển khai Image Storage.
22. Không triển khai chức năng ngoài MVP.
23. MVP không cho đăng ký lại bằng email đã hủy.

## Registration Availability

Registration chỉ được phép khi:

- Event status = PUBLISHED.
- Registration enabled = true.
- Current time nằm trong registration period.
- Confirmed registrations < capacity.
- Email chưa tồn tại trong event.

## Remaining Slots

remaining_slots = capacity - confirmed_registrations

---

# 6. Environment Variables

## .env.example

DATABASE_URL=
DIRECT_URL=
AUTH_SECRET=
ADMIN_SIGNUP_CODE=

## Rules

- Không hardcode credentials.
- Không commit file .env.
- Không expose DATABASE_URL và DIRECT_URL ra frontend.
- Không expose AUTH_SECRET ra frontend.
- Không expose ADMIN_SIGNUP_CODE ra frontend.
- Chỉ kết nối database từ server-side.
- Mọi biến môi trường mới phải được ghi trong .env.example.

---

# 7. Development Rules

## General

- Keep it simple.
- Clean code.
- Type safety.
- Mobile-first.
- Reusable components.
- Separation of concerns.
- Không overengineering.
- Không thêm tính năng ngoài phạm vi.
- Không hardcode business data.
- Không sử dụng any nếu không cần thiết.
- Không tạo dependencies không cần thiết.
- Ưu tiên maintainability.

## Database

- Sử dụng Prisma ORM.
- Validate dữ liệu trước khi lưu.
- Sử dụng database constraints phù hợp.
- Sử dụng transaction cho registration.
- Không reset production database.
- Không chạy destructive migration khi chưa được xác nhận.
- Không tự ý thay đổi production data.

## Security

- Hash password.
- Validate tất cả user inputs.
- Protect admin pages.
- Protect admin APIs.
- Không expose sensitive data.
- Không ghi password hoặc token vào logs.
- Không tin tưởng dữ liệu gửi từ client.

## Coding Agent Workflow

Trước mỗi phase:

- [ ] Đọc AGENTS.md.
- [ ] Đọc PLAN.md.
- [ ] Đọc todolist.md.
- [ ] Đọc README.md.
- [ ] Kiểm tra source code hiện tại.
- [ ] Xác định phạm vi cần triển khai.

Sau mỗi phase:

- [ ] Review code vừa thay đổi.
- [ ] Run lint.
- [ ] Run typecheck.
- [ ] Run relevant tests.
- [ ] Run build khi phù hợp.
- [ ] Cập nhật todolist.md.
- [ ] Tổng hợp các file đã thay đổi.
- [ ] Ghi nhận các lỗi còn tồn tại.
- [ ] Hướng dẫn manual testing.
- [ ] Đề xuất phase tiếp theo.

Không tự động chuyển sang phase tiếp theo.

Chỉ đánh dấu [x] khi công việc thực sự hoàn thành.

---

# 8. Prompt Template

Sử dụng prompt sau khi bắt đầu mỗi phase:

Đọc toàn bộ AGENTS.md, PLAN.md, todolist.md và README.md.

Kiểm tra source code hiện tại.

Triển khai Phase [PHASE_NUMBER] theo checklist
và acceptance criteria trong todolist.md.

Yêu cầu:

- Chỉ triển khai đúng phạm vi phase hiện tại.
- Ưu tiên code đơn giản, dễ hiểu và dễ bảo trì.
- Không overengineering.
- Không thêm chức năng ngoài MVP.
- Tuân thủ business rules.
- Không làm ảnh hưởng đến các chức năng đã hoàn thành.
- Chạy lint, typecheck và các test liên quan.
- Chạy build khi phù hợp.
- Cập nhật checklist trong todolist.md.

Sau khi hoàn thành, báo cáo:

1. Completed Tasks.
2. Files Changed.
3. Test Results.
4. Remaining Issues.
5. Manual Testing Guide.
6. Ready for Next Phase: YES/NO.

Không tự động triển khai phase tiếp theo.

---

# 9. Release Gate

- [ ] Admin đăng ký tài khoản thành công.
- [ ] Admin đăng nhập thành công.
- [ ] Admin đăng xuất thành công.
- [ ] Admin đổi mật khẩu thành công.
- [ ] Admin tạo được sự kiện.
- [ ] Admin sao chép được sự kiện.
- [ ] Admin tạo được dynamic form.
- [ ] Admin publish được sự kiện.
- [ ] Runner đăng ký không cần tài khoản.
- [ ] Runner đăng ký được trên mobile.
- [ ] Hệ thống tự động đóng form khi đủ suất.
- [ ] Không vượt capacity khi đăng ký đồng thời.
- [ ] Không đăng ký trùng email.
- [ ] Admin xem được danh sách runner.
- [ ] Admin tìm kiếm và lọc được runner.
- [ ] Admin export Excel thành công.
- [ ] Database hoạt động ổn định.
- [ ] Có phương án backup database.
- [ ] Production build thành công.
- [ ] Website deploy thành công.
- [ ] Không có chức năng ngoài phạm vi MVP.

---

# 10. Development Progress

| Phase | Module                       | Status      |
| ----- | ---------------------------- | ----------- |
| 0     | Project Planning             | In Progress |
| 1     | Project Setup & Database     | Completed   |
| 2     | Design System & Layout       | Completed   |
| 3     | Basic Authentication         | Completed   |
| 4     | Event Management             | Completed   |
| 5     | Dynamic Form Builder         | Completed   |
| 6     | Runner Portal & Registration | Completed   |
| 7     | Runner Management & Excel    | Not Started |
| 8     | Testing & Security           | Not Started |
| 9     | Deployment & Release         | Not Started |

## Status Values

- Not Started
- In Progress
- Blocked
- Completed

---

# END OF TODO LIST
