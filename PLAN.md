# PLAN.md — Thiết kế Kỹ thuật & Kế hoạch Triển khai (WAVE Hub MVP v1.0)

> **Version:** 1.0 (MVP)  
> **Source of Truth:** [`todo.md`](./todo.md)  
> **Nguyên tắc kiến trúc:** Monolith tối giản trên Next.js App Router + PostgreSQL/Prisma. Dễ hiểu, dễ bảo trì, không overengineering, không mở rộng ngoài phạm vi MVP.

---

## 1. Phạm vi MVP (Scope Definition)

### 1.1 Mục tiêu sản phẩm

Xây dựng website chính thức mang thương hiệu **WAVE** để quản lý các sự kiện **Social Run** hàng tháng, thay thế hoàn toàn Google Form với trải nghiệm đăng ký nhanh gọn cho runner (không cần tài khoản) và công cụ quản trị tập trung cho admin.

### 1.2 Trong phạm vi MVP (In Scope)

1. **Admin Authentication cơ bản:** Đăng ký bằng mã nội bộ (`ADMIN_SIGNUP_CODE`), đăng nhập, đăng xuất, đổi mật khẩu (vô hiệu hóa session cũ), bảo vệ toàn bộ Admin routes và Admin APIs.
2. **Event Management:** Tạo, chỉnh sửa, sao chép (duplicate), publish/unpublish, archive sự kiện; kiểm soát mở/đóng đăng ký theo thời gian, trạng thái thủ công và capacity.
3. **Dynamic Form Builder:** Tạo form đăng ký riêng cho từng sự kiện (9 loại câu hỏi), sắp xếp thứ tự, preview bằng component dùng chung, bảo toàn dữ liệu câu trả lời cũ khi chỉnh sửa form.
4. **Runner Portal & Registration:** Homepage mang phong cách WAVE, trang chi tiết sự kiện `/events/[slug]`, form đăng ký mobile-first không cần đăng nhập, chống trùng email, tự động đóng khi hết suất/hết giờ, chống vượt capacity bằng transaction locking.
5. **Runner Management & Export Excel:** Dashboard thống kê, danh sách runner với cột động, tìm kiếm, lọc theo trạng thái và câu trả lời động, phân trang server-side, soft-cancel registration và xuất `.xlsx` bằng ExcelJS.

### 1.3 Ngoài phạm vi MVP (Out of Scope)

Không triển khai trong v1.0: Email Service, Resend, Image Storage, Upload Image, Supabase, Cloudinary, Google Drive Integration, Runner Authentication, OAuth, OTP, MFA, Email Verification, Forgot Password via Email, Advanced Role Management (RBAC), QR Code Check-in, Waitlist, Payment, Face Recognition, Strava Integration, Microservices.

---

## 2. Business Rules & Logic Nghiệp vụ

### 2.1 Danh sách 23 Business Rules

1. Runner không cần tạo tài khoản.
2. Chỉ admin cần đăng nhập.
3. Admin đăng ký tài khoản bằng mã nội bộ (`ADMIN_SIGNUP_CODE`).
4. Một email chỉ đăng ký một lần trong cùng sự kiện.
5. Chỉ sự kiện `PUBLISHED` mới được đăng ký.
6. Chỉ nhận đăng ký trong khoảng thời gian cho phép (`[registration_open_at, registration_close_at]`).
7. Không cho đăng ký khi sự kiện bị đóng thủ công (`registration_enabled = false`).
8. Không cho đăng ký khi hết suất (`confirmed_registrations >= capacity`).
9. Không cho vượt capacity khi có nhiều concurrent requests.
10. Capacity bắt buộc kiểm tra tại backend (trong transaction có lock).
11. Registration `CANCELLED` không tính vào capacity.
12. Không giảm `capacity` thấp hơn số runner hợp lệ (`CONFIRMED`) hiện tại.
13. Không xóa cứng registration (chỉ chuyển sang `CANCELLED`).
14. Không xóa cứng event đã có registration (sử dụng `ARCHIVED`).
15. Duplicate event không sao chép danh sách runner.
16. Duplicate event luôn có trạng thái ban đầu là `DRAFT`.
17. Không làm mất hoặc sai lệch câu trả lời cũ khi chỉnh sửa form.
18. Chỉ admin được xem danh sách và thông tin cá nhân runner.
19. Chỉ admin được export Excel.
20. Không triển khai Email Service.
21. Không triển khai Image Storage.
22. Không triển khai chức năng ngoài MVP.
23. MVP không cho đăng ký lại bằng email đã từng hủy trong cùng sự kiện.

### 2.2 Vòng đời Event Status & Quy tắc hiển thị công khai

| `events.status` | Hiển thị trên Homepage / `/events/[slug]`                                        | Cho phép đăng ký                      | Ghi chú                                        |
| --------------- | -------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------- |
| `DRAFT`         | Ẩn hoàn toàn (trả `404` trên public route)                                       | Không                                 | Trạng thái mặc định khi tạo mới / duplicate    |
| `PUBLISHED`     | Hiển thị công khai (`event_date >= now` -> Upcoming, `event_date < now` -> Past) | Tùy thuộc `Registration Availability` | Trạng thái duy nhất có thể mở đăng ký          |
| `ARCHIVED`      | Ẩn khỏi public portal (trả `404` trên public route)                              | Không                                 | Lưu trữ lịch sử trong Admin, thay thế xóa cứng |

### 2.3 Công thức tính Registration Availability & Remaining Slots

Trạng thái khả dụng đăng ký (`NOT_OPEN` | `OPEN` | `SOLD_OUT` | `CLOSED`) **được tính toán động (derived state)** ở server từ dữ liệu hiện tại, không lưu cột dư thừa để tránh lệch trạng thái.

```ts
remaining_slots = Math.max(0, event.capacity - confirmed_registrations);
```

Thứ tự ưu tiên xác định `registration_availability` cho sự kiện `PUBLISHED` tại thời điểm hiện tại `now` (UTC):

1. Nếu `event.status !== "PUBLISHED"` -> **`CLOSED`**
2. Nếu `event.registration_enabled === false` -> **`CLOSED`** _(đóng thủ công ưu tiên cao nhất; hủy runner không tự mở lại)_
3. Nếu `now > event.registration_close_at` -> **`CLOSED`** _(hết hạn đăng ký; hủy runner không tự mở lại)_
4. Nếu `now < event.registration_open_at` -> **`NOT_OPEN`**
5. Nếu `confirmed_registrations >= event.capacity` -> **`SOLD_OUT`**
6. Ngược lại -> **`OPEN`**

