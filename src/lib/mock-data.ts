/**
 * PHASE 2 UI MOCK DATA ONLY
 * ---------------------------------------------------------------------------
 * Used exclusively to demonstrate WAVE Hub layouts and states during Phase 2.
 * NEVER persist this data into PostgreSQL and NEVER import it in Phase 4+
 * production API routes or services.
 */

import type { DynamicFormField } from "@/types/form";

export type MockEventStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type MockRegistrationAvailability =
  | "NOT_OPEN"
  | "OPEN"
  | "SOLD_OUT"
  | "CLOSED";
export type MockRegistrationStatus = "CONFIRMED" | "CANCELLED";

export interface MockEvent {
  id: string;
  slug: string;
  edition: string;
  title: string;
  shortDescription: string;
  description: string;
  distances: string[];
  location: string;
  meetingPoint: string;
  mapUrl?: string;
  eventDateUtc: string;
  registrationOpenUtc: string;
  registrationCloseUtc: string;
  capacity: number;
  registeredCount: number;
  remainingSlots: number;
  status: MockEventStatus;
  registrationEnabled: boolean;
  availability: MockRegistrationAvailability;
  isPast: boolean;
  highlights: string[];
}

export interface MockRegistration {
  id: string;
  eventId: string;
  fullName: string;
  email: string;
  phone: string;
  distance: string;
  paceGroup: string;
  shirtSize: string;
  status: MockRegistrationStatus;
  createdAtUtc: string;
}

export const MOCK_FORM_FIELDS: DynamicFormField[] = [
  {
    id: "fld_phone",
    label: "Số điện thoại liên hệ",
    type: "phone",
    placeholder: "0905 123 456",
    description: "Dùng để team WAVE liên hệ hỗ trợ trước và trong buổi chạy.",
    required: true,
    order: 0,
  },
  {
    id: "fld_distance",
    label: "Cự ly tham gia",
    type: "radio",
    description: "Chọn cự ly phù hợp với thể lực hiện tại của bạn.",
    required: true,
    order: 1,
    options: [
      { id: "opt_5k", label: "5KM — Social Easy Pace" },
      { id: "opt_10k", label: "10KM — Danang Tempo Loop" },
    ],
  },
  {
    id: "fld_pace",
    label: "Nhóm Pace dự kiến",
    type: "dropdown",
    placeholder: "Chọn nhóm pace của bạn",
    required: true,
    order: 2,
    options: [
      { id: "opt_pace_530", label: "Sub 5:30 / km (Fast Pack)" },
      { id: "opt_pace_630", label: "6:00 – 6:30 / km (Main Pack)" },
      { id: "opt_pace_730", label: "7:00+ / km (Party Pace & Newbies)" },
    ],
  },
  {
    id: "fld_activities",
    label: "Hoạt động sau buổi chạy",
    type: "checkbox",
    description: "Giúp team WAVE chuẩn bị nước và không gian kết nối tại ONUS.",
    required: false,
    order: 3,
    options: [
      { id: "opt_stretch", label: "Giãn cơ & Mobility cùng team WAVE" },
      { id: "opt_coffee", label: "Giao lưu kết nối & cà phê sáng tại ONUS" },
    ],
  },
  {
    id: "fld_note",
    label: "Ghi chú cho ban tổ chức (nếu có)",
    type: "long_text",
    placeholder: "Ví dụ: Lần đầu chạy cùng WAVE Danang, cần hỗ trợ gửi đồ...",
    required: false,
    order: 4,
  },
];

