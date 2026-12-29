import { siteConfig } from "@/lib/site-config";

export interface ContentSection {
  heading: string;
  body: string;
}

export interface ContentPageData {
  title: string;
  intro: string;
  sections: ContentSection[];
}

export const pageContent = {
  about: {
    title: `About ${siteConfig.name}`,
    intro: "A place where colleges, companies and communities run hackathons and competitions, and where people find and enter them.",
    sections: [
      {
        heading: "For participants",
        body: "One account for every competition: register, build a team, submit your work and see your results.",
      },
      {
        heading: "For organisers",
        body: "A public page, registrations, teams, submissions and results without building your own forms and spreadsheets.",
      },
      {
        heading: "How listings are checked",
        body: "Our team checks each organisation and listing before it goes public. Organisers stay responsible for running their competition and for its prizes.",
      },
    ],
  },
  help: {
    title: "Help Center",
    intro: "Find answers for browsing, accounts, practice limits and sample payments.",
    sections: [
      {
        heading: "Browsing",
        body: "Open Learn, Practice, Compete or Resources, then use search and filters. Each listing has details, dates and a next action.",
      },
      {
        heading: "Accounts",
        body: "Create an account with email and password. After sign-in you can enroll, register, attempt tests, book mentors and keep a dashboard.",
      },
      {
        heading: "Limits and payments",
        body: "Free practice and mock tests have daily or monthly limits. Paid checkout is simulated until Razorpay keys are connected.",
      },
    ],
  },
  careers: {
    title: "Careers",
    intro: "Open roles will be published here. Until hiring starts, you can still register interest after signing in.",
    sections: [
      {
        heading: "How hiring will work",
        body: "Each role will list the team, location and how to apply. Applications stay in your account once a live hiring flow is connected.",
      },
    ],
  },
  // Written from what the site does. A lawyer still has to review these two before launch.
  terms: {
    title: "Terms",
    intro: `These terms cover using ${siteConfig.name} to enter or host competitions.`,
    sections: [
      {
        heading: "Your account",
        body: `You must be ${siteConfig.minimumAge} or older. Give correct details, keep your password to yourself and use one account per person. We may block accounts that break these terms or a competition's rules.`,
      },
      {
        heading: "Entering a competition",
        body: "Each competition is run by its organiser, whose rules apply as well as these terms. The organiser decides who goes through and who wins. Only submit work you have the right to submit.",
      },
      {
        heading: "Hosting a competition",
        body: "You must be allowed to act for your organisation. Keep the listing accurate, run the competition as described, give the prizes you promise and use participants' details only to run that competition. We may refuse or take down a listing and will tell you why.",
      },
      {
        heading: "Money",
        body: "Entering and hosting are free. We do not collect fees or pay out prizes.",
      },
      {
        heading: "Your work",
        body: "What you submit stays yours. You let us store it and show it to the organiser so the competition can run. Any other rights an organiser wants must be in the competition's rules.",
      },
    ],
  },
  privacy: {
    title: "Privacy",
    intro: `What ${siteConfig.name} stores about you, why, and what you can do about it.`,
    sections: [
      {
        heading: "What we store",
        body: "Your name, email and a scrambled form of your password. Your profile: student or professional, college or employer, course, graduation year and date of birth. Your registrations, teams, submissions and results. Messages you send us. For security, the IP address and browser of each login.",
      },
      {
        heading: "Why",
        body: "To run your account and the competitions you enter, to check age and eligibility, to send emails about them and to stop misuse. We do not sell your details or use them for advertising.",
      },
      {
        heading: "Who sees it",
        body: "When you register, the organiser gets your name, email, college or employer, course and graduation year, and later your submissions. You agree to this each time. Organisers never get your date of birth. If you win, your team name, or your own name if there is none, appears on the competition's public page. Teammates see your name. The companies that host our website, database, files and email process data for us.",
      },
      {
        heading: "Cookies",
        body: "We use a cookie to keep you logged in. There are no advertising or tracking cookies.",
      },
      {
        heading: "Your choices",
        body: "You can see and correct your details on your profile page, and ask there for your account to be deleted. We then remove your login, profile and personal details. Results of competitions you took part in stay without your name. For anything else, write to us from the contact page.",
      },
    ],
  },
  refunds: {
    title: "Refund policy",
    intro: "Paid items will include a written refund window before checkout.",
    sections: [
      {
        heading: "Current demo",
        body: "Upgrade and paid enroll buttons do not charge a card. Live refunds need Razorpay keys and the approved policy text.",
      },
      {
        heading: "When payments go live",
        body: "The refund window, eligible items and contact path will be shown on the listing and at checkout.",
      },
    ],
  },
} as const satisfies Record<string, ContentPageData>;

export const careerRoles = [
  {
    id: "career-content",
    title: "Learning content associate",
    team: "Learn",
    location: "Remote, India",
    summary: "Help turn sample lessons into reviewed course outlines.",
  },
  {
    id: "career-support",
    title: "Learner support specialist",
    team: "Support",
    location: "Remote, India",
    summary: "Answer account, enrollment and practice questions.",
  },
];