### 2.4 Quy tắc múi giờ (Timezone Policy)

- **Lưu trữ & tính toán:** Toàn bộ mốc thời gian (`event_date`, `registration_open_at`, `registration_close_at`, `created_at`, `updated_at`) lưu dạng `TIMESTAMPTZ` theo **UTC** trong PostgreSQL.
- **Hiển thị, gom nhóm thống kê & Export Excel:** Luôn chuyển sang múi giờ **`Asia/Ho_Chi_Minh` (`UTC+7`)**.

---

## 3. Kiến trúc Hệ thống (System Architecture)

### 3.1 Tổng quan kiến trúc Monolith tối giản

Ứng dụng triển khai dưới dạng **Single Next.js App Router Application** deploy trên Vercel, kết nối trực tiếp từ server-side tới **Neon PostgreSQL** thông qua **Prisma ORM** (`DATABASE_URL` pooled cho runtime, `DIRECT_URL` direct cho migrations). Không tách backend riêng, không thêm message queue hay cache server bên ngoài.

```mermaid
flowchart TD
    Runner["Runner (Mobile / Desktop)"] --> PublicUI["Public Pages (/, /events/[slug])"]
    Admin["Admin"] --> AdminUI["Admin Pages (/admin/*)"]

    PublicUI --> PublicAPI["Public Route Handlers (/api/events/*)"]
    AdminUI --> AuthGuard["Server Auth Guard (Auth.js + session_version)"]
    AuthGuard --> AdminAPI["Admin Route Handlers (/api/admin/*)"]
    AdminUI --> AuthAPI["Auth Route Handlers (/api/auth/*)"]

    PublicAPI --> Validation["Zod + Dynamic Form Schema Validation"]
    AdminAPI --> Validation
    AuthAPI --> Validation

    Validation --> Services["Service Layer (src/services/*)"]
    AdminAPI --> Excel["ExcelJS Generator (src/lib/excel.ts)"]
    Excel --> Services

    Services --> Prisma["Prisma Client (src/lib/db.ts)"]
    Prisma --> Postgres[("Neon PostgreSQL (JSONB + Row Locking)")]
```

### 3.2 Trách nhiệm từng lớp

1. **UI Layer (`src/app`, `src/components`):**
   - Server Components tải dữ liệu trực tiếp hoặc qua service cho trang cần SSR/SEO tốt (Homepage, Event Detail).
   - Client Components chỉ dùng cho phần tương tác (Dynamic Form, Form Builder, Filter/Search, Dialogs).
2. **Route Handlers (`src/app/api`):**
   - Tầng HTTP mỏng: kiểm tra rate limit / xác thực admin -> validate input bằng Zod -> gọi Service -> trả JSON chuẩn hoặc stream file `.xlsx`.
3. **Validation Layer (`src/lib/validations`):**
   - Định nghĩa schema Zod dùng chung; chứa trình sinh validator động từ `event.form_schema` (chặn trường lạ không có trong schema).
4. **Service Layer (`src/services`):**
   - Tập trung toàn bộ business rules, Prisma queries và PostgreSQL transactions.
   - Độc lập với HTTP `Request`/`Response` để dễ viết automated tests ở Phase 8.
5. **Data Layer (`prisma/`, `src/lib/db.ts`):**
   - Prisma Client singleton, schema, migrations và các constraint/index ở mức database.

### 3.3 Cơ chế Authentication & Vô hiệu hóa Session

- Sử dụng **Auth.js Credentials Provider** với chiến lược **JWT session** lưu trong cookie bảo mật (`HttpOnly`, `SameSite=Lax`, `Secure` ở production).
- **Admin Signup:** `POST /api/auth/register` kiểm tra `ADMIN_SIGNUP_CODE` ở server bằng `crypto.timingSafeEqual`, chuẩn hóa email (`trim().toLowerCase()`), hash password bằng `bcryptjs` (cost 12, hoặc Argon2id) và tạo bản ghi `admins` với `session_version = 1`.
- **Session Invalidation khi đổi mật khẩu:**
  - JWT lưu `adminId` và `sessionVersion`.
  - Helper server-side `requireAdmin()` đọc session từ Auth.js, sau đó đối chiếu `admins.session_version` trong database.
  - Khi admin đổi mật khẩu, hệ thống kiểm tra mật khẩu hiện tại, cập nhật `password_hash` và tăng `session_version = session_version + 1` trong cùng một câu lệnh update, đồng thời xóa session hiện tại và redirect về `/admin/login`.
  - Mọi session cũ mang `sessionVersion` trước đó sẽ bị `requireAdmin()` từ chối ngay lập tức (`401` / redirect `/admin/login`).

### 3.4 Đồng bộ hóa & Concurrency Control (PostgreSQL Event-Level Row Locking)

Để đảm bảo tuyệt đối không vượt capacity khi nhiều runner đăng ký đồng thời (ví dụ: còn 1 suất, 10 request cùng lúc) và tránh xung đột giữa runner với thao tác của admin, mọi thao tác ghi liên quan đến một sự kiện phải chạy trong `prisma.$transaction` và khóa dòng sự kiện tương ứng ngay đầu transaction:

```sql
SELECT id FROM events WHERE id = $1 FOR UPDATE
```

**4 luồng ghi bắt buộc dùng chung cơ chế lock này:**

| Luồng nghiệp vụ                                  | Hành động bên trong Transaction sau khi `FOR UPDATE`                                                                                                                                                                                                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Runner đăng ký**                            | Đọc lại `event` (`status`, `registration_enabled`, open/close time, `capacity`, `form_schema`) -> validate `answers` theo `form_schema` hiện tại -> đếm `CONFIRMED` -> xác nhận `confirmed < capacity` -> `INSERT` vào `registrations` (bắt lỗi unique `P2002` -> trả `409 DUPLICATE_REGISTRATION`). |
| **2. Admin sửa event / capacity / đóng-mở form** | Đếm `CONFIRMED` -> nếu cập nhật `capacity`, xác nhận `newCapacity >= confirmed` -> `UPDATE events`.                                                                                                                                                                                                  |
| **3. Admin cập nhật `form_schema`**              | Kiểm tra các `fieldId` và `optionId` đang có dữ liệu trong `registrations.answers` -> chặn xóa field/option đang dùng và chặn đổi `field.type` đã có dữ liệu -> `UPDATE events.form_schema`.                                                                                                         |
| **4. Admin hủy registration**                    | Xác nhận registration thuộc event và đang `CONFIRMED` -> `UPDATE registrations SET status = 'CANCELLED'`. Không tự thay đổi `registration_enabled`.                                                                                                                                                  |

