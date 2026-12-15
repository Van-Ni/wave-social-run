import { WAVE_BRAND } from "@/lib/wave-brand";

export interface SocialRunScheduleItem {
  dayVi: string;
  dayEn: string;
  activity: string;
}

export interface SocialRunGalleryFrame {
  id: string;
  edition: string;
  captionVi: string;
  captionEn: string;
  leadVi?: string;
  leadEn?: string;
  summaryVi: string;
  summaryEn: string;
  scheduleTitleVi?: string;
  scheduleTitleEn?: string;
  scheduleItems?: SocialRunScheduleItem[];
  locationVi: string;
  locationEn: string;
  /** External event album, Instagram Reel, or schedule URL */
  albumUrl?: string;
  albumLabelVi?: string;
  albumLabelEn?: string;
  /** Static path inside `/public/images/...` — update once final cover photos are added */
  imageSrc?: string;
  /** Expected cover photo filename reference provided by WAVE team */
  coverPhotoRef: string;
  imageAltVi: string;
  imageAltEn: string;
  theme: "tide" | "ink" | "cobalt" | "slate";
}

/**
 * Editorial showcase frames for the "Một số kỳ WAVE Social Run" section on the landing page.
 * When final cover photos are provided, save them under `public/images/social-runs/`
 * and set `imageSrc: "/images/social-runs/<filename>"`.
 */