export const MOCK_EVENTS: MockEvent[] = [
  {
    id: "evt-vol-12",
    slug: "wave-social-run-20-12",
    edition: "SUN 20.12",
    title: "WAVE Social Run — ONUS Danang",
    shortDescription:
      "Buổi Social Run tháng 12 cự ly 5KM tại ONUS Private Fitness, Đảo Xanh, Đà Nẵng — có pacer dẫn nhịp và kết nối sau run.",
    description:
      "WAVE Social Run Chủ nhật 20.12 xuất phát từ ONUS Private Fitness (9 Đảo Xanh 3, Hòa Cường, Đà Nẵng). Đúng tinh thần Beyond Running — WE FLOW · WE CONNECT · WE WAVE — buổi chạy cự ly 5KM mở rộng cho cả người mới bắt đầu lẫn hybrid athlete, có pacer dẫn tốc, giãn cơ phục hồi và giao lưu ngay sau khi về đích.",
    distances: ["5KM"],
    location: "ONUS Private Fitness — 9 Đảo Xanh 3, Hòa Cường, Đà Nẵng",
    meetingPoint: "Sảnh ONUS Private Fitness · Check-in từ 05:15",
    mapUrl:
      "https://www.google.com/maps/search/?api=1&query=ONUS+Private+Fitness+9+Dao+Xanh+3+Hoa+Cuong+Da+Nang",
    eventDateUtc: "2026-12-19T22:30:00.000Z", // Chủ nhật 20/12/2026 05:30 ICT
    registrationOpenUtc: "2026-12-01T02:00:00.000Z",
    registrationCloseUtc: "2026-12-18T16:59:00.000Z",
    capacity: 100,
    registeredCount: 78,
    remainingSlots: 22,
    status: "PUBLISHED",
    registrationEnabled: true,
    availability: "OPEN",
    isPast: false,
    highlights: [
      "Cự ly 5KM thân thiện với mọi trình độ — xuất phát tại ONUS Private Fitness (9 Đảo Xanh 3, Hòa Cường, Đà Nẵng)",
      "Có pacer dẫn 3 nhóm tốc độ (5:30, 6:30, 7:30/km) giúp giữ nhịp ổn định",
      "Giãn cơ hồi phục & giao lưu kết nối cộng đồng ngay sau khi về đích",
    ],
  },
  {
    id: "evt-vol-13",
    slug: "wave-new-year-run-jan",
    edition: "JAN 2027",
    title: "WAVE Coastal Run — My Khe Sunrise",
    shortDescription:
      "Khởi động năm mới 2027 trên cung đường biển Võ Nguyên Giáp — Mỹ Khê, Đà Nẵng. Mở cổng đăng ký đầu tháng 1.",
    description:
      "Buổi Social Run mở màn năm mới của cộng đồng WAVE Hybrid Training Danang dọc bờ biển Mỹ Khê. Cổng đăng ký sẽ mở tự động theo lịch đã công bố.",
    distances: ["5KM", "10KM"],
    location: "Công viên Biển Đông — Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
    meetingPoint: "Quảng trường Công viên Biển Đông · Check-in từ 05:15",
    eventDateUtc: "2027-01-16T22:30:00.000Z", // 17/01/2027 05:30 ICT
    registrationOpenUtc: "2027-01-04T02:00:00.000Z",
    registrationCloseUtc: "2027-01-15T16:59:00.000Z",
    capacity: 120,
    registeredCount: 0,
    remainingSlots: 120,
    status: "PUBLISHED",
    registrationEnabled: true,
    availability: "NOT_OPEN",
    isPast: false,
    highlights: [
      "Mở cổng đăng ký lúc 09:00 ngày 04/01/2027",
      "Cung đường biển Mỹ Khê — Sơn Trà 5KM & 10KM",
    ],
  },
  {
    id: "evt-vol-11",
    slug: "wave-night-run-han-river",
    edition: "DEC NIGHT",
    title: "WAVE Night Flow — Han River Loop",
    shortDescription:
      "Buổi chạy tối đặc biệt dọc bờ sông Hàn qua cầu Rồng & công viên APEC. Hiện đã đạt đủ toàn bộ 80 suất.",
    description:
      "Phiên bản chạy tối của WAVE Danang dọc tuyến đi bộ Bạch Đằng — sông Hàn. Sự kiện đã đủ giới hạn 80 runner và hệ thống đã tự động khóa form đăng ký.",
    distances: ["5KM", "8KM"],
    location: "Công viên APEC — Đường Bạch Đằng, Hải Châu, Đà Nẵng",
    meetingPoint: "Sảnh Công viên APEC · Check-in từ 18:30",
    eventDateUtc: "2026-12-12T12:00:00.000Z", // 12/12/2026 19:00 ICT
    registrationOpenUtc: "2026-11-25T02:00:00.000Z",
    registrationCloseUtc: "2026-12-11T16:59:00.000Z",
    capacity: 80,
    registeredCount: 80,
    remainingSlots: 0,
    status: "PUBLISHED",
    registrationEnabled: true,
    availability: "SOLD_OUT",
    isPast: false,
    highlights: [
      "Đã đạt đủ 80/80 suất tham gia",
      "Hệ thống tự động ngừng nhận đăng ký khi chạm capacity",
    ],
  },
  {
    id: "evt-vol-10",
    slug: "wave-social-run-nov-danang",
    edition: "NOV 2026",
    title: "WAVE Social Run — Dragon Bridge Dawn",
    shortDescription:
      "100 runner Đà Nẵng đã cùng nhau đón bình minh trên cung đường 5KM/10KM bờ Đông sông Hàn trong tháng 11.",
    description:
      "Sự kiện tháng 11 của WAVE Hybrid Training Danang đã khép lại trọn vẹn với 100/100 runner hoàn thành cung đường và giao lưu cà phê sáng.",
    distances: ["5KM", "10KM"],
    location: "Cầu Rồng — Trần Hưng Đạo, Sơn Trà, Đà Nẵng",
    meetingPoint: "Công viên bờ Đông cầu Rồng",
    eventDateUtc: "2026-11-14T22:30:00.000Z", // 15/11/2026 05:30 ICT
    registrationOpenUtc: "2026-11-01T02:00:00.000Z",
    registrationCloseUtc: "2026-11-13T16:59:00.000Z",
    capacity: 100,
    registeredCount: 100,
    remainingSlots: 0,
    status: "PUBLISHED",
    registrationEnabled: false,
    availability: "CLOSED",
    isPast: true,
    highlights: ["100 runner hoàn thành đường chạy", "2 cự ly 5KM & 10KM"],
  },
  {
    id: "evt-vol-09",
    slug: "wave-community-run-oct-danang",
    edition: "OCT 2026",
    title: "WAVE Hybrid Run — Dao Xanh Morning",
    shortDescription:
      "Buổi chạy 5KM kết hợp khởi động hybrid nhẹ nhàng quanh khu Đảo Xanh dành cho cả người mới tại Đà Nẵng.",
    description:
      "Sự kiện tháng 10 mang tinh thần WE FLOW · WE CONNECT · WE WAVE, chào đón nhiều thành viên mới gia nhập cộng đồng chạy bộ Đà Nẵng.",
    distances: ["5KM"],
    location: "Khu Đảo Xanh — Hòa Cường, Hải Châu, Đà Nẵng",
    meetingPoint: "Đường Đảo Xanh 3, Hòa Cường",
    eventDateUtc: "2026-10-17T22:45:00.000Z", // 18/10/2026 05:45 ICT
    registrationOpenUtc: "2026-10-01T02:00:00.000Z",
    registrationCloseUtc: "2026-10-16T16:59:00.000Z",
    capacity: 90,
    registeredCount: 86,
    remainingSlots: 4,
    status: "PUBLISHED",
    registrationEnabled: false,
    availability: "CLOSED",
    isPast: true,
    highlights: ["86 runner tham gia", "Cự ly 5KM thân thiện người mới"],
  },
  {
    id: "evt-vol-14-draft",
    slug: "wave-hybrid-run-feb-draft",
    edition: "FEB DRAFT",
    title: "WAVE Hybrid Social Run — Son Tra Base (Draft)",
    shortDescription: "Bản nháp sự kiện tháng 2 — chỉ hiển thị trong Admin.",
    description:
      "Sự kiện đang trong quá trình chuẩn bị nội dung và form đăng ký trong trang quản trị.",
    distances: ["5KM", "10KM"],
    location: "ONUS Private Fitness — Đà Nẵng",
    meetingPoint: "Đang cập nhật",
    eventDateUtc: "2027-02-20T22:30:00.000Z",
    registrationOpenUtc: "2027-02-05T02:00:00.000Z",
    registrationCloseUtc: "2027-02-19T16:59:00.000Z",
    capacity: 100,
    registeredCount: 0,
    remainingSlots: 100,
    status: "DRAFT",
    registrationEnabled: true,
    availability: "CLOSED",
    isPast: false,
    highlights: [],
  },
];