Vì tất cả đều khóa cùng một dòng cha trong `events`, các transaction trên cùng một event được tuần tự hóa an toàn ở mức database, **không deadlock** và **không cần Redis/distributed lock**.

### 3.5 Bảo mật & Rate Limiting mức MVP

- **Basic Rate Limiting (`src/lib/rate-limit.ts`):** Áp dụng sliding-window rate limit ở server-side cho đăng ký runner (theo IP + event), admin login (theo IP + email) và admin register (theo IP).
- **Bảo vệ dữ liệu cá nhân:** Public endpoints chỉ trả metadata sự kiện và số liệu tổng (`capacity`, `confirmed_count`, `remaining_slots`), tuyệt đối không trả danh sách hay thông tin cá nhân runner.
- **No public cache cho Admin:** Mọi `/api/admin/*` đặt `Cache-Control: no-store`.
- **Chống XSS / Injection:** Prisma parameterized queries chống SQL injection; validate `banner_url` chỉ cho phép `http://` hoặc `https://`; sanitize công thức khi xuất Excel.
- **An toàn Log:** Không ghi password, token, `ADMIN_SIGNUP_CODE` hoặc PII runner vào logs.

---

## 4. Thiết kế Database (PostgreSQL + Prisma)

### 4.1 Sơ đồ quan hệ (ER Diagram)

```mermaid
erDiagram
    admins {
        uuid id PK
        string name
        string email UK
        string password_hash
        int session_version
        timestamptz created_at
        timestamptz updated_at
    }

    events {
        uuid id PK
        string title
        string slug UK
        text description
        string location
        timestamptz event_date
        int capacity
        EventStatus status
        boolean registration_enabled
        timestamptz registration_open_at
        timestamptz registration_close_at
        string banner_url
        jsonb form_schema
        timestamptz created_at
        timestamptz updated_at
    }

    registrations {
        uuid id PK
        uuid event_id FK
        string full_name
        string email
        string normalized_email
        jsonb answers
        RegistrationStatus status
        timestamptz created_at
        timestamptz updated_at
    }

    events ||--o{ registrations : "has many (onDelete: Restrict)"
```

### 4.2 Chi tiết các bảng

#### Bảng `admins`

| Column            | Type (PostgreSQL) | Constraints / Default       | Mô tả                                       |
| ----------------- | ----------------- | --------------------------- | ------------------------------------------- |
| `id`              | `UUID`            | `PK`, `@default(uuid())`    | Khóa chính                                  |
| `name`            | `VARCHAR(120)`    | `NOT NULL`                  | Họ và tên admin                             |
| `email`           | `VARCHAR(255)`    | `NOT NULL`, `UNIQUE`        | Email đã chuẩn hóa (`trim().toLowerCase()`) |
| `password_hash`   | `TEXT`            | `NOT NULL`                  | Mật khẩu đã hash (bcrypt/Argon2id)          |
| `session_version` | `INTEGER`         | `NOT NULL`, `DEFAULT 1`     | Tăng mỗi khi đổi mật khẩu để hủy session cũ |
| `created_at`      | `TIMESTAMPTZ`     | `NOT NULL`, `DEFAULT now()` | Thời gian tạo (UTC)                         |
| `updated_at`      | `TIMESTAMPTZ`     | `NOT NULL`                  | Thời gian cập nhật (UTC)                    |

#### Bảng `events`

| Column                  | Type (PostgreSQL) | Constraints / Default              | Mô tả                                        |
| ----------------------- | ----------------- | ---------------------------------- | -------------------------------------------- |
| `id`                    | `UUID`            | `PK`, `@default(uuid())`           | Khóa chính                                   |
| `title`                 | `VARCHAR(200)`    | `NOT NULL`                         | Tên sự kiện                                  |
| `slug`                  | `VARCHAR(120)`    | `NOT NULL`, `UNIQUE`               | Slug URL công khai (`/events/[slug]`)        |
| `description`           | `TEXT`            | `NOT NULL`, `DEFAULT ''`           | Mô tả sự kiện                                |
| `location`              | `VARCHAR(255)`    | `NOT NULL`                         | Địa điểm tổ chức                             |
| `event_date`            | `TIMESTAMPTZ`     | `NULL` *(bắt buộc khi tạo/publish)* | Ngày và giờ diễn ra sự kiện (UTC); `NULL` khi vừa duplicate để bắt buộc nhập lịch mới |
| `capacity`              | `INTEGER`         | `NOT NULL`, `CHECK (capacity > 0)`  | Số lượng runner tối đa                       |
| `status`                | `EventStatus`     | `NOT NULL`, `DEFAULT 'DRAFT'`       | `DRAFT` \| `PUBLISHED` \| `ARCHIVED`         |
| `registration_enabled`  | `BOOLEAN`         | `NOT NULL`, `DEFAULT false`         | Công tắc mở/đóng đăng ký thủ công (mặc định tắt) |
| `registration_open_at`  | `TIMESTAMPTZ`     | `NULL` *(bắt buộc khi tạo/publish)* | Thời điểm mở đăng ký (UTC)                   |
| `registration_close_at` | `TIMESTAMPTZ`     | `NULL` *(bắt buộc khi tạo/publish)* | Thời điểm đóng đăng ký (UTC)                 |
| `banner_url`            | `TEXT`            | `NULL`                              | URL banner (`http://` / `https://`) hoặc static path `/images/...` |
| `form_schema`           | `JSONB`           | `NOT NULL`, `DEFAULT '[]'`         | Cấu hình các câu hỏi động của sự kiện        |
| `created_at`            | `TIMESTAMPTZ`     | `NOT NULL`, `DEFAULT now()`        | Thời gian tạo (UTC)                          |
| `updated_at`            | `TIMESTAMPTZ`     | `NOT NULL`                         | Thời gian cập nhật (UTC)                     |

