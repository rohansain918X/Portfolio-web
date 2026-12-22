/**
 * SINGLE SOURCE OF TRUTH — Edit all of your personal details here.
 *
 * Guidelines:
 * - Only keep facts you have confirmed. Never invent dates, metrics, or links.
 * - Starter projects below are marked `isSample: true` with empty links so
 *   visitors clearly see they are placeholders until you replace them.
 * - The Gemini AI chatbot system prompt is automatically built from this file,
 *   so editing details here updates both the website and the chatbot.
 */

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  status: 'Core' | 'Learning';
  /** Short factual note kept intentionally simple (no invented ratings). */
  note: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  techStack: string[];
  /** Leave empty until a real deployment exists. */
  liveUrl: string;
  /** Leave empty until a real GitHub repository exists. */
  githubUrl: string;
  /** Always true for starter placeholder entries; displays a visible SAMPLE badge. */
  isSample: boolean;
  /** Schematic SVG variant used on the monochrome card and case-study header. */
  visualVariant: 'classifier' | 'digits' | 'predictor';
  caseStudy: {
    overview: string;
    problem: string;
    approach: string[];
    expectedOutput: string;
  };
}

export interface SocialLink {
  label: 'Instagram' | 'LinkedIn';
  handle: string;
  url: string;
}

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  benefit: string;
}

export interface ProcessStep {
  index: string;
  title: string;
  description: string;
}

export interface TestimonialItem {
  name: string;
  role: string;
  quote: string;
}

export interface ProfileConfig {
  name: string;
  firstName: string;
  lastName: string;
  initials: string;
  roleShort: string;
  roleFull: string;
  institution: string;
  location: string;
  learningPartner: string;
  about: string;
  availability: string;
  availabilityShort: string;
  email: string;
  socials: SocialLink[];
  heroCtas: {
    primary: string;
    secondary: string;
  };
  contactHeadline: string;
  servicesHeadline: string;
  services: ServiceItem[];
  processSteps: ProcessStep[];
  trustFacts: string[];
  /** Empty by default — section renders ONLY when real items are added here. */
  testimonials: TestimonialItem[];
  quoteOptions: {
    projectTypes: string[];
    timelines: string[];
    budgetRanges: string[];
  };
  chat: {
    assistantName: string;
    greeting: string;
    privacyNote: string;
    suggestionChips: string[];
  };
  skills: SkillItem[];
  projects: ProjectItem[];
}

