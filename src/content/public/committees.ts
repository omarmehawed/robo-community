import { type CommitteeRecord } from "./types";

/**
 * The seven official ROBO committees.
 * Descriptions are initial editorial drafts and remain centrally editable
 * until future CMS integration (Phase 13).
 */
export const COMMITTEES: readonly CommitteeRecord[] = [
  {
    slug: "hr",
    abbreviation: "HR",
    category: "operations",
    name: {
      en: "Human Resources",
      ar: "الموارد البشرية",
    },
    shortDescription: {
      en: "Member experience, internal coordination, member development, and organizational people processes.",
      ar: "تجربة الأعضاء، التنسيق الداخلي، تطوير الكفاءات، والعمليات التنظيمية الخاصة بالأفراد.",
    },
    introduction: {
      en: "The Human Resources committee focuses on nurturing a healthy, organized, and supportive community environment across all ROBO committees.",
      ar: "تركّز لجنة الموارد البشرية على بناء بيئة مجتمعية منظمة وداعمة وتعزيز التواصل والتنسيق بين جميع لجان روبو.",
    },
    responsibilities: {
      en: [
        "Supporting member onboarding and community experience.",
        "Coordinating internal communication between committees.",
        "Facilitating member development initiatives.",
        "Assisting organizational people-related workflows.",
      ],
      ar: [
        "دعم تجربة الأعضاء الجدد وتسهيل اندماجهم في المجتمع.",
        "التنسيق الداخلي ومتابعة التكامل بين اللجان المختلفة.",
        "دعم مبادرات تطوير المهارات الشخصية والتنظيمية للأعضاء.",
        "تنظيم العمليات الداخلية المرتبطة بالأفراد داخل المجتمع.",
      ],
    },
    focusAreas: {
      en: ["Member Experience", "Internal Coordination", "People Development", "Community Culture"],
      ar: ["تجربة الأعضاء", "التنسيق الداخلي", "تطوير الأعضاء", "ثقافة المجتمع"],
    },
  },
  {
    slug: "pr",
    abbreviation: "PR",
    category: "operations",
    name: {
      en: "Public Relations",
      ar: "العلاقات العامة",
    },
    shortDescription: {
      en: "External communication, institutional relationships, community representation, and outreach.",
      ar: "التواصل الخارجي، بناء العلاقات المؤسسية، تمثيل المجتمع، والتواصل الرسمي.",
    },
    introduction: {
      en: "The Public Relations committee represents ROBO externally and builds constructive relationships with partners, guests, and technical communities.",
      ar: "تمثّل لجنة العلاقات العامة مجتمع روبو خارجياً وتعمل على بناء علاقات مهنية مع الشركاء والجهات التقنية والمجتمعات الطلابية.",
    },
    responsibilities: {
      en: [
        "Managing external communication and official correspondence.",
        "Building and maintaining relationships with supporting organizations.",
        "Coordinating guest speakers and technical community partnerships.",
        "Representing ROBO professionally across external channels.",
      ],
      ar: [
        "إدارة التواصل الخارجي والمراسلات الرسمية للمجتمع.",
        "بناء واستدامة العلاقات مع الجهات الداعمة والشركاء.",
        "التنسيق مع المتحدثين والخبراء في الفعاليات التقنية.",
        "تمثيل روبو بصورة مهنية في الفعاليات والمحافل الخارجية.",
      ],
    },
    focusAreas: {
      en: ["External Communication", "Partnerships", "Community Representation", "Outreach"],
      ar: ["التواصل الخارجي", "الشراكات", "تمثيل المجتمع", "التواصل المؤسسي"],
    },
  },
  {
    slug: "sm",
    abbreviation: "SM",
    category: "operations",
    name: {
      en: "Social Media",
      ar: "وسائل التواصل الاجتماعي",
    },
    shortDescription: {
      en: "Digital presence, visual storytelling, technical content presentation, and community updates.",
      ar: "الحضور الرقمي، السرد البصري، تقديم المحتوى التقني، ومتابعة منصات التواصل.",
    },
    introduction: {
      en: "The Social Media committee communicates ROBO's activities, technical culture, and public announcements across digital platforms with clarity and consistency.",
      ar: "تعمل لجنة وسائل التواصل الاجتماعي على إبراز أنشطة روبو وثقافته الهندسية وإعلاناته العامة عبر المنصات الرقمية بأسلوب واضح ومتسق.",
    },
    responsibilities: {
      en: [
        "Planning and publishing public community updates.",
        "Presenting technical topics clearly for students and visitors.",
        "Maintaining visual and editorial consistency across platforms.",
        "Highlighting public events, workshops, and community announcements.",
      ],
      ar: [
        "تخطيط ونشر التحديثات والإعلانات العامة للمجتمع.",
        "تقديم المحتوى التقني بأسلوب مبسّط وشيّق للطلاب والزوار.",
        "الحفاظ على اتساق الهوية البصرية والتحريرية عبر المنصات.",
        "تغطية الفعاليات العامة وورش العمل والأنشطة المجتمعية.",
      ],
    },
    focusAreas: {
      en: ["Digital Presence", "Content Presentation", "Community Announcements", "Visual Media"],
      ar: ["الحضور الرقمي", "تقديم المحتوى", "الإعلانات المجتمعية", "الإعلام البصري"],
    },
  },
  {
    slug: "core-tech",
    abbreviation: "Core Tech",
    category: "technical",
    name: {
      en: "Core Tech",
      ar: "التقنية الأساسية (Core Tech)",
    },
    shortDescription: {
      en: "Robotics, hardware development, electronics, Arduino, and embedded systems engineering.",
      ar: "الروبوتات، تطوير العتاد، الإلكترونيات، أردوينو، وهندسة الأنظمة المدمجة.",
    },
    introduction: {
      en: "Core Tech is the hardware and robotics engineering pillar of ROBO, focusing on hands-on electronics, embedded controllers, and electromechanical systems.",
      ar: "تمثّل لجنة Core Tech الركيزة الهندسية للروبوتات والعتاد في روبو، مع تركيز عملي على الإلكترونيات والأنظمة المدمجة والمتحكمات الدقيقة.",
    },
    responsibilities: {
      en: [
        "Organizing practical electronics, Arduino, and embedded systems sessions.",
        "Guiding hands-on robotics prototyping and hardware experimentation.",
        "Supporting technical preparation for robotics challenges and competitions.",
        "Sharing practical engineering standards for circuit and mechanical design.",
      ],
      ar: [
        "تنظيم جلسات عملية في الإلكترونيات و Arduino والأنظمة المدمجة.",
        "توجيه التجارب العملية وبناء النماذج الأولية للروبوتات.",
        "دعم الجاهزية التقنية للتحديات والمسابقات الهندسية.",
        "نشر الممارسات الهندسية السليمة في تصميم الدوائر والعتاد.",
      ],
    },
    focusAreas: {
      en: ["Robotics", "Electronics", "Arduino", "Embedded Systems", "Hardware Development"],
      ar: ["الروبوتات", "الإلكترونيات", "Arduino", "الأنظمة المدمجة", "تطوير العتاد"],
    },
  },
  {
    slug: "pi",
    abbreviation: "PI",
    category: "technical",
    name: {
      en: "Projects & Innovation",
      ar: "المشاريع والابتكار (PI)",
    },
    shortDescription: {
      en: "Technical ideation, applied innovation, multidisciplinary concepts, and prototype exploration.",
      ar: "الأفكار التقنية، الابتكار التطبيقي، تطوير المفاهيم متعددة التخصصات، واستكشاف النماذج الأولية.",
    },
    introduction: {
      en: "The Projects & Innovation committee encourages engineering curiosity, problem framing, and transforming promising technical concepts into structured prototypes.",
      ar: "تشجّع لجنة المشاريع والابتكار الفضول الهندسي وتحليل المشكلات وتحويل الأفكار التقنية الواعدة إلى مفاهيم ونماذج عملية.",
    },
    responsibilities: {
      en: [
        "Facilitating brainstorming and technical ideation sessions.",
        "Helping members refine engineering concepts and feasibility.",
        "Connecting hardware, software, and design perspectives.",
        "Promoting creative problem-solving across community activities.",
      ],
      ar: [
        "تيسير جلسات العصف الذهني وتوليد الأفكار التقنية.",
        "مساعدة الأعضاء على صياغة المفاهيم الهندسية ودراسة قابليتها للتنفيذ.",
        "الربط بين تخصصات العتاد والبرمجيات والتصميم الهندسي.",
        "تعزيز ثقافة حل المشكلات الإبداعي في أنشطة المجتمع.",
      ],
    },
    focusAreas: {
      en: ["Technical Ideation", "Applied Innovation", "Concept Validation", "System Thinking"],
      ar: ["توليد الأفكار التقنية", "الابتكار التطبيقي", "تقييم المفاهيم", "التفكير النظمي"],
    },
  },
  {
    slug: "it",
    abbreviation: "IT",
    category: "technical",
    name: {
      en: "Software & Technology",
      ar: "البرمجيات والتقنية (IT)",
    },
    shortDescription: {
      en: "Software development, programming fundamentals, digital tools, and modern web technologies.",
      ar: "تطوير البرمجيات، أساسيات البرمجة، الأدوات الرقمية، وتقنيات البرمجيات الحديثة.",
    },
    introduction: {
      en: "The IT committee drives software engineering culture in ROBO, covering programming practices, digital platforms, and software tooling that powers technical initiatives.",
      ar: "تقود لجنة البرمجيات والتقنية ثقافة هندسة البرمجيات في روبو، بما يشمل البرمجة والأدوات الرقمية وتقنيات الويب الداعمة لمبادرات المجتمع.",
    },
    responsibilities: {
      en: [
        "Delivering programming and software engineering workshops.",
        "Supporting digital tools and technical infrastructure for ROBO.",
        "Promoting clean architecture, version control, and collaborative coding.",
        "Exploring software integration with robotics and hardware systems.",
      ],
      ar: [
        "تقديم ورش عمل في البرمجة وهندسة البرمجيات.",
        "دعم الأدوات الرقمية والبنية التقنية لمبادرات روبو.",
        "نشر ممارسات البرمجة النظيفة وإدارة الإصدارات والعمل الجماعي.",
        "استكشاف تكامل البرمجيات مع أنظمة الروبوتات والعتاد.",
      ],
    },
    focusAreas: {
      en: ["Software Development", "Programming", "Digital Tools", "Web Technologies"],
      ar: ["تطوير البرمجيات", "البرمجة", "الأدوات الرقمية", "تقنيات الويب"],
    },
  },
  {
    slug: "oc",
    abbreviation: "OC",
    category: "operations",
    name: {
      en: "Organization Committee",
      ar: "لجنة التنظيم (OC)",
    },
    shortDescription: {
      en: "Event operations, on-ground logistics, scheduling, and reliable organizational execution.",
      ar: "تشغيل الفعاليات، اللوجستيات الميدانية، الجدولة، والتنفيذ التنظيمي الدقيق.",
    },
    introduction: {
      en: "The Organization Committee turns community plans into smooth, well-run workshops, technical sessions, and public events.",
      ar: "تحوّل لجنة التنظيم خطط المجتمع إلى ورش عمل وجلسات تقنية وفعاليات عامة منظمة وسلسة.",
    },
    responsibilities: {
      en: [
        "Planning and executing event logistics and venue coordination.",
        "Managing operational schedules and attendee flow during sessions.",
        "Coordinating supplies, equipment setup, and safety readiness.",
        "Supporting cross-committee operational delivery.",
      ],
      ar: [
        "تخطيط وتنفيذ اللوجستيات والتنسيق الميداني للفعاليات.",
        "إدارة الجداول الزمنية وتنظيم حركة الحضور أثناء الجلسات.",
        "تجهيز الأدوات والمعدات والتأكد من جاهزية بيئة العمل.",
        "مساندة جميع اللجان في التنفيذ التنظيمي للأنشطة.",
      ],
    },
    focusAreas: {
      en: ["Event Operations", "Logistics", "Execution Planning", "Venue Coordination"],
      ar: ["تشغيل الفعاليات", "اللوجستيات", "التخطيط التنفيذي", "تنظيم القاعات"],
    },
  },
] as const;