#### Bảng `registrations`

| Column             | Type (PostgreSQL)    | Constraints / Default                                 | Mô tả                                                               |
| ------------------ | -------------------- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| `id`               | `UUID`               | `PK`, `@default(uuid())`                              | Khóa chính                                                          |
| `event_id`         | `UUID`               | `NOT NULL`, `FK -> events(id)` (`ON DELETE RESTRICT`) | Khóa ngoại tới sự kiện (chặn xóa cứng event đã có runner)           |
| `full_name`        | `VARCHAR(150)`       | `NOT NULL`                                            | System field: Họ và tên runner                                      |
| `email`            | `VARCHAR(255)`       | `NOT NULL`                                            | System field: Email runner (đã trim)                                |
| `normalized_email` | `VARCHAR(255)`       | `NOT NULL`                                            | Email chuẩn hóa (`trim().toLowerCase()`)                            |
| `answers`          | `JSONB`              | `NOT NULL`, `DEFAULT '{}'`                            | Câu trả lời cho các dynamic fields (không chứa `full_name`/`email`) |
| `status`           | `RegistrationStatus` | `NOT NULL`, `DEFAULT 'CONFIRMED'`                     | `CONFIRMED` \| `CANCELLED`                                          |
| `created_at`       | `TIMESTAMPTZ`        | `NOT NULL`, `DEFAULT now()`                           | Thời gian đăng ký (UTC)                                             |
| `updated_at`       | `TIMESTAMPTZ`        | `NOT NULL`                                            | Thời gian cập nhật (UTC)                                            |

### 4.3 Enums, Unique Constraints & Indexes

- **Enums:**
  - `EventStatus`: `DRAFT`, `PUBLISHED`, `ARCHIVED`
  - `RegistrationStatus`: `CONFIRMED`, `CANCELLED`
- **Unique Constraints:**
  - `admins(email)`
  - `events(slug)`
  - `registrations(event_id, normalized_email)` _(đảm bảo cả chống trùng email lẫn không cho đăng ký lại bằng email đã hủy)_
- **Indexes:**
  - `registrations(event_id, status)` _(đếm `CONFIRMED`, lọc theo trạng thái)_
  - `registrations(event_id, created_at)` _(phân trang theo thời gian đăng ký, thống kê theo ngày)_
  - _(Khuyến nghị nhẹ ở Phase 1)_ `events(status, event_date)` _(truy vấn Homepage Upcoming/Past events)_

### 4.4 Cấu trúc JSONB cho `form_schema` và `answers`

#### System Fields vs Custom Fields

- **System Fields mặc định:** `full_name` (Họ và tên, `type: "text"`, `isSystem: true`, `required: true`) và `email` (Email, `type: "email"`, `isSystem: true`, `required: true`). Được khởi tạo sẵn trong `events.form_schema` khi tạo sự kiện để Admin có thể tùy biến tiêu đề/mô tả/placeholder và thay đổi thứ tự hiển thị, nhưng luôn bị khóa xóa, khóa đổi loại và khóa bỏ bắt buộc. Khi runner gửi đăng ký, `full_name` và `email` luôn lưu ở cột riêng của bảng `registrations` (`full_name`, `email`, `normalized_email`) và **tuyệt đối không nhân bản** trong `registrations.answers`.
- **Cấu trúc chuẩn trong `events.form_schema` (Phase 5):** Object `{ version: 1, fields: FormField[] }` với tối đa 30 custom fields (tối đa 30 options mỗi câu hỏi lựa chọn). Các sự kiện legacy Phase 4 có mảng `[]` hoặc mảng field cũ được chuẩn hóa an toàn bởi `normalizeStoredFormSchema()` mà không làm mất dữ liệu.

```ts
export type FormFieldType =
  | "text"      // Short Text
  | "textarea"  // Long Text
  | "email"     // Email
  | "phone"     // Phone (luôn lưu dạng string giữ số 0 đầu)
  | "number"    // Number
  | "radio"     // Single Choice
  | "select"    // Dropdown
  | "checkbox"  // Multiple Choice
  | "date";     // Date (YYYY-MM-DD)

export interface FormFieldOption {
  id: string;    // Stable UUID, không phụ thuộc label
  label: string; // Nhãn hiển thị
}

export interface FormSchema {
  version: 1;
  fields: FormField[]; // Discriminated union theo `type` (validation & options type-safe)
}
```

#### Cấu trúc `registrations.answers`

Map theo stable `field.id` của các custom fields (`isSystem: false`):

```json
{
  "fld_phone": "0901234567",
  "fld_distance": "opt_5k",
  "fld_shirt_size": "opt_m",
  "fld_interests": ["opt_pace_6", "opt_coffee"],
  "fld_age": 26,
  "fld_note": "Lần đầu chạy cùng WAVE"
}
```

- `text`, `textarea`, `email`, `phone`, `date` -> `string` (chuỗi ngày `YYYY-MM-DD` cho `date`; giữ chuỗi gốc cho `phone` để không mất số `0` đầu).
- `number` -> `number`.
- `radio`, `select` -> `string` (lưu `option.id`).
- `checkbox` -> `string[]` (mảng `option.id`).
- Trường optional không điền -> lược bỏ khỏi object; unknown keys và system keys (`full_name`, `email`) bị từ chối trong `answers`.

#### Quy tắc bảo toàn dữ liệu & Concurrency khi sửa Form Schema

Khi Admin gọi `PUT /api/admin/events/[id]/form`:

1. Hệ thống khóa dòng sự kiện bằng `withEventLock` (`SELECT id FROM events WHERE id = $1::uuid FOR UPDATE`) và đối chiếu `expectedRevision` với `events.updated_at` (trả `409 FORM_VERSION_CONFLICT` nếu có phiên làm việc khác vừa cập nhật trước đó).
2. Hệ thống đếm `registrations` và dùng truy vấn JSONB aggregation trực tiếp trên PostgreSQL (không load toàn bộ rows về ứng dụng) để xác định `answeredCountsByField` và `usedOptionIdsByField`.
3. Khi `totalRegistrations > 0`:
   - **Cấm xóa** bất kỳ `field.id` nào đã có câu trả lời.
   - **Cấm đổi `field.type`** của bất kỳ field hiện có nào.
   - **Cấm đổi nội dung (`label`)** của câu hỏi đã có câu trả lời hoặc option đã được chọn.
   - **Cấm xóa `option.id`** đã được chọn trong bất kỳ câu trả lời nào.
   - **Cấm chuyển optional -> required** nếu dữ liệu đăng ký cũ chưa có đủ câu trả lời, và **cấm thêm câu hỏi mới ở chế độ required**.
   - **Được phép** thay đổi thứ tự (`order`), sửa `description`/`placeholder`, thêm câu hỏi mới ở chế độ optional, thêm option mới, hoặc xóa field/option chưa có dữ liệu.