export interface MockSocialRunHighlight {
  id: string;
  edition: string;
  title: string;
  dateLabel: string;
  location: string;
  distances: string[];
  summary: string;
  imageSrc?: string;
  imageAlt: string;
  theme: "tide" | "ink" | "cobalt" | "slate";
}

export interface SocialRunGalleryFrame {
  id: string;
  edition: string;
  captionVi: string;
  captionEn: string;
  summaryVi?: string;
  summaryEn?: string;
  location: string;
  /** Optional static path inside `/public/images/...` — update anytime with real run photos */
  imageSrc?: string;
  imageAlt: string;
  theme: "tide" | "ink" | "cobalt" | "slate";
}

/**
 * Rolling photo frames for the WAVE Social Run Highlights strip.
 * To update with real photos later, drop images into `public/images/social-runs/`
 * and set `imageSrc: "/images/social-runs/<filename>.jpg"`.
 */
export const SOCIAL_RUN_GALLERY_FRAMES: SocialRunGalleryFrame[] = [
  {
    id: "gallery-01",
    edition: "ONUS · 5KM",
    captionVi: "WAVE x ONUS Private Fitness — Đà Nẵng",
    captionEn: "WAVE x ONUS Private Fitness — Da Nang",
    summaryVi:
      "Khởi động cùng cả team trước giờ xuất phát 5KM tại ONUS Private Fitness, kết thúc bằng giãn cơ & cà phê kết nối.",
    summaryEn:
      "Full crew warm-up before our 5KM Social Run from ONUS Private Fitness, wrapped with recovery stretching & community coffee.",
    location: "9 Đảo Xanh 3, Hòa Cường",
    imageSrc: "/images/wave-hero-banner.jpg",
    imageAlt: "Cộng đồng WAVE Social Run tại ONUS Private Fitness Đà Nẵng",
    theme: "tide",
  },
  {
    id: "gallery-02",
    edition: "NOV · DAWN",
    captionVi: "Bình minh Cầu Rồng · Bờ Đông sông Hàn",
    captionEn: "Dragon Bridge Sunrise · Han River",
    summaryVi:
      "Đón ánh nắng đầu ngày dọc bờ Đông sông Hàn cùng 3 nhóm pacer thân thiện cho cả newbie lẫn hybrid runner.",
    summaryEn:
      "Chasing first light along the Han River east bank with three welcoming pace groups for first-timers and hybrid athletes.",
    location: "Trần Hưng Đạo, Sơn Trà",
    imageAlt: "Khoảnh khắc chạy bình minh Cầu Rồng cùng WAVE",
    theme: "ink",
  },
  {
    id: "gallery-03",
    edition: "OCT · COAST",
    captionVi: "My Khe Coastal Flow · Party Pace",
    captionEn: "My Khe Coastal Flow · Party Pace",
    summaryVi:
      "Cung đường biển Võ Nguyên Giáp thoáng gió sáng Chủ nhật — giữ nhịp nhẹ nhàng, cười nhiều hơn chạy nhanh.",
    summaryEn:
      "Breezy Sunday morning coastal miles along Vo Nguyen Giap — easy conversation pace, salty air, and zero pressure.",
    location: "Biển Mỹ Khê, Đà Nẵng",
    imageAlt: "Nhóm chạy biển Mỹ Khê WAVE Social Run",
    theme: "cobalt",
  },
  {
    id: "gallery-04",
    edition: "SEP · NIGHT",
    captionVi: "Han River Night Flow · Công viên APEC",
    captionEn: "Han River Night Flow · APEC Park",
    summaryVi:
      "Phiên bản chạy tối năng lượng qua trung tâm Hải Châu với ánh đèn sông Hàn và buổi mobility phục hồi cuối giờ.",
    summaryEn:
      "Electric evening city loop past APEC Park and river lights, followed by guided cooldown mobility.",
    location: "Bạch Đằng, Hải Châu",
    imageAlt: "Buổi chạy tối WAVE Night Flow bên sông Hàn",
    theme: "slate",
  },
  {
    id: "gallery-05",
    edition: "AUG · HYBRID",
    captionVi: "Khởi động Mobility & Hybrid Morning",
    captionEn: "Mobility Warm-up & Hybrid Morning",
    summaryVi:
      "Kết hợp 5KM social pace cùng tổ hợp khởi động khớp và thử thách thể lực nhẹ — đúng tinh thần Beyond Running.",
    summaryEn:
      "Blending a 5KM social loop with dynamic mobility drills and a playful hybrid finisher — true Beyond Running energy.",
    location: "Khu Đảo Xanh, Đà Nẵng",
    imageAlt: "Khởi động cùng đội ngũ WAVE Hybrid Training Danang",
    theme: "tide",
  },
  {
    id: "gallery-06",
    edition: "COMMUNITY",
    captionVi: "Post-run Coffee & Kết nối cộng đồng",
    captionEn: "Post-run Coffee & Community Hangout",
    summaryVi:
      "Phần đáng nhớ nhất sau mỗi vạch đích: ly cà phê sáng, những câu chuyện mới và lịch hẹn cho kỳ WAVE tiếp theo.",
    summaryEn:
      "The best part after the finish line: iced coffee, new running buddies, and plans for next month's WAVE Social Run.",
    location: "Đà Nẵng · @wave.justwave",
    imageAlt: "Giao lưu cà phê sau buổi chạy WAVE Social Run",
    theme: "ink",
  },
];

