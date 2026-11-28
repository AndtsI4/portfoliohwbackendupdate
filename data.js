/**
 * Portfolio backend in-memory data store for Andria Tsitsishvili
 */

const users = [
  {
    id: 1,
    name: "ანდრია ციციშვილი",
    nameEn: "Andria Tsitsishvili",
    handle: "andtsi4",
    age: 20,
    position: "Systems, Algorithm & Full-Stack Developer",
    status: "ღიაა ახალი გამოწვევებისა და პროექტებისთვის",
    location: "Tbilisi, Georgia",
    email: "andria.tsitsishvilite06@geolab.edu.ge",
    github: "https://github.com/AndtsI4",
    academy: "GeoLab Full-Stack Course",
    systemSpecs: {
      os: "Void Linux x86_64",
      wm: "Sway (Wayland)",
      shell: "bash / zsh",
      editor: "Neovim / VS Code",
      compilers: "GCC 14.2 / Clang 18"
    },
    bio: "ვწერ ეფექტურ C++ ალგორითმებს, ვქმნი თანამედროვე React, Express.js და Python ვებ-სისტემებს და ვაპროგრამებ Arduino მიკროკონტროლერებს."
  }
];

const projects = [
  {
    id: 1,
    slug: "ecommerce",
    category: "web",
    title: "Flask & SQLAlchemy CRUD Web Platform",
    description:
      "მონაცემთა ბაზასთან ინტეგრირებული ვებ-აპლიკაცია CRUD ოპერაციებით, ავტორიზაციით, სესიების მართვითა და RESTful ენდფოინთებით.",
    technologies: ["Python", "Flask", "SQLAlchemy", "Tailwind CSS", "REST API"],
    githubUrl: "https://github.com/AndtsI4/portfoliohw",
    highlights: [
      "მოდულარული სტრუქტურა Application Factory პატერნით",
      "უსაფრთხო პაროლების ჰეშირება Werkzeug-ით",
      "მონაცემთა ვალიდაცია და CSRF დაცვა"
    ]
  },
  {
    id: 2,
    slug: "cpp-coding",
    category: "algo",
    title: "C++ Competitive Algorithm Suite",
    description:
      "ოპტიმიზებული ალგორითმების ბიბლიოთეკა რთული მათემატიკური და გრაფული ამოცანებისთვის (Codeforces & LeetCode).",
    technologies: ["C++20", "STL", "Graph Theory", "Dynamic Programming", "Bitmasking"],
    githubUrl: "https://github.com/AndtsI4/portfoliohw",
    highlights: [
      "Shortest Path: Dijkstra & Bellman-Ford",
      "Range Queries: Segment Tree & Fenwick Tree (BIT)",
      "Disjoint Set Union (DSU) path compression-ით"
    ]
  },
  {
    id: 3,
    slug: "arduino-iot",
    category: "hardware",
    title: "Smart Microcontroller Telemetry Hub",
    description:
      "ავტონომიური აპარატურული გადაწყვეტილება Arduino-ზე: მრავალარხიანი სენსორული მონაცემების შეგროვება, I2C ეკრანზე ასახვა და სერიული ტელემეტრია.",
    technologies: ["Arduino", "Embedded C++", "I2C", "SPI", "Sensors"],
    githubUrl: "https://github.com/AndtsI4/portfoliohw",
    highlights: [
      "არაბლოკირებადი millis() ტაიმერები delay()-ს ნაცვლად",
      "I2C 0.96 OLED დისპლეის დრაივერის ინტეგრაცია",
      "ტემპერატურის, განათებისა და დისტანციის რეალურ დროში დამუშავება"
    ]
  }
];

const skills = [
  {
    id: 1,
    slug: "cpp",
    title: "C++ Competitive Coding",
    level: "Advanced",
    tags: ["C++20", "STL", "Algorithms", "Data Structures", "Segment Trees"]
  },
  {
    id: 2,
    slug: "web",
    title: "Full-Stack Web Engineering",
    level: "Intermediate / Advanced",
    tags: ["React 18", "Node.js", "Express.js", "Python Flask", "SQLAlchemy", "Tailwind CSS"]
  },
  {
    id: 3,
    slug: "hardware",
    title: "Hardware & IoT Systems",
    level: "Intermediate",
    tags: ["Arduino", "Embedded C++", "I2C / SPI", "Sensors", "Cybersecurity Basics"]
  },
  {
    id: 4,
    slug: "os",
    title: "Unix & Systems Architecture",
    level: "Advanced",
    tags: ["Void Linux", "Sway / Wayland", "Bash Scripting", "Runit", "Git"]
  }
];

module.exports = {
  users,
  projects,
  skills
};