---

## 5. Thiết kế API Routes

### 5.1 Chuẩn Response & Error Format

```ts
// Thành công
type ApiSuccess<T> = {
  data: T;
  meta?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

// Lỗi
type ApiError = {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
};
```

Các mã lỗi chuẩn chính:
`UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `EVENT_NOT_FOUND` (404), `VALIDATION_ERROR` (400/422), `INVALID_FORM_SCHEMA` (400), `INVALID_SIGNUP_CODE` (403), `DUPLICATE_EMAIL` (409), `DUPLICATE_SLUG` (409), `DUPLICATE_REGISTRATION` (409), `CAPACITY_CONFLICT` (409), `FORM_SCHEMA_CONFLICT` (409), `FORM_VERSION_CONFLICT` (409), `EVENT_HAS_REGISTRATIONS` (409), `REGISTRATION_NOT_OPEN` (409), `REGISTRATION_CLOSED` (409), `SOLD_OUT` (409), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500).

### 5.2 Authentication APIs (Phase 3)

| Method       | Route                         | Auth                         | Mô tả                                                                                                                                  |
| ------------ | ----------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`       | `/api/auth/register`          | Public + `ADMIN_SIGNUP_CODE` | Đăng ký tài khoản Admin mới. Rate-limited. Validate input + mã nội bộ + email trùng -> hash password -> tạo admin.                     |
| `GET`/`POST` | `/api/auth/[...nextauth]`     | Public                       | Auth.js Credentials Login, Logout, Session. Áp dụng giới hạn số lần đăng nhập thất bại cơ bản.                                         |
| `POST`       | `/api/admin/account/password` | Admin (`requireAdmin`)       | Đổi mật khẩu hiện tại -> validate current/new password -> cập nhật `password_hash` + tăng `session_version` -> vô hiệu hóa session cũ. |

### 5.3 Public APIs (Phase 6 — Không lộ PII Runner)

| Method | Route                              | Auth                  | Mô tả                                                                                                                                                                                                                |
| ------ | ---------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/events`                      | Public                | Danh sách sự kiện `PUBLISHED` (phân loại `upcoming` và `past` theo `event_date`), kèm `confirmed_count`, `remaining_slots`, `registration_availability`.                                                             |
| `GET`  | `/api/events/[slug]`               | Public                | Chi tiết sự kiện `PUBLISHED` theo slug, gồm `form_schema`, `confirmed_count`, `remaining_slots`, `registration_availability`. Trả `404` nếu không tồn tại hoặc `DRAFT`/`ARCHIVED`.                                   |
| `POST` | `/api/events/[slug]/registrations` | Public (Rate-limited) | Gửi đăng ký runner. Validate system fields + dynamic answers (từ chối unknown keys), khóa dòng event (`FOR UPDATE`), kiểm tra availability & capacity, lưu registration. Chỉ trả xác nhận của chính đăng ký vừa tạo. |

### 5.4 Admin APIs (Phases 4, 5, 7 — Bắt buộc `requireAdmin()` + `Cache-Control: no-store`)

| Method   | Route                                                          | Lock Event? | Mô tả                                                                                                                                                                                     |
| -------- | -------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/admin/dashboard`                                         | Không       | Thống kê tổng quan: tổng số sự kiện, tổng runner `CONFIRMED`, sự kiện đang mở đăng ký, tổng suất / đã đăng ký / còn lại / tiến độ.                                                        |
| `GET`    | `/api/admin/events`                                            | Không       | Danh sách tất cả sự kiện cho Admin, hỗ trợ `search`, `status`, `registrationStatus`, `sortBy`, `sortOrder`, `page`, `pageSize` kèm số lượng đã đăng ký.                                   |
| `POST`   | `/api/admin/events`                                            | Không       | Tạo sự kiện mới (validate title, unique slug, capacity > 0, event date, open < close <= event_date; mặc định `DRAFT` và `registration_enabled = false`).                                  |
| `GET`    | `/api/admin/events/[id]`                                       | Không       | Chi tiết sự kiện + số liệu đăng ký.                                                                                                                                                       |
| `PATCH`  | `/api/admin/events/[id]`                                       | **Có**      | Cập nhật thông tin sự kiện, lịch và `capacity` (chặn nhỏ hơn `CONFIRMED`, khóa `slug` sau khi publish, giữ nguyên `form_schema` và registrations).                                        |
| `POST`   | `/api/admin/events/[id]/duplicate`                             | Không       | Sao chép thông tin sự kiện + `form_schema` sang ID mới, slug mới, `status = DRAFT`, `registration_enabled = false`, để trống lịch chạy/đăng ký để admin nhập mới, không sao chép runner. |
| `POST`   | `/api/admin/events/[id]/publish`                               | **Có**      | Kiểm tra thông tin/lịch hợp lệ và chuyển `DRAFT -> PUBLISHED` (không tự động mở đăng ký).                                                                                                 |
| `POST`   | `/api/admin/events/[id]/unpublish`                             | **Có**      | Chuyển `PUBLISHED -> DRAFT` và đóng đăng ký, giữ nguyên registrations hiện có.                                                                                                            |
| `POST`   | `/api/admin/events/[id]/archive`                               | **Có**      | Chuyển sang `ARCHIVED` và đóng đăng ký (không hard-delete dữ liệu).                                                                                                                       |
| `POST`   | `/api/admin/events/[id]/registration/open`                     | **Có**      | Bật `registration_enabled = true` (chỉ khi `PUBLISHED`, còn suất, chưa quá hạn và `form_schema` hợp lệ).                                                                                  |
| `POST`   | `/api/admin/events/[id]/registration/close`                    | **Có**      | Đặt `registration_enabled = false`, không ảnh hưởng registrations hiện có.                                                                                                                |
| `GET`    | `/api/admin/events/[id]/form`                                  | Không       | Lấy `form_schema` chuẩn hóa, `revision` (`updated_at`) và thông tin toàn vẹn dữ liệu (`totalRegistrations`, `usedFieldIds`, `answeredCountsByField`, `usedOptionIdsByField`).            |
| `PUT`    | `/api/admin/events/[id]/form`                                  | **Có**      | Kiểm tra optimistic concurrency (`expectedRevision`), validate Zod schema, kiểm tra data integrity trên JSONB và lưu `form_schema`.                                                       |
| `GET`    | `/api/admin/events/[id]/stats`                                 | Không       | Thống kê chi tiết theo sự kiện: tổng suất, đã đăng ký, còn lại, tiến độ, đăng ký theo ngày (`Asia/Ho_Chi_Minh`), thống kê theo từng câu hỏi phân loại (`radio`, `dropdown`, `checkbox`).  |
| `GET`    | `/api/admin/events/[id]/registrations`                         | Không       | Danh sách runner theo event, hỗ trợ `search` (tên/email), `status`, filter dynamic answers (`answer[fieldId]=value`), `sortBy`, `sortOrder`, phân trang server-side (`page`, `pageSize`). |
| `GET`    | `/api/admin/events/[id]/registrations/[registrationId]`        | Không       | Xem chi tiết một registration.                                                                                                                                                            |
| `PATCH`  | `/api/admin/events/[id]/registrations/[registrationId]/cancel` | **Có**      | Hủy registration (`status = CANCELLED`), không xóa cứng, không tự mở lại form đã đóng thủ công/hết hạn.                                                                                   |
| `GET`    | `/api/admin/events/[id]/registrations/export`                  | Không       | Xuất `.xlsx` bằng ExcelJS cho toàn bộ runner khớp `search` & filter hiện tại (**không** giới hạn theo pagination), tải trực tiếp về máy, không lưu cloud storage.                         |

