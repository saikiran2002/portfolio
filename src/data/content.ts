export interface Publication {
  title: string
  authors: string
  venue: string
  year: number
  doi?: string
  link?: { label: string; url: string }
  note?: string
}

export interface Experience {
  role: string
  org: string
  dates: string
  location?: string
  bullets: { text: string; link?: { label: string; url: string } }[]
  current?: boolean
}

export interface Education {
  degree: string
  school: string
  years: string
  gpaLabel: string
  gpaValue: string
  detail: string
  detailLink?: { label: string; url: string }
}

export interface AwardPhoto {
  src: string // paths are relative to the site root
  thumb: string
  alt: string
  caption: string
}

// An award with its own page: the card on the home page links to `path`
export interface AwardDetail {
  path: string
  event: string
  work: string
  team: string
  where: string
  // the first link is shown as the primary button; relative hrefs are from the site root
  links?: { label: string; href: string; icon: string }[]
  galleries: { title: string; photos: AwardPhoto[] }[]
}

export interface Award {
  date: string
  category: string
  title: string
  description: string
  url?: string
  detail?: AwardDetail
}

export interface NewsMedia {
  label: string
  url: string
  type: 'photo' | 'video'
  /** small preview image (for a video, a frame from it): shown inline; without one the item gets a text button */
  thumb?: string
}

export interface NewsItem {
  date: string
  year: number
  text: string
  media?: NewsMedia[]
}

