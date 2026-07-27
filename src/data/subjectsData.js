const subjectsData = [
  {
    id: 1,
    name: "الرياضيات",
    icon: "📘",
    description: "شرح مبسط للجبر والهندسة والمعادلات مع تدريبات متنوعة.",
    stages: ["secondary"],
    grades: ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"],
    status: "comingSoon",
    access: "premium",
    units: [
      {
        id: "u1",
        name: "الجبر",
        lessons: [
          { id: 1, title: "المعادلات من الدرجة الأولى", duration: "45 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 2, title: "المتباينات", duration: "40 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u2",
        name: "الهندسة",
        lessons: [
          { id: 3, title: "المثلثات", duration: "50 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 4, title: "الدوائر", duration: "35 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
        ],
      },
    ],
    lessons: [],
  },
  {
    id: 2,
    name: "الفيزياء",
    icon: "⚛️",
    description: "فهم القوانين الفيزيائية والتطبيقات العملية والمسائل.",
    stages: ["secondary"],
    grades: ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"],
    status: "comingSoon",
    access: "premium",
    units: [
      {
        id: "u1",
        name: "الميكانيكا",
        lessons: [
          { id: 1, title: "الحركة", duration: "45 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 2, title: "القوى", duration: "40 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 3, title: "الشغل والطاقة", duration: "50 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u2",
        name: "الكهرباء",
        lessons: [
          { id: 4, title: "الكهرباء", duration: "35 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 5, title: "المغناطيسية", duration: "45 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
        ],
      },
    ],
    lessons: [],
  },
  {
    id: 3,
    name: "الكيمياء",
    icon: "🧪",
    description: "شرح الذرة والروابط والتفاعلات والمفاهيم الكيميائية.",
    stages: ["secondary"],
    grades: ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"],
    status: "comingSoon",
    access: "premium",
    units: [
      {
        id: "u1",
        name: "البنية الذرية",
        lessons: [
          { id: 1, title: "الذرة", duration: "40 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 2, title: "الروابط الكيميائية", duration: "45 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u2",
        name: "التفاعلات الكيميائية",
        lessons: [
          { id: 3, title: "الأحماض والقواعد", duration: "50 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 4, title: "الاتزان الكيميائي", duration: "45 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
    ],
    lessons: [],
  },
  {
    id: 4,
    name: "الأحياء",
    icon: "🧬",
    description: "دروس منظمة عن الخلية والوراثة وجسم الإنسان.",
    stages: ["secondary"],
    grades: ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي"],
    status: "comingSoon",
    access: "premium",
    units: [
      {
        id: "u1",
        name: "علم الخلية",
        lessons: [
          { id: 1, title: "الخلية", duration: "35 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 2, title: "الوراثة", duration: "45 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u2",
        name: "علم الأحياء العام",
        lessons: [
          { id: 3, title: "التكاثر", duration: "40 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 4, title: "جسم الإنسان", duration: "55 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
    ],
    lessons: [],
  },
  {
    id: 5,
    name: "اللغة العربية",
    icon: "📚",
    description: "نحو وبلاغة وأدب ونصوص وتدريبات متوافقة مع المناهج المصرية.",
    stages: ["prep", "secondary"],
    grades: [
      "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي",
      "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي",
    ],
    status: "available",
    access: "free",
    units: [
      {
        id: "u1",
        name: "النحو",
        lessons: [
          { id: 1, title: "المبتدأ والخبر", duration: "45 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
          { id: 2, title: "الفاعل والمفعول به", duration: "40 دقيقة", video: "https://www.w3schools.com/html/mov_bbb.mp4", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u2",
        name: "البلاغة",
        lessons: [
          { id: 3, title: "التشبيه والاستعارة", duration: "50 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 4, title: "الكناية", duration: "35 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u3",
        name: "الأدب والنصوص",
        lessons: [
          { id: 5, title: "الشعر العربي", duration: "45 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 6, title: "النثر", duration: "40 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
    ],
    lessons: [],
  },
  {
    id: 6,
    name: "اللغة الإنجليزية",
    icon: "🇬🇧",
    description: "قواعد ومفردات وقراءة وكتابة بأسلوب مبسط.",
    stages: ["prep", "secondary"],
    grades: [
      "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي",
      "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي",
    ],
    status: "comingSoon",
    access: "premium",
    units: [
      {
        id: "u1",
        name: "Grammar",
        lessons: [
          { id: 1, title: "Tenses", duration: "45 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 2, title: "Sentence Structure", duration: "40 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
      {
        id: "u2",
        name: "Skills",
        lessons: [
          { id: 3, title: "Reading", duration: "50 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 4, title: "Writing", duration: "35 دقيقة", video: "#", pdf: "#", quiz: [] },
          { id: 5, title: "Vocabulary", duration: "30 دقيقة", video: "#", pdf: "#", quiz: [] },
        ],
      },
    ],
    lessons: [],
  },
  {
    id: 7,
    name: "الدراسات الاجتماعية",
    icon: "🌍",
    description: "التاريخ والجغرافيا والدراسات الوطنية للمرحلة الإعدادية.",
    stages: ["prep"],
    grades: ["الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي"],
    status: "comingSoon",
    access: "premium",
    units: [],
    lessons: [],
  },
  {
    id: 8,
    name: "البرمجة وتكنولوجيا المعلومات",
    icon: "💻",
    description: "أساسيات التفكير البرمجي والتكنولوجيا الرقمية.",
    stages: ["prep", "secondary"],
    grades: [
      "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي",
      "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي",
    ],
    status: "comingSoon",
    access: "premium",
    units: [],
    lessons: [],
  },
];

export default subjectsData;