export const SOCIAL_RUN_GALLERY_FRAMES: SocialRunGalleryFrame[] = [
  {
    id: "gallery-01",
    edition: "4.3KM · SOCIAL RUN",
    captionVi: "WAVE × ĐÀ NẴNG RUNNERS × COOLMATE — 4.3 KM SOCIAL RUN",
    captionEn: "WAVE × ĐÀ NẴNG RUNNERS × COOLMATE — 4.3 KM SOCIAL RUN",
    leadVi: "Hơn 99 runners. Một cộng đồng. Những trải nghiệm kết nối.",
    leadEn: "99+ runners. One community. Shared experiences.",
    summaryVi:
      "Cùng hơn 99 người tham gia lan tỏa tinh thần chạy bộ và lối sống năng động qua cung đường 4.3KM tại Đà Nẵng. Sự kiện được tiếp sức bởi các đối tác ONUS, 137 Degrees, Garmin, Vân Lam, 4 Care Balance và Perfect Earth. Đặc biệt, Coolmate đồng hành với 43 phần quà dành tặng cho những người đến sớm.",
    summaryEn:
      "Bringing together Da Nang's running community through a 4.3KM social run, powered by our partners and sponsors. Featuring 43 exclusive gifts from Coolmate and the support of ONUS, 137 Degrees, Garmin, Vân Lam, 4 Care Balance and Perfect Earth.",
    locationVi: "Đà Nẵng · 99+ Runners",
    locationEn: "Da Nang · 99+ Runners",
    albumUrl: "https://photo.hodamedia.com/p/social-run-wave-dnr",
    albumLabelVi: "Xem ảnh sự kiện (HODA)",
    albumLabelEn: "View Event Photos (HODA)",
    imageSrc: "/images/social-runs/01-wave-dnr-coolmate.jpg",
    coverPhotoRef: "NLH07375.jpg",
    imageAltVi:
      "Cộng đồng WAVE × Đà Nẵng Runners × Coolmate trong sự kiện 4.3 KM Social Run tại Đà Nẵng",
    imageAltEn:
      "WAVE × Da Nang Runners × Coolmate community at the 4.3 KM Social Run in Da Nang",
    theme: "tide",
  },
  {
    id: "gallery-02",
    edition: "HALLOWEEN · RUN",
    captionVi: "WAVE — HALLOWEEN SOCIAL RUN",
    captionEn: "WAVE — HALLOWEEN SOCIAL RUN",
    summaryVi:
      "Không chỉ là một buổi chạy, mà còn là lễ hội hoá trang đầy màu sắc! Cộng đồng runners cùng WAVE biến cung đường chạy thành không gian kết nối, sáng tạo và trải nghiệm Halloween độc đáo. Với sự đồng hành của 137 Degrees, Perfect Earth, ONUS Private Fitness và P-Coffee, sự kiện mang đến những khoảnh khắc đáng nhớ ngoài đường chạy.",
    summaryEn:
      "More than just a run, it's a Halloween celebration! Bringing the running community together through creative costumes, shared experiences and a unique festive atmosphere. Powered by 137 Degrees, Perfect Earth, ONUS Private Fitness and P-Coffee, the event takes the spirit of community beyond running.",
    locationVi: "Đà Nẵng",
    locationEn: "Da Nang",
    albumUrl:
      "https://drive.google.com/drive/folders/19dVx3FOIkVGFl-hwWJGK-5pquMQfs815",
    albumLabelVi: "Xem ảnh sự kiện",
    albumLabelEn: "View Event Photos",
    imageSrc: "/images/social-runs/02-halloween-social-run.jpg",
    coverPhotoRef: "NLH02543.jpg",
    imageAltVi: "Cộng đồng runners hoá trang trong WAVE Halloween Social Run",
    imageAltEn: "Runners in festive costumes at the WAVE Halloween Social Run",
    theme: "ink",
  },
  {
    id: "gallery-03",
    edition: "MID-AUTUMN · 5KM",
    captionVi: "MID AUTUMN 5KM Night Run",
    captionEn: "MID AUTUMN 5KM Night Run",
    summaryVi:
      "Mang không khí Trung Thu lên đường chạy! Các runners cùng WAVE hoá thân thành những nhân vật quen thuộc như chị Hằng, tham gia minigame và tận hưởng một buổi sáng đầy màu sắc, kết nối và tiếng cười. Sự kiện có sự đồng hành chính của 137 Degrees và P-Coffee, cùng góp phần tạo nên trải nghiệm Trung Thu đặc biệt cho cộng đồng.",
    summaryEn:
      "Bringing the Mid-Autumn spirit to the running track! Runners joined WAVE in dressing up as iconic festive characters, including the legendary Moon Lady, while enjoying fun mini-games and memorable community moments. Proudly supported by our main partners, 137 Degrees and P-Coffee.",
    locationVi: "Đà Nẵng",
    locationEn: "Da Nang",
    albumUrl:
      "https://drive.google.com/drive/folders/1sX9B0LVUNZ4kk3V2O5CmG8jKcK4c5ztq",
    albumLabelVi: "Xem ảnh sự kiện",
    albumLabelEn: "View Event Photos",
    imageSrc: "/images/social-runs/03-mid-autumn-night-run.jpg",
    coverPhotoRef: "WAVE Bìa",
    imageAltVi: "Các runners cùng WAVE trong sự kiện Mid Autumn 5KM Night Run",
    imageAltEn: "WAVE runners celebrating at the Mid Autumn 5KM Night Run",
    theme: "cobalt",
  },
  {
    id: "gallery-04",
    edition: "HYROX · HYBRID",
    captionVi: "HYBRID TRAINING · COMMUNITY EVENT",
    captionEn: "HYBRID TRAINING · COMMUNITY EVENT",
    summaryVi:
      "Cùng HYBRID CLUB đưa hình ảnh HYROX đến gần hơn với cộng đồng tại Đà Nẵng. WAVE tham gia sự kiện, lan tỏa tinh thần Hybrid Training và giới thiệu bộ môn kết hợp giữa chạy bộ và các bài tập sức mạnh đến nhiều bạn trẻ hơn.",
    summaryEn:
      "Joining HYBRID CLUB to bring HYROX closer to the community in Da Nang. WAVE took part in the event to promote the spirit of Hybrid Training and introduce more young people to the combination of running and functional strength exercises.",
    locationVi: "Đà Nẵng · HYBRID CLUB",
    locationEn: "Da Nang · HYBRID CLUB",
    albumUrl:
      "https://drive.google.com/drive/folders/1v_6EGFVQ3XdLlfVmrviVF7B0J5mzFUv9?usp=sharing",
    albumLabelVi: "Xem ảnh sự kiện",
    albumLabelEn: "View Event Photos",
    imageSrc: "/images/social-runs/04-hybrid-training-event.jpg",
    coverPhotoRef: "TUN04325.jpg",
    imageAltVi:
      "WAVE cùng HYBRID CLUB lan tỏa tinh thần HYROX và Hybrid Training tại Đà Nẵng",
    imageAltEn:
      "WAVE joining HYBRID CLUB to promote HYROX and Hybrid Training in Da Nang",
    theme: "slate",
  },
  {
    id: "gallery-05",
    edition: "WEEKLY · SCHEDULE",
    captionVi: "WEEKLY TRAINING SCHEDULE",
    captionEn: "WEEKLY TRAINING SCHEDULE",
    summaryVi:
      "Mỗi tuần, WAVE mang đến nhiều hoạt động tập luyện dành cho cộng đồng, từ chạy bộ đến HYROX. Lịch hoạt động được cập nhật hàng tuần trên Instagram, tạo cơ hội để mọi người cùng vận động, thử thách bản thân và tiến bộ hơn mỗi ngày.",
    summaryEn:
      "Every week, WAVE brings the community together through a variety of running and HYROX activities. Our weekly schedule is updated on Instagram, giving everyone more opportunities to stay active, challenge themselves and get better together.",
    scheduleTitleVi: "Lịch hoạt động hằng tuần",
    scheduleTitleEn: "Weekly Schedule",
    scheduleItems: [
      { dayVi: "Thứ 3", dayEn: "Tue", activity: "Intervals Run" },
      { dayVi: "Thứ 5", dayEn: "Thu", activity: "Easy Run" },
      { dayVi: "Thứ 7", dayEn: "Sat", activity: "HYROX Training" },
      { dayVi: "Chủ Nhật", dayEn: "Sun", activity: "Long Run" },
    ],
    locationVi: "Đà Nẵng · Cập nhật trên @wave.justwave",
    locationEn: "Da Nang · Updated on @wave.justwave",
    albumUrl: WAVE_BRAND.social.instagram.href,
    albumLabelVi: "Xem lịch trên Instagram",
    albumLabelEn: "Schedule on Instagram",
    imageSrc: "/images/social-runs/05-weekly-training-schedule.jpg",
    coverPhotoRef: "IMG_1399.JPG",
    imageAltVi: "Lịch hoạt động tập luyện hằng tuần cùng cộng đồng WAVE Đà Nẵng",
    imageAltEn: "Weekly running and HYROX training schedule with WAVE Da Nang",
    theme: "tide",
  },
  {
    id: "gallery-06",
    edition: "POST-RUN · FOOD",
    captionVi: "ENG SẬP ĐÀ NẼNG",
    captionEn: "ENG SẬP ĐÀ NẼNG",
    summaryVi:
      "Chạy hết mình, ăn hết Đà Nẵng! Sau mỗi buổi Long Run cuối tuần, WAVE cùng cộng đồng khám phá những quán cà phê, nhà hàng và địa điểm ăn uống thú vị tại thành phố. Một buổi sáng Chủ Nhật không chỉ có những kilomet trên đường chạy, mà còn có đồ ăn ngon, những cuộc trò chuyện và thật nhiều khoảnh khắc kết nối.",
    summaryEn:
      "Run together, eat your way through Da Nang! After our weekend Long Runs, WAVE brings the community together to discover local cafés, restaurants and food spots around the city. Because Sunday is about more than just running, it's about good food, great conversations and shared experiences.",
    locationVi: "Đà Nẵng · Sunday Long Run",
    locationEn: "Da Nang · Sunday Long Run",
    albumUrl: "https://www.instagram.com/reel/DfyNpzYtmol/",
    albumLabelVi: "Xem Reel trên Instagram",
    albumLabelEn: "Watch Instagram Reel",
    imageSrc: "/images/social-runs/06-eng-sap-da-neng.jpg",
    coverPhotoRef: "IMG_9244.JPG",
    imageAltVi:
      "Cộng đồng WAVE thưởng thức ẩm thực Đà Nẵng sau buổi Long Run sáng Chủ Nhật",
    imageAltEn:
      "WAVE community exploring local Da Nang food spots after Sunday Long Run",
    theme: "ink",
  },
];