export const MOCK_SOCIAL_RUN_HIGHLIGHTS: MockSocialRunHighlight[] = [
  {
    id: "run-highlight-dragon",
    edition: "NOV 2026",
    title: "Dragon Bridge Dawn Run",
    dateLabel: "15.11.2026",
    location: "Cầu Rồng · Bờ sông Hàn, Đà Nẵng",
    distances: ["5KM", "10KM"],
    summary:
      "Đón bình minh dọc bờ Đông sông Hàn cùng đội pacer WAVE và buổi cà phê kết nối sau đường chạy.",
    imageAlt: "WAVE Social Run Dragon Bridge Dawn tại Đà Nẵng",
    theme: "tide",
  },
  {
    id: "run-highlight-mykhe",
    edition: "OCT 2026",
    title: "My Khe Coastal Flow",
    dateLabel: "18.10.2026",
    location: "Biển Mỹ Khê · Võ Nguyên Giáp, Đà Nẵng",
    distances: ["5KM", "10KM"],
    summary:
      "Cung đường biển thoáng mát sáng Chủ nhật với nhóm Party Pace dành riêng cho các runner mới gia nhập WAVE.",
    imageAlt: "WAVE Social Run My Khe Coastal Flow tại Đà Nẵng",
    theme: "ink",
  },
  {
    id: "run-highlight-hanriver",
    edition: "SEP 2026",
    title: "Han River Night Flow",
    dateLabel: "20.09.2026",
    location: "Công viên APEC · Bạch Đằng, Đà Nẵng",
    distances: ["5KM", "8KM"],
    summary:
      "Phiên bản chạy tối năng lượng qua trung tâm Hải Châu, kết hợp giãn cơ phục hồi và giao lưu cộng đồng.",
    imageAlt: "WAVE Night Flow bên sông Hàn, Đà Nẵng",
    theme: "cobalt",
  },
  {
    id: "run-highlight-daoxanh",
    edition: "AUG 2026",
    title: "Dao Xanh Hybrid Morning",
    dateLabel: "16.08.2026",
    location: "Đảo Xanh · Hòa Cường, Đà Nẵng",
    distances: ["5KM"],
    summary:
      "Buổi chạy kết hợp khởi động mobility và thử thách hybrid nhẹ nhàng — đúng tinh thần Beyond Running.",
    imageAlt: "WAVE Hybrid Morning tại Đảo Xanh, Đà Nẵng",
    theme: "slate",
  },
];