### 5.5 Quy cách Export Excel (`.xlsx`)

- **Tên file:** `WAVE_[event-slug]_[YYYY-MM-DD].xlsx` _(ngày theo múi giờ `Asia/Ho_Chi_Minh`. Lưu ý: trong `todo.md` dòng 675 hiển thị `WAVE_[event-slug]_[YYYY-MM-DD].xlsx`do Markdown chuyển dấu`\_`thành`_`; tên file thực tế dùng dấu gạch dưới `\_` để hợp lệ trên mọi hệ điều hành).\*
- **Thứ tự cột:** `STT` | `Họ và tên` | `Email` | `[Các dynamic form columns theo thứ tự order]` | `Trạng thái` | `Thời gian đăng ký (Asia/Ho_Chi_Minh)`.
- **Định dạng workbook:** In đậm & tô nền header, Freeze dòng 1 (`views: [{ state: 'frozen', ySplit: 1 }]`), bật Auto Filter toàn bảng, tự động tính độ rộng cột theo nội dung (có min/max hợp lý), hỗ trợ đầy đủ tiếng Việt UTF-8.
- **Định dạng giá trị đặc biệt:**
  - Trường `phone`: định dạng ô kiểu Text (`numFmt = "@"`), giữ nguyên số `0` đầu tiên (ví dụ `0901234567`).
  - Trường `radio` / `dropdown`: map `option.id` sang `option.label` hiện tại (fallback giá trị gốc nếu cần).
  - Trường `checkbox` (nhiều lựa chọn): map từng `option.id` sang `option.label` và nối bằng `", "`.
  - **Chống Spreadsheet Formula Injection:** Mọi giá trị chuỗi bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, hoặc `\r` đều được chèn tiền tố dấu nháy đơn `'` trước khi ghi vào ô Excel.

---

## 6. Thiết kế Giao diện & Routes (UI Architecture)

### 6.1 Định hướng WAVE Design System (Phase 2)

- **Phong cách:** Sporty, Minimalist, Modern, Street Running Culture, Editorial Design, Bold Typography, Strong Visual Hierarchy.
- **Nhận diện thương hiệu chính thức (từ brand assets `Foam on Tide.png` & `White on transparent.png`):**
  - **Tide (Primary):** `#0036FF` (Hover `#002AD1`, Soft tint `#EEF2FF`, Border `#C7D4FF`)
  - **Foam (Background):** `#FFFFFF`
  - **Asphalt Ink (Foreground):** `#0A0D14`
  - **Slate Surface:** `#F4F6FA` · **Border:** `#E2E7F0` · **Muted Foreground:** `#525D73`
  - **Typography:** `Space Grotesk` (Display/Editorial Headings), `Plus Jakarta Sans` (Body/UI tiếng Việt), `JetBrains Mono` (`tabular-nums` cho số suất, cự ly, ngày giờ).
  - **Static Brand Assets (`public/images/`):** `wave-foam-on-tide.png`, `wave-white-transparent.png`, `wave-wordmark-tide.png`, `wave-wordmark-white.png`, `wave-wordmark-dark.png`, cùng `src/app/icon.png`.
- **Ưu tiên:** Mobile-first (tối ưu trải nghiệm mở link từ Instagram), không lạm dụng gradient/glassmorphism/shadow/animation, đạt accessibility cơ bản (`<main>`, `<header>`, `<nav>`, `<h1>`, skip-to-content, `<label htmlFor>`, `aria-*`, focus ring rõ).
- **Tách biệt layout:** Public UI và Admin UI sử dụng route groups riêng (`(public)` và `admin/(protected)`). Sidebar Admin giữ tối giản 3 mục (`Dashboard`, `Events`, `Settings`); Runner Management nằm trong từng event.

### 6.2 Sơ đồ Page Routes