export const PROFILE: ProfileConfig = {
  name: 'Rohan Sain',
  firstName: 'Rohan',
  lastName: 'Sain',
  initials: 'RS',
  roleShort: 'AI/ML Student · Learning with IBM',
  roleFull: 'AI/ML student (learning with IBM) at JECRC, Jaipur, India',
  institution: 'JECRC, Jaipur',
  location: 'Jaipur, India',
  learningPartner: 'IBM',
  about:
    "I'm an AI and ML student at JECRC, Jaipur, learning with IBM. I work with Python, C and C++, and I like turning ideas into small, working projects.",
  availability: 'Replies to messages 1:00 PM to 10:00 PM IST',
  availabilityShort: '1:00 PM – 10:00 PM IST',
  email: 'rohansain918@gmail.com',
  socials: [
    {
      label: 'Instagram',
      handle: '@rohansain918',
      url: 'https://www.instagram.com/rohansain918',
    },
    {
      label: 'LinkedIn',
      handle: 'rohan-sain-b46140426',
      url: 'https://www.linkedin.com/in/rohan-sain-b46140426',
    },
  ],
  heroCtas: {
    primary: 'See my work',
    secondary: 'Talk to my AI',
  },
  contactHeadline: "Have an idea? Let's build it.",
  servicesHeadline: 'Websites for your business',
  services: [
    {
      id: 'portfolio-sites',
      index: '01',
      title: 'Portfolio websites',
      benefit:
        'A clean personal site that presents your work clearly, loads fast on phones, and makes it easy for people to reach you.',
    },
    {
      id: 'business-landing',
      index: '02',
      title: 'Business landing pages',
      benefit:
        'A focused single page built around one clear offer and inquiry form so visitors understand what you do quickly.',
    },
    {
      id: 'small-business',
      index: '03',
      title: 'Small business websites',
      benefit:
        'Straightforward multi-section sites for your services, details, and contact options that you can easily keep updated.',
    },
    {
      id: 'ai-chatbot-sites',
      index: '04',
      title: 'Websites with an AI chatbot',
      benefit:
        'A website paired with a grounded chat assistant that answers common questions and passes real inquiries straight to you.',
    },
  ],
  processSteps: [
    {
      index: '01',
      title: 'Discuss',
      description:
        'Tell me what you need, who the site is for, and when you want it live.',
    },
    {
      index: '02',
      title: 'Plan and design',
      description:
        'We agree on the sections, content, and layout before development starts.',
    },
    {
      index: '03',
      title: 'Build',
      description:
        'I build the responsive site cleanly and share progress so you can review early.',
    },
    {
      index: '04',
      title: 'Launch and support',
      description:
        'We put the site live, check it across devices, and handle agreed follow-up fixes.',
    },
  ],
  trustFacts: [
    'Replies to messages 1:00 PM to 10:00 PM IST',
    'This website is an example of my work.',
  ],
  testimonials: [],
  quoteOptions: {
    projectTypes: [
      'Portfolio website',
      'Business landing page',
      'Small business website',
      'Website with an AI chatbot',
      'Something else',
    ],
    timelines: [
      'As soon as possible',
      'Within 2–4 weeks',
      'Within 1–2 months',
      'Flexible / just exploring',
    ],
    budgetRanges: [
      'Not sure yet',
      'Small starter scope',
      'Standard website scope',
      'Custom scope (discuss first)',
    ],
  },
  chat: {
    assistantName: 'Rohan’s AI',
    greeting:
      'Hi! I can answer questions about Rohan’s background, skills, sample projects, and availability. Reply in English or Hinglish.',
    privacyNote:
      'Privacy note: Chats are saved and mirrored so Rohan may read and join this conversation live.',
    suggestionChips: [
      'Who is Rohan?',
      'What skills does he have?',
      'Show sample projects',
      'Kab reply karte ho?',
    ],
  },
  skills: [
    {
      id: 'python',
      name: 'Python',
      category: 'Programming',
      status: 'Core',
      note: 'Used for scripting, data handling, and AI/ML projects.',
    },
    {
      id: 'c',
      name: 'C',
      category: 'Programming',
      status: 'Core',
      note: 'Foundational systems and problem-solving language.',
    },
    {
      id: 'cpp',
      name: 'C++',
      category: 'Programming',
      status: 'Core',
      note: 'Core language for logic building and structured programming.',
    },
    {
      id: 'ai-ml',
      name: 'AI and Machine Learning',
      category: 'Track · Learning with IBM',
      status: 'Learning',
      note: 'Currently learning core concepts and turning them into small working projects.',
    },
  ],
  projects: [
    {
      id: 'spam-email-classifier',
      index: '01',
      title: 'Spam Email Classifier',
      subtitle: 'SAMPLE · Text classification',
      description:
        'A sample project concept exploring how Python and scikit-learn can classify email text as spam or not spam.',
      techStack: ['Python', 'scikit-learn'],
      liveUrl: '',
      githubUrl: '',
      isSample: true,
      visualVariant: 'classifier',
      caseStudy: {
        overview:
          'SAMPLE placeholder entry illustrating an end-to-end binary text classification workflow built with Python and scikit-learn.',
        problem:
          'Separating unwanted spam messages from regular emails automatically using repeatable text preprocessing and supervised classification.',
        approach: [
          'Clean and tokenize raw email text before converting it into numerical features.',
          'Train a baseline scikit-learn classification pipeline on labeled sample data.',
          'Evaluate predictions on a held-out split and inspect misclassified examples.',
        ],
        expectedOutput:
          'A small working classifier that takes message text as input and returns a spam or non-spam label. Replace this SAMPLE entry with real notes and repository links once published.',
      },
    },
    {
      id: 'handwritten-digit-recognizer',
      index: '02',
      title: 'Handwritten Digit Recognizer',
      subtitle: 'SAMPLE · Image recognition',
      description:
        'A sample project concept exploring neural network digit recognition from 0 to 9 using Python and TensorFlow.',
      techStack: ['Python', 'TensorFlow'],
      liveUrl: '',
      githubUrl: '',
      isSample: true,
      visualVariant: 'digits',
      caseStudy: {
        overview:
          'SAMPLE placeholder entry outlining a beginner-friendly computer vision workflow using Python and TensorFlow.',
        problem:
          'Recognizing handwritten single digits (0–9) from small grayscale images despite variations in stroke thickness and alignment.',
        approach: [
          'Normalize grayscale image pixels into a consistent numeric range.',
          'Build and train a compact neural network in TensorFlow.',
          'Test inference on individual digit images and review confusion patterns.',
        ],
        expectedOutput:
          'A working prototype that predicts which digit from 0 to 9 appears in an input image. Replace this SAMPLE entry with real details and links once published.',
      },
    },
    {
      id: 'student-marks-predictor',
      index: '03',
      title: 'Student Marks Predictor',
      subtitle: 'SAMPLE · Data analysis & prediction',
      description:
        'A sample project concept using Python and pandas to organize tabular student data and explore mark prediction.',
      techStack: ['Python', 'pandas'],
      liveUrl: '',
      githubUrl: '',
      isSample: true,
      visualVariant: 'predictor',
      caseStudy: {
        overview:
          'SAMPLE placeholder entry describing a lightweight tabular data project structured around Python and pandas.',
        problem:
          'Turning raw tabular study records into clean, structured datasets suitable for basic exploratory analysis and score estimation.',
        approach: [
          'Load, clean, and inspect tabular data using pandas DataFrames.',
          'Handle missing or inconsistent rows and summarize simple feature trends.',
          'Use the prepared dataset to produce straightforward predicted mark estimates.',
        ],
        expectedOutput:
          'A small data workflow that prepares tabular input and outputs estimated marks. Replace this SAMPLE entry with real results and links once published.',
      },
    },
  ],
};

/** Helper to safely resolve profile facts inside API routes and components. */
export function getPublicProfileSummary() {
  return {
    name: PROFILE.name,
    role: PROFILE.roleFull,
    institution: PROFILE.institution,
    location: PROFILE.location,
    about: PROFILE.about,
    skills: PROFILE.skills.map((s) =>
      s.status === 'Learning' ? `${s.name} (learning)` : s.name
    ),
    availability: PROFILE.availability,
    email: PROFILE.email,
    socials: PROFILE.socials,
    projects: PROFILE.projects.map((p) => ({
      title: p.title,
      isSample: p.isSample,
      techStack: p.techStack,
      description: p.description,
      hasLiveUrl: Boolean(p.liveUrl),
      hasGithubUrl: Boolean(p.githubUrl),
    })),
  };
}