export const MOCK_REGISTRATIONS: MockRegistration[] = [
  {
    id: "reg-001",
    eventId: "evt-vol-12",
    fullName: "Nguyễn Minh Khôi",
    email: "khoi.nguyen@example.com",
    phone: "0905123456",
    distance: "10KM",
    paceGroup: "Sub 5:30 / km",
    shirtSize: "L",
    status: "CONFIRMED",
    createdAtUtc: "2026-12-05T03:12:00.000Z",
  },
  {
    id: "reg-002",
    eventId: "evt-vol-12",
    fullName: "Trần Thảo Vy",
    email: "thaovy.run@example.com",
    phone: "0918456789",
    distance: "5KM",
    paceGroup: "6:00 – 6:30 / km",
    shirtSize: "S",
    status: "CONFIRMED",
    createdAtUtc: "2026-12-05T04:45:00.000Z",
  },
  {
    id: "reg-003",
    eventId: "evt-vol-12",
    fullName: "Lê Hoàng Nam",
    email: "nam.le@example.com",
    phone: "0987654321",
    distance: "10KM",
    paceGroup: "6:00 – 6:30 / km",
    shirtSize: "M",
    status: "CONFIRMED",
    createdAtUtc: "2026-12-05T06:20:00.000Z",
  },
  {
    id: "reg-004",
    eventId: "evt-vol-12",
    fullName: "Phạm Gia Hân",
    email: "giahan.pham@example.com",
    phone: "0934998877",
    distance: "5KM",
    paceGroup: "7:00+ / km",
    shirtSize: "M",
    status: "CANCELLED",
    createdAtUtc: "2026-12-05T07:05:00.000Z",
  },
  {
    id: "reg-005",
    eventId: "evt-vol-12",
    fullName: "Đỗ Quốc Bảo",
    email: "baodo.runner@example.com",
    phone: "0909554433",
    distance: "10KM",
    paceGroup: "Sub 5:30 / km",
    shirtSize: "XL",
    status: "CONFIRMED",
    createdAtUtc: "2026-12-06T01:40:00.000Z",
  },
  {
    id: "reg-006",
    eventId: "evt-vol-12",
    fullName: "Vũ Khánh Linh",
    email: "linh.vu@example.com",
    phone: "0972112233",
    distance: "5KM",
    paceGroup: "7:00+ / km",
    shirtSize: "S",
    status: "CONFIRMED",
    createdAtUtc: "2026-12-06T02:18:00.000Z",
  },
];

export function getMockPublicEvents(): MockEvent[] {
  return MOCK_EVENTS.filter((event) => event.status === "PUBLISHED");
}

export function getMockUpcomingEvents(): MockEvent[] {
  return getMockPublicEvents().filter((event) => !event.isPast);
}

export function getMockPastEvents(): MockEvent[] {
  return getMockPublicEvents().filter((event) => event.isPast);
}

export function getMockEventBySlug(slug: string): MockEvent | undefined {
  return getMockPublicEvents().find((event) => event.slug === slug);
}

export function getMockEventById(id: string): MockEvent | undefined {
  return MOCK_EVENTS.find((event) => event.id === id);
}

export function getMockAdminStats() {
  const totalEvents = MOCK_EVENTS.length;
  const openEvents = MOCK_EVENTS.filter(
    (event) => event.status === "PUBLISHED" && event.availability === "OPEN",
  ).length;
  const totalConfirmedRunners = MOCK_EVENTS.reduce(
    (sum, event) => sum + event.registeredCount,
    0,
  );
  const featuredEvent = MOCK_EVENTS[0]!;

  return {
    totalEvents,
    openEvents,
    totalConfirmedRunners,
    featuredEvent,
  };
}