| Route                              | Layout          | Quyền truy cập          | Mục đích                                                                                   |
| ---------------------------------- | --------------- | ----------------------- | ------------------------------------------------------------------------------------------ |
| `/`                                | Public          | Công khai               | Homepage WAVE: Hero, giới thiệu cộng đồng, Upcoming Events, Past Events, CTA Join the WAVE |
| `/events`                          | Public          | Công khai               | Danh sách toàn bộ sự kiện công khai (lọc theo Sắp diễn ra / Đang mở / Đã diễn ra, tìm kiếm) |
| `/events/[slug]`                   | Public          | Công khai               | Chi tiết sự kiện, Registration Progress, trạng thái đăng ký, Dynamic Registration Form     |
| `/admin/login`                     | Auth Minimal    | Công khai               | Đăng nhập Admin                                                                            |
| `/admin/register`                  | Auth Minimal    | Công khai (+ mã nội bộ) | Đăng ký Admin mới                                                                          |
| `/admin`                           | Admin Protected | Admin                   | Dashboard tổng quan & số liệu đăng ký                                                      |
| `/admin/events`                    | Admin Protected | Admin                   | Quản lý danh sách sự kiện, tìm kiếm, lọc trạng thái, duplicate, archive                    |
| `/admin/events/new`                | Admin Protected | Admin                   | Tạo sự kiện mới                                                                            |
| `/admin/events/[id]`               | Admin Protected | Admin                   | Chi tiết sự kiện & thống kê đăng ký (theo thời gian & câu hỏi phân loại)                   |
| `/admin/events/[id]/edit`          | Admin Protected | Admin                   | Chỉnh sửa thông tin sự kiện, capacity, thời gian, publish/unpublish, mở/đóng đăng ký       |
| `/admin/events/[id]/form`          | Admin Protected | Admin                   | Dynamic Form Builder + Preview dùng chung `DynamicFormRenderer`                            |
| `/admin/events/[id]/registrations` | Admin Protected | Admin                   | Danh sách runner, cột động, tìm kiếm, lọc, xem chi tiết, hủy đăng ký, Export Excel         |
| `/admin/settings/password`         | Admin Protected | Admin                   | Đổi mật khẩu Admin                                                                         |

### 6.3 Component tái sử dụng trọng tâm

- **`DynamicFormRenderer` (`src/components/forms/dynamic-form-renderer.tsx`):** Dùng chung cho cả **Admin Form Preview (Phase 5)** và **Runner Registration Form (Phase 6)**. Luôn render 2 system fields (`Họ và tên`, `Email`) cố định ở đầu, tiếp theo là các dynamic fields theo `order`, hiển thị trạng thái bắt buộc, options và lỗi validation từng trường.
- **Trạng thái trang đăng ký (7 states):** `Registration Success`, `Sold Out`, `Registration Closed`, `Registration Not Open`, `Event Not Found`, `Duplicate Registration`, `Server Error`.

---

## 7. Cấu trúc Thư mục & Coding Conventions

### 7.1 Cấu trúc thư mục dự án (Khởi tạo ở Phase 1)

```text
wave-hub/
├── prisma/
│   ├── schema.prisma               # Models: Admin, Event, Registration + Enums + Indexes
│   └── migrations/                 # Lịch sử Prisma migrations
├── public/
│   └── images/                     # Logo WAVE & static assets
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── layout.tsx          # Public Navbar + Footer
│   │   │   ├── page.tsx            # Homepage
│   │   │   └── events/
│   │   │       ├── page.tsx        # Event Listing
│   │   │       └── [slug]/page.tsx # Event Detail & Registration Form
│   │   ├── not-found.tsx           # Branded 404 / Event Not Found page
│   │   ├── icon.png                # WAVE Tide favicon
│   │   ├── admin/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── (protected)/
│   │   │       ├── layout.tsx      # Server requireAdmin() + Admin Sidebar/Header
│   │   │       ├── page.tsx        # Admin Dashboard
│   │   │       ├── events/
│   │   │       │   ├── page.tsx
│   │   │       │   ├── new/page.tsx
│   │   │       │   └── [id]/
│   │   │       │       ├── page.tsx
│   │   │       │       ├── edit/page.tsx
│   │   │       │       ├── form/page.tsx
│   │   │       │       └── registrations/page.tsx
│   │   │       └── settings/password/page.tsx
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/route.ts
│   │   │   │   └── register/route.ts
│   │   │   ├── events/
│   │   │   │   ├── route.ts
│   │   │   │   └── [slug]/
│   │   │   │       ├── route.ts
│   │   │   │       └── registrations/route.ts
│   │   │   └── admin/
│   │   │       ├── account/password/route.ts
│   │   │       ├── dashboard/route.ts
│   │   │       └── events/
│   │   │           ├── route.ts
│   │   │           └── [id]/
│   │   │               ├── route.ts
│   │   │               ├── duplicate/route.ts
│   │   │               ├── form/route.ts
│   │   │               ├── stats/route.ts
│   │   │               └── registrations/
│   │   │                   ├── route.ts
│   │   │                   ├── export/route.ts
│   │   │                   └── [registrationId]/
│   │   │                       ├── route.ts
│   │   │                       └── cancel/route.ts
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                     # shadcn/ui components
│   │   ├── shared/                 # Loading, Empty, Error, Success, ConfirmDialog, Pagination
│   │   ├── public/                 # PublicNavbar, MobileNav, Hero, EventCard, RegistrationStatus, Footer
│   │   ├── admin/                  # AdminSidebar, AdminHeader, Breadcrumb, StatCard, DataTable
│   │   └── forms/                  # DynamicFormRenderer, FormBuilder
│   ├── lib/
│   │   ├── db.ts                   # Prisma Client singleton
│   │   ├── utils.ts                # shadcn/ui className helper (cn)
│   │   ├── auth.ts                 # Auth.js config, requireAdmin(), password hash/verify
│   │   ├── env.ts                  # Validate env variables (server-only)
│   │   ├── date.ts                 # UTC <-> Asia/Ho_Chi_Minh helpers
│   │   ├── excel.ts                # ExcelJS builder + formula-injection sanitizer
│   │   ├── rate-limit.ts           # Basic server-side rate limiter
│   │   ├── errors.ts               # Domain error classes + HTTP response mapper
│   │   └── validations/            # Zod schemas (auth, event, form-schema, registration)
│   ├── services/                   # Business logic & Prisma transactions
│   │   ├── auth.service.ts
│   │   ├── event.service.ts
│   │   ├── form.service.ts
│   │   └── registration.service.ts
│   └── types/                      # Shared TypeScript definitions
├── tests/                          # Unit & integration tests (Phase 8)
├── scripts/
│   └── check-db.ts                 # Script kiểm tra kết nối PostgreSQL & 3 bảng chính
├── tests/                          # Unit & integration tests (Vitest)
├── .env.example
├── .gitignore
├── .nvmrc
├── components.json                 # Cấu hình shadcn/ui
├── vitest.config.ts                # Cấu hình Vitest
├── AGENTS.md
├── PLAN.md
├── README.md
└── todo.md
```