export const profile = {
  name: 'Naga Datha Saikiran Battula',
  pronouns: '(He/Him)',
  role: 'PhD Student, NJIT',
  advisor: {
    name: 'Dr. Aritra Dasgupta',
    url: 'https://aedeegee.github.io/',
  },
  photo: 'Profile.jpeg',
  cv: 'saikiran-resume.pdf',
  about: [
    "I am a PhD student in Data Science at the New Jersey Institute of Technology, working in NJIT's Intelligible Information Visualization (NiiV) lab under Dr. Aritra Dasgupta. I am an aspiring researcher with a strong background in Natural Language Processing, LLM architectures, and data science fundamentals.",
    'My work focuses on developing and deploying innovative, data-driven solutions that enhance the use of conversational AI in real-time, dynamic systems — including a Human-AI conversational interface for real-time safeguarding of power grids and multimodal attribute-extraction pipelines for question-answering in science domains.',
  ],
  socials: [
    { label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', url: 'https://www.linkedin.com/in/naga-datha-saikiran-battula-a62749206/' },
    { label: 'GitHub', icon: 'fa-brands fa-github', url: 'https://github.com/saikiran2002' },
    { label: 'Google Scholar', icon: 'fa-solid fa-graduation-cap', url: 'https://scholar.google.com/citations?user=APls0i4AAAAJ' },
    { label: 'ORCID', icon: 'fa-brands fa-orcid', url: 'https://orcid.org/0009-0003-7656-0194' },
  ],
  interests: [
    'Large Language Models',
    'Computer Vision',
    'Data Visualization',
    'AI Ethics',
    'Reinforcement Learning',
    'Space Exploration',
    'Black Hole Theory',
  ],
  contact: {
    emails: ['battulasaikiran2002@gmail.com'],
    location: 'New Jersey, USA',
  },
}

export const publications: Publication[] = [
  {
    title:
      'Relevance is not enough: A Communication-Oriented Retrieval System for Consequential Scientific Question Answering',
    authors: 'A. Nakarmi, N. D. S. Battula, A. Diaz, A. Dasgupta',
    venue: 'Conference on Empirical Methods in Natural Language Processing (EMNLP)',
    year: 2026,
  },
  {
    title: 'Rationalize: Shared Semantic Reasoning for Human-AI Alignment',
    authors: 'A. Dasgupta, N. D. S. Battula, A. Nakarmi, S. Sen, S. Ghosh, X. Song',
    venue: 'arXiv preprint',
    year: 2026,
    link: { label: 'arXiv:2605.30632', url: 'https://arxiv.org/abs/2605.30632' },
  },
  {
    title:
      'A Scientist-in-the-Loop Data Analytics Framework for Intelligent Simulation Model Tuning and Validation',
    authors: 'A. Dasgupta, N. D. S. Battula',
    venue: 'New Jersey Institute of Technology',
    year: 2025,
  },
  {
    title: 'Surveying the role of visual analytics in human-machine teaming',
    authors: 'N. D. S. Battula',
    venue: "Master's Thesis, New Jersey Institute of Technology",
    year: 2024,
    link: { label: 'Thesis', url: 'https://digitalcommons.njit.edu/theses/2946/' },
  },
  {
    title:
      'Deep-Learning Residual Network Based Image Analysis for an Efficient Two-Stage Recognition of Neurological Disorders',
    authors: 'N. D. S. Battula, H. R. Kambhampaty, Y. Vijayalata, R. N. Ashlin Deepa',
    venue: '2nd International Conference for Innovation in Technology (INOCON)',
    year: 2023,
    doi: 'https://doi.org/10.1109/INOCON57975.2023.10101037',
  },
  {
    title: 'Network Optimization of Large-Scale CNNs for Applications in Autonomous Machines',
    authors: 'H. R. Kambhampaty, N. D. S. Battula, S. Rentala, S. C. Challa, A. K.',
    venue: '2nd International Conference for Innovation in Technology (INOCON)',
    year: 2023,
    doi: 'https://doi.org/10.1109/INOCON57975.2023.10101330',
  },
  {
    title: "A Novel Deep-Learning Based Classification of Alzheimer's Disease in Adults",
    authors: 'H. R. Kambhampaty, N. D. S. Battula, Y. Vijayalata, A. D. R. N.',
    venue: 'IEEE Delhi Section Conference (DELCON)',
    year: 2022,
    doi: 'https://doi.org/10.1109/DELCON54057.2022.9752991',
  },
]

export const awards: Award[] = [
  {
    date: 'Sep 2026',
    category: 'Challenge',
    title: 'First Place, IEEE VIS 2026 VISxGenAI Challenge',
    description:
      'Won first place for an agentic pipeline that takes datasets and guiding questions as input and generates visual data reports as output. The work was presented at IEEE VIS 2026 in Boston in November 2026.',
    url: 'https://ieeevis.org/year/2026/program/content/56f42275-c01f-4d71-ba53-321afb82e483/',
    detail: {
      path: 'awards/vis2026/',
      event: 'VISxGenAI: 2nd Workshop on GenAI, Agents, and the Future of VIS · IEEE VIS 2026',
      work: 'Generate, Validate, Repair: Reliable Visual Data Reporting with LLM Agents',
      team: 'Naga Datha Saikiran Battula, Vrushali Koli, Bayan Divaaniaazar, Aritra Dasgupta',
      where: 'November 2026 · Boston, MA',
      links: [
        { label: 'Paper', href: 'awards/vis2026/work/VISXGENAI_CHALLENGE_2026.pdf', icon: 'fa-solid fa-file-lines' },
        {
          label: 'IEEE VIS program',
          href: 'https://ieeevis.org/year/2026/program/content/56f42275-c01f-4d71-ba53-321afb82e483/',
          icon: 'fa-solid fa-arrow-up-right-from-square',
        },
        { label: 'Challenge website', href: 'https://visagent.org/', icon: 'fa-solid fa-arrow-up-right-from-square' },
        { label: 'Interactive report', href: 'awards/vis2026/report/index.html', icon: 'fa-solid fa-chart-line' },
      ],
      galleries: [
        {
          title: 'The Award',
          photos: [
            {
              src: 'awards/vis2026/certificate.jpg',
              thumb: 'awards/vis2026/certificate-thumb.jpg',
              alt: 'VISxGenAI challenge winner certificate from IEEE VIS 2026',
              caption: 'The VISxGenAI challenge-winner certificate',
            },
            {
              src: 'awards/vis2026/receiving-certificate.jpg',
              thumb: 'awards/vis2026/receiving-certificate-thumb.jpg',
              alt: 'Receiving the certificate in front of the VIS 2026 banner',
              caption: 'Receiving the certificate',
            },
          ],
        },
        {
          title: 'The Presentation',
          photos: [
            {
              src: 'awards/vis2026/presentation.jpg',
              thumb: 'awards/vis2026/presentation-thumb.jpg',
              alt: 'Presenting Generate, Validate, Repair on stage at the VISxGenAI workshop',
              caption: 'Presenting “Generate, Validate, Repair” at the VISxGenAI workshop',
            },
            {
              src: 'awards/vis2026/presentation-podium.jpg',
              thumb: 'awards/vis2026/presentation-podium-thumb.jpg',
              alt: 'At the podium during the VISxGenAI workshop talk',
              caption: 'At the podium',
            },
            {
              src: 'awards/vis2026/presentation-audience.jpg',
              thumb: 'awards/vis2026/presentation-audience-thumb.jpg',
              alt: 'Presenting to the workshop audience, seen from the back of the room',
              caption: 'Presenting to the workshop audience',
            },
            {
              src: 'awards/vis2026/presentation-results.jpg',
              thumb: 'awards/vis2026/presentation-results-thumb.jpg',
              alt: 'Presenting the evaluation results slide',
              caption: 'Walking through the evaluation results',
            },
            {
              src: 'awards/vis2026/presentation-room.jpg',
              thumb: 'awards/vis2026/presentation-room-thumb.jpg',
              alt: 'Wide view of the VISxGenAI workshop session room',
              caption: 'The VISxGenAI workshop session',
            },
          ],
        },
        {
          title: 'At the Conference',
          photos: [
            {
              src: 'awards/vis2026/group-1.jpg',
              thumb: 'awards/vis2026/group-1-thumb.jpg',
              alt: 'Group photo at the VIS 2026 venue',
              caption: 'With the group at VIS 2026',
            },
            {
              src: 'awards/vis2026/group-2.jpg',
              thumb: 'awards/vis2026/group-2-thumb.jpg',
              alt: 'Another group photo at the VIS 2026 venue',
              caption: 'The group at VIS 2026',
            },
            {
              src: 'awards/vis2026/with-arvind-satyanarayan.jpg',
              thumb: 'awards/vis2026/with-arvind-satyanarayan-thumb.jpg',
              alt: 'Selfie with Arvind Satyanarayan at VIS 2026',
              caption: 'With Arvind Satyanarayan',
            },
            {
              src: 'awards/vis2026/with-vidya-setlur.jpg',
              thumb: 'awards/vis2026/with-vidya-setlur-thumb.jpg',
              alt: 'With Vidya Setlur at the VISions session, VIS 2026',
              caption: 'With Vidya Setlur at VISions',
            },
          ],
        },
        {
          title: 'Museum Visit',
          photos: [
            {
              src: 'awards/vis2026/museum-endgame.jpg',
              thumb: 'awards/vis2026/museum-endgame-thumb.jpg',
              alt: 'Claude Shannon’s Endgame chess machine in a glass case',
              caption: 'Claude Shannon’s “Endgame” chess machine (1950)',
            },
            {
              src: 'awards/vis2026/museum-robotic-arm.jpg',
              thumb: 'awards/vis2026/museum-robotic-arm-thumb.jpg',
              alt: 'A robotic arm on display',
              caption: 'A robotic arm on display',
            },
            {
              src: 'awards/vis2026/museum-plasma-experiment.jpg',
              thumb: 'awards/vis2026/museum-plasma-experiment-thumb.jpg',
              alt: 'A plasma science experiment instrument in a glass case',
              caption: 'A plasma science experiment',
            },
            {
              src: 'awards/vis2026/museum-lab-apparatus.jpg',
              thumb: 'awards/vis2026/museum-lab-apparatus-thumb.jpg',
              alt: 'Metal laboratory columns and apparatus on display',
              caption: 'Laboratory apparatus on display',
            },
            {
              src: 'awards/vis2026/museum-deep-sea-vehicle.jpg',
              thumb: 'awards/vis2026/museum-deep-sea-vehicle-thumb.jpg',
              alt: 'A yellow autonomous underwater vehicle rated to a depth of 6,000 metres',
              caption: 'An autonomous deep-sea vehicle, rated to 6,000 m',
            },
            {
              src: 'awards/vis2026/museum-ocean-floats.jpg',
              thumb: 'awards/vis2026/museum-ocean-floats-thumb.jpg',
              alt: 'A tall ocean instrument string topped with yellow floats',
              caption: 'Ocean instrument floats',
            },
            {
              src: 'awards/vis2026/museum-camera-rig.jpg',
              thumb: 'awards/vis2026/museum-camera-rig-thumb.jpg',
              alt: 'A suspended underwater camera frame with lights and a small monitor',
              caption: 'An underwater camera rig',
            },
            {
              src: 'awards/vis2026/museum-crochet-reef.jpg',
              thumb: 'awards/vis2026/museum-crochet-reef-thumb.jpg',
              alt: 'A wall-sized, colourful crocheted coral reef installation',
              caption: 'A crocheted coral reef installation',
            },
          ],
        },
      ],
    },
  },
]

export const experiences: Experience[] = [
  {
    role: 'Doctoral Researcher',
    org: "New Jersey Institute of Technology",
    dates: 'Jan 2025 – Present',
    location: 'Newark, NJ',
    current: true,
    bullets: [
      { text: 'Developed an interactive Human-AI conversational interface for real-time safeguarding of power grids.' },
      { text: 'Implemented an attribute-extraction pipeline for multimodal data (text and images) analysis and question-answering in science domains.' },
    ],
  },
  {
    role: 'Graduate Research Assistant',
    org: "NJIT's Intelligible Information Visualization (NiiV) Lab",
    dates: 'Feb 2024 – Dec 2024',
    location: 'Newark, NJ',
    bullets: [
      { text: 'Worked on validation of model-based simulations of the Weather Research & Forecast (WRF) Model by steering with different climate-science-based physics parameters.' },
    ],
  },
]

export const education: Education[] = [
  {
    degree: 'Ph.D. in Data Science',
    school: 'New Jersey Institute of Technology',
    years: 'Jan 2025 – Present',
    gpaLabel: 'In',
    gpaValue: 'Progress',
    detail: 'Research in Human-AI collaboration, NLP, and intelligible information visualization at the NiiV lab.',
  },
  {
    degree: 'M.S. in Data Science',
    school: 'New Jersey Institute of Technology',
    years: 'Sep 2023 – Dec 2024',
    gpaLabel: 'GPA',
    gpaValue: '3.91 / 4.0',
    detail: 'Thesis:',
    detailLink: {
      label: 'Surveying the role of visual analytics in human-machine teaming',
      url: 'https://digitalcommons.njit.edu/theses/2946/',
    },
  },
  {
    degree: 'B.Tech in Computer Science and Engineering',
    school: 'Gokaraju Rangaraju Institute of Engineering and Technology',
    years: 'Aug 2019 – May 2023',
    gpaLabel: 'GPA',
    gpaValue: '9.53 / 10',
    detail: 'Published three IEEE conference papers on deep learning during undergraduate studies.',
  },
]

export const news: NewsItem[] = [
  {
    date: 'Nov 2026',
    year: 2026,
    text: 'Won first place in the IEEE VIS 2026 VISxGenAI Challenge for "Generate, Validate, Repair: Reliable Visual Data Reporting with LLM Agents", and presented the work at IEEE VIS 2026 in Boston.',
    media: [
      {
        label: 'Receiving the certificate',
        url: 'awards/vis2026/receiving-certificate.jpg',
        thumb: 'awards/vis2026/receiving-certificate-thumb.jpg',
        type: 'photo',
      },
      {
        label: 'The VISxGenAI challenge-winner certificate',
        url: 'awards/vis2026/certificate.jpg',
        thumb: 'awards/vis2026/certificate-thumb.jpg',
        type: 'photo',
      },
    ],
  },
  {
    date: 'May 2026',
    year: 2026,
    text: 'Completed my Ph.D. qualifying exam at NJIT.',
  },
  {
    date: '2026',
    year: 2026,
    text: 'AI Exploration Day: A student research showcase at NJIT, where I presented my work on Human-AI collaboration for safeguarding power grids.',
    media: [
      { label: 'Presenting at AI Exploration Day', url: 'AI_exploration_1.jpeg', thumb: 'AI_exploration_1-thumb.jpg', type: 'photo' },
    ],
  },
  {
    date: 'Nov 2025',
    year: 2025,
    text: 'Visited Siemens to discuss Human-AI collaboration for safeguarding power grids, part of our research collaboration with PNNL (Pacific Northwest National Laboratory).',
  },
  {
    date: 'Jan 2025',
    year: 2025,
    text: "Started my Ph.D. in Data Science at NJIT, continuing at the NiiV lab with Dr. Aritra Dasgupta.",
  },
  {
    date: 'Dec 2024',
    year: 2024,
    text: 'Graduated with an M.S. in Data Science from NJIT (GPA 3.91/4.0)',
    media: [
      { label: 'M.S. graduation', url: 'MS_Graduate.jpeg', thumb: 'MS_Graduate-thumb.jpg', type: 'photo' },
      { label: 'M.S. graduation video', url: 'MS_Graduate_video.mp4', thumb: 'MS_Graduate_video-thumb.jpg', type: 'video' },
    ],
  },
  {
    date: 'Dec 2024',
    year: 2024,
    text: 'Successfully defended my M.S. thesis titled "Surveying the role of visual analytics in human-machine teaming" at NJIT.',
    media: [{ label: 'M.S. thesis defense', url: 'MS_thesis.jpeg', thumb: 'MS_thesis-thumb.jpg', type: 'photo' }],
  },
  {
    date: 'Feb 2024',
    year: 2024,
    text: "Joined NJIT's NiiV lab as a Graduate Research Assistant.",
  },
]
