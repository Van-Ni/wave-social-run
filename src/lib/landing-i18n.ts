export type LandingLocale = "vi" | "en";

export interface LocalizedSocialRunCopy {
  title: string;
  location: string;
  summary: string;
  photoLabel: string;
}

export const LANDING_COPY = {
  vi: {
    skipToContent: "Chuyển đến nội dung chính",
    nav: {
      home: "Trang chủ",
      register: "Đăng ký Social Run",
      socialRuns: "Social Runs",
      adminPortal: "Admin Portal",
      ctaDesktop: "Đăng ký ngay",
      ctaMobile: "Đăng ký WAVE Social Run",
      openMenu: "Mở menu",
      closeMenu: "Đóng menu",
      switchLanguage: "Chuyển ngôn ngữ",
    },
    hero: {
      eyebrow: "Beyond Running · Đà Nẵng",
      description:
        "Cộng đồng chạy bộ & hybrid training tại Đà Nẵng. Mỗi tháng một kỳ Social Run — nơi mọi runner gặp gỡ, giữ nhịp cùng nhau và lan tỏa năng lượng tích cực.",
      primaryCta: "Đăng ký Social Run",
      secondaryCta: "Xem các kỳ Social Run",
      bannerAlt: "Cộng đồng WAVE Social Run Đà Nẵng tại ONUS Private Fitness",
    },
    sponsors: {
      eyebrow: "Đồng hành & Tài trợ",
      subtitle:
        "Những thương hiệu và cộng đồng tiếp năng lượng cho mỗi kỳ WAVE Social Run",
    },
    countdown: {
      label: "Đếm ngược tới giờ xuất phát",
      started: "Sự kiện đã bắt đầu",
      units: {
        days: "Ngày",
        hours: "Giờ",
        minutes: "Phút",
        seconds: "Giây",
      },
      sundayPrefix: "Chủ nhật",
      location: "ONUS Private Fitness — 9 Đảo Xanh 3, Hòa Cường, Đà Nẵng",
      googleMaps: "Google Maps",
      cta: "Điền form đăng ký bên dưới",
    },
    registration: {
      eyebrow: "Registration",
      heading: "Đăng ký tham gia",
      cardTitlePrefix: "Đăng ký",
      fullNameLabel: "Họ và tên",
      fullNamePlaceholder: "Nguyễn Văn A",
      emailLabel: "Email",
      emailPlaceholder: "runner@example.com",
      phoneLabel: "Số điện thoại liên hệ",
      phonePlaceholder: "0905 123 456",
      paceLabel: "Nhóm Pace dự kiến (5KM)",
      pacePlaceholder: "Chọn nhóm pace",
      paceOptions: {
        fast: "Sub 5:30 / km (Fast Pack)",
        main: "6:00 – 6:30 / km (Main Pack)",
        party: "7:00+ / km (Party Pace & Newbies)",
      },
      activitiesLabel: "Hoạt động sau buổi chạy",
      activityStretch: "Giãn cơ & Mobility cùng team WAVE",
      activityCoffee: "Cà phê sáng & giao lưu cộng đồng tại ONUS",
      noteLabel: "Ghi chú (tùy chọn)",
      notePlaceholder: "Lần đầu chạy cùng WAVE Danang, câu hỏi cho BTC...",
      submitButton: "Đăng ký tham gia",
      successTitle: "Đăng ký tham gia thành công!",
      successDescPrefix: "Hẹn gặp bạn tại",
      successDescAt: "lúc",
      registerAnother: "Đăng ký thêm người khác",
      soldOutTitle: "Sự kiện đã đủ số lượng",
      soldOutDesc:
        "Sự kiện đã đạt đủ số lượng tham gia. Cổng đăng ký đã tự động đóng để đảm bảo chất lượng và an toàn cho buổi chạy.",
      soldOutBtn: "Đã đủ số lượng tham gia",
      closedTitle: "Cổng đăng ký đang đóng",
      closedDesc:
        "Thời gian đăng ký cho sự kiện này đã kết thúc. Hẹn gặp bạn ở buổi WAVE Social Run tiếp theo!",
      closedBtn: "Quay lại trang chủ WAVE",
      notOpenTitle: "Chưa đến thời gian mở đăng ký",
      notOpenDescPrefix: "Cổng đăng ký sẽ mở vào lúc",
      notOpenBtn: "Sắp mở đăng ký",
    },
    showcase: {
      eyebrow: "Beyond Running · Da Nang",
      heading: "Một số kỳ WAVE Social Run",
      description:
        "Những cung đường quen thuộc và khoảnh khắc kết nối cùng cộng đồng Wave Hybrid Training Danang. WE FLOW · WE CONNECT · WE WAVE.",
      morePhotos: "Xem thêm ảnh trên @wave.justwave",
      joinEyebrow: "Join the WAVE · Đà Nẵng",
      joinHeadline:
        "Theo dõi lịch chạy mới và xem album ảnh sau mỗi buổi Social Run",
      runs: {
        "run-highlight-dragon": {
          title: "Dragon Bridge Dawn Run",
          location: "Cầu Rồng · Bờ sông Hàn, Đà Nẵng",
          summary:
            "Đón bình minh dọc bờ Đông sông Hàn cùng đội pacer WAVE và buổi cà phê kết nối sau đường chạy.",
          photoLabel: "Khung ảnh Social Run · Đà Nẵng",
        },
        "run-highlight-mykhe": {
          title: "My Khe Coastal Flow",
          location: "Biển Mỹ Khê · Võ Nguyên Giáp, Đà Nẵng",
          summary:
            "Cung đường biển thoáng mát sáng Chủ nhật với nhóm Party Pace dành riêng cho các runner mới gia nhập WAVE.",
          photoLabel: "Khung ảnh Social Run · Đà Nẵng",
        },
        "run-highlight-hanriver": {
          title: "Han River Night Flow",
          location: "Công viên APEC · Bạch Đằng, Đà Nẵng",
          summary:
            "Phiên bản chạy tối năng lượng qua trung tâm Hải Châu, kết hợp giãn cơ phục hồi và giao lưu cộng đồng.",
          photoLabel: "Khung ảnh Social Run · Đà Nẵng",
        },
        "run-highlight-daoxanh": {
          title: "Dao Xanh Hybrid Morning",
          location: "Đảo Xanh · Hòa Cường, Đà Nẵng",
          summary:
            "Buổi chạy kết hợp khởi động mobility và thử thách hybrid nhẹ nhàng — đúng tinh thần Beyond Running.",
          photoLabel: "Khung ảnh Social Run · Đà Nẵng",
        },
      } satisfies Record<string, LocalizedSocialRunCopy>,
    },
    footer: {
      description:
        "Wave Hybrid Training Danang — cộng đồng chạy bộ & hybrid training tổ chức Social Run hàng tháng tại Đà Nẵng.",
      exploreHeading: "Khám phá",
      exploreHome: "Trang chủ WAVE",
      exploreRegister: "Đăng ký Social Run",
      exploreRuns: "Các kỳ WAVE Social Run",
      contactHeading: "Liên hệ & Quản trị",
      adminDashboard: "Admin Dashboard",
      adminLogin: "Đăng nhập Admin",
    },
  },
  en: {
    skipToContent: "Skip to main content",
    nav: {
      home: "Home",
      register: "Register",
      socialRuns: "Social Runs",
      adminPortal: "Admin Portal",
      ctaDesktop: "Register Now",
      ctaMobile: "Register for Social Run",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      switchLanguage: "Switch language",
    },
    hero: {
      eyebrow: "Beyond Running · Da Nang",
      description:
        "Da Nang's running & hybrid training community. One Social Run every month — where runners of every pace meet, move together, and ride the WAVE.",
      primaryCta: "Register for Social Run",
      secondaryCta: "Explore Social Runs",
      bannerAlt: "WAVE Da Nang Social Run community at ONUS Private Fitness",
    },
    sponsors: {
      eyebrow: "Partners & Sponsors",
      subtitle:
        "Brands and communities powering every monthly WAVE Social Run",
    },
    countdown: {
      label: "Countdown to Race Start",
      started: "Event has started",
      units: {
        days: "Days",
        hours: "Hours",
        minutes: "Mins",
        seconds: "Secs",
      },
      sundayPrefix: "Sunday",
      location: "ONUS Private Fitness — 9 Dao Xanh 3, Hoa Cuong, Da Nang",
      googleMaps: "Google Maps",
      cta: "Fill out registration below",
    },
    registration: {
      eyebrow: "Registration",
      heading: "Join the Run",
      cardTitlePrefix: "Register",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "Alex Nguyen",
      emailLabel: "Email",
      emailPlaceholder: "runner@example.com",
      phoneLabel: "Phone Number",
      phonePlaceholder: "0905 123 456",
      paceLabel: "Expected Pace Group (5KM)",
      pacePlaceholder: "Select your pace group",
      paceOptions: {
        fast: "Sub 5:30 / km (Fast Pack)",
        main: "6:00 – 6:30 / km (Main Pack)",
        party: "7:00+ / km (Party Pace & Newbies)",
      },
      activitiesLabel: "Post-run Activities",
      activityStretch: "Stretching & Mobility with the WAVE team",
      activityCoffee: "Morning coffee & community hangout at ONUS",
      noteLabel: "Notes (optional)",
      notePlaceholder: "First time running with WAVE Danang, any questions...",
      submitButton: "Register Now",
      successTitle: "You're registered!",
      successDescPrefix: "See you at",
      successDescAt: "on",
      registerAnother: "Register another runner",
      soldOutTitle: "Event Sold Out",
      soldOutDesc:
        "This event has reached full capacity. Registration is closed automatically to keep the run safe and enjoyable.",
      soldOutBtn: "Sold Out",
      closedTitle: "Registration Closed",
      closedDesc:
        "Registration for this event has ended. Catch us at the next WAVE Social Run!",
      closedBtn: "Back to WAVE Home",
      notOpenTitle: "Registration Not Open Yet",
      notOpenDescPrefix: "Registration opens on",
      notOpenBtn: "Opening Soon",
    },
    showcase: {
      eyebrow: "Beyond Running · Da Nang",
      heading: "WAVE Social Run Highlights",
      description:
        "Iconic Da Nang routes and post-run moments with Wave Hybrid Training Danang. WE FLOW · WE CONNECT · WE WAVE.",
      morePhotos: "More photos on @wave.justwave",
      joinEyebrow: "Join the WAVE · Da Nang",
      joinHeadline:
        "Follow upcoming runs and full photo recaps after every Social Run",
      runs: {
        "run-highlight-dragon": {
          title: "Dragon Bridge Dawn Run",
          location: "Dragon Bridge · Han River, Da Nang",
          summary:
            "Sunrise miles along the east bank of the Han River with WAVE pacers and post-run community coffee.",
          photoLabel: "Social Run Gallery · Da Nang",
        },
        "run-highlight-mykhe": {
          title: "My Khe Coastal Flow",
          location: "My Khe Beach · Vo Nguyen Giap, Da Nang",
          summary:
            "Breezy Sunday morning coastal route with a welcoming Party Pace crew for first-time WAVE runners.",
          photoLabel: "Social Run Gallery · Da Nang",
        },
        "run-highlight-hanriver": {
          title: "Han River Night Flow",
          location: "APEC Park · Bach Dang, Da Nang",
          summary:
            "High-energy evening loop through Hai Chau followed by mobility cooldown and community hangout.",
          photoLabel: "Social Run Gallery · Da Nang",
        },
        "run-highlight-daoxanh": {
          title: "Dao Xanh Hybrid Morning",
          location: "Dao Xanh · Hoa Cuong, Da Nang",
          summary:
            "Mobility warm-up, 5KM run, and light hybrid session — true to the Beyond Running spirit.",
          photoLabel: "Social Run Gallery · Da Nang",
        },
      } satisfies Record<string, LocalizedSocialRunCopy>,
    },
    footer: {
      description:
        "Wave Hybrid Training Danang — Da Nang's running & hybrid training community hosting monthly Social Runs.",
      exploreHeading: "Explore",
      exploreHome: "WAVE Home",
      exploreRegister: "Register for Social Run",
      exploreRuns: "WAVE Social Runs",
      contactHeading: "Contact & Admin",
      adminDashboard: "Admin Dashboard",
      adminLogin: "Admin Login",
    },
  },
} as const;