### 7.2 Import Alias & Conventions tóm tắt

### 7.2 Import Alias, Phiên bản nền tảng & Conventions tóm tắt

- Import alias: `@/*` trỏ về `./src/*`.
- **Ghi chú chọn phiên bản ổn định (Phase 1):**
  - `next@15.5.29` + `react@19` + `tailwindcss@4` + `shadcn/ui`: nền tảng ổn định, tương thích sẵn với Auth.js v5 (Phase 3) và Vercel.
  - `prisma@6.19.3` & `@prisma/client@6.19.3`: tránh bản prerelease `8.0.0-rc` và tránh boilerplate driver adapter không cần thiết cho MVP.
  - `typescript@^5.9.3` & `eslint@^9.39.5` (chạy trực tiếp `eslint .`): tránh xung đột peer dependency giữa TypeScript 7 và `eslint-config-next`.
  - `vitest@^3.2.7`: runner test gọn nhẹ, hỗ trợ trực tiếp TypeScript và alias `@/*`.
- Chi tiết toàn bộ Coding Conventions (TypeScript strict, naming, error handling, logging, security, DB safety, quy trình phase) được quy định bắt buộc trong [`AGENTS.md`](./AGENTS.md).

---

## 8. Lộ trình Triển khai theo Phase

Mỗi phase được triển khai độc lập, kiểm chứng theo Acceptance Criteria trong [`todo.md`](./todo.md), và **chỉ chuyển sang phase kế tiếp sau khi người dùng xác nhận**.

| Phase       | Mục tiêu chính                   | Đầu ra trọng tâm                                                                                                                                                   | Phụ thuộc     |
| ----------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| **Phase 0** | Project Planning                 | `README.md`, `AGENTS.md`, `PLAN.md`, `todo.md`, repository `wave-hub`                                                                                              | —             |
| **Phase 1** | Project Setup & Database         | Khởi tạo Next.js + TS + Tailwind + shadcn/ui, Prisma schema 3 bảng, migration lên Neon PostgreSQL dev, `.env.example`, scripts `lint`/`typecheck`/`test`/`build`   | Phase 0       |
| **Phase 2** | WAVE Design System & Layout      | Brand tokens, Public Layout, Admin Layout, Shared UI components, responsive mobile-first                                                                           | Phase 1       |
| **Phase 3** | Basic Admin Authentication       | `/admin/register`, `/admin/login`, logout, `/admin/settings/password`, `session_version`, server-side `requireAdmin()`                                             | Phase 1–2     |
| **Phase 4** | Event Management                 | CRUD event, Duplicate, Publish/Unpublish/Archive, mở/đóng đăng ký, validation capacity & registration time                                                         | Phase 3       |
| **Phase 5** | Dynamic Form Builder             | Form Builder 9 field types, stable IDs, bảo toàn dữ liệu cũ, `DynamicFormRenderer` dùng chung                                                                      | Phase 4       |
| **Phase 6** | Runner Portal & Registration     | Homepage, `/events/[slug]`, dynamic registration, transaction `FOR UPDATE` locking, rate limiting, 7 registration states                                           | Phase 2, 4, 5 |
| **Phase 7** | Runner Management & Export Excel | Dashboard thống kê, bảng runner động, search/filter/pagination, soft-cancel, Export `.xlsx` bằng ExcelJS                                                           | Phase 4–6     |
| **Phase 8** | Testing & Security               | Unit/integration/concurrency tests, security review checklist, UI/UX & code quality audit                                                                          | Phase 1–7     |
| **Phase 9** | Deployment & Release             | Production Neon PostgreSQL + TLS/pooling/backup, Vercel deploy, production E2E check, Admin Guide, Release MVP v1.0                                                | Phase 8       |

---

## 9. Rủi ro Kỹ thuật chính & Giải pháp Tối giản

| Rủi ro                                                               | Ảnh hưởng                                                               | Giải pháp đơn giản trong MVP                                                                                                                                       |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Race condition khi nhiều runner đăng ký cùng lúc**                 | Vượt capacity cho phép                                                  | Khóa dòng sự kiện bằng `SELECT id FROM events WHERE id = $1 FOR UPDATE` trong Prisma transaction cho mọi thao tác đăng ký, đổi capacity, đóng form và hủy đăng ký. |
| **Admin sửa/xóa câu hỏi sau khi đã có runner đăng ký**               | Mất hoặc sai lệch câu trả lời cũ, vỡ bảng/Excel                         | Dùng stable `field.id` và `option.id` (không dùng label làm key); backend khóa xóa field/option và cấm đổi `field.type` khi đã có dữ liệu.                         |
| **Spreadsheet Formula Injection & mất số `0` SĐT khi xuất Excel**    | Nguy cơ thực thi công thức độc hại khi admin mở file; sai số điện thoại | Prefix `'` cho chuỗi bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r`; định dạng cột `phone` kiểu text (`@`).                                                           |
| **Mật khẩu bị lộ hoặc admin đổi mật khẩu nhưng session cũ vẫn sống** | Lỗ hổng bảo mật tài khoản quản trị                                      | Lưu `session_version` trong bảng `admins`, đối chiếu ở `requireAdmin()`, tăng `session_version` ngay khi đổi mật khẩu.                                             |
| **Giới hạn kết nối & cold start trên Neon Serverless**               | Lỗi connection exhaustion trên Vercel hoặc chậm khi compute wake-up     | Dùng Prisma singleton + Neon Pooled URL (`DATABASE_URL`) cho runtime, Direct URL (`DIRECT_URL`) cho migration; kiểm tra plan, branch/backup và restore ở Phase 9. |
| **In-memory rate limiting trên Vercel Serverless**                   | Giới hạn chỉ mang tính tương đối giữa các serverless instances          | Phù hợp với yêu cầu "basic rate limiting" của MVP; kết hợp unique constraint database và UI anti-double-submit để bảo vệ toàn vẹn dữ liệu mà không cần thêm Redis. |
