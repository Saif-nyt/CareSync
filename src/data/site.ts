/**
 * Site-level content: navigation, contact details and support information.
 * Placeholder content for `GET /api/site-settings`.
 */

export interface NavLink {
  label: string;
  href: string;
  /** `false` marks a destination that is not built yet. */
  available: boolean;
  description?: string;
}

export const primaryNav: NavLink[] = [
  { label: "Home", href: "/", available: true },
  { label: "Find Specialists", href: "/specialists", available: true },
  { label: "Clinics", href: "/clinics", available: true },
  { label: "Departments", href: "/departments", available: true },
  { label: "How It Works", href: "/#how-it-works", available: true },
  { label: "AI Health Assistant", href: "/assistant", available: true },
];

export const footerNav: { title: string; links: NavLink[] }[] = [
  {
    title: "Care",
    links: [
      { label: "Find a specialist", href: "/specialists", available: true },
      { label: "Find a clinic", href: "/clinics", available: true },
      { label: "Browse departments", href: "/departments", available: true },
      { label: "AI Health Assistant", href: "/assistant", available: true },
      { label: "How CareSync works", href: "/#how-it-works", available: true },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about", available: true },
      { label: "Contact & support", href: "/contact", available: true },
      { label: "Clinical standards", href: "/about#standards", available: true },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login", available: true },
      { label: "Create an account", href: "/register", available: true },
      { label: "Specialist sign-up", href: "/register?type=doctor", available: true },
      { label: "Clinic sign-up", href: "/register?type=clinic", available: true },
    ],
  },
];

export const contactDetails = {
  supportEmail: "support@caresync.com",
  appointmentHelpline: "+880 9612 345678",
  appointmentHelplineHours: "Daily, 8:00 AM – 10:00 PM (BST)",
  /** Genuine Bangladesh public emergency numbers. */
  emergencyAmbulance: "999",
  nationalHealthLine: "16263",
  headOffice: {
    name: "CareSync Health Technologies",
    lines: ["Level 7, Concord Tower", "113 Gulshan Avenue, Gulshan 1", "Dhaka 1212, Bangladesh"],
  },
  officeHours: "Sunday – Thursday, 9:00 AM – 6:00 PM (BST)",
};

export const socialLinks = [
  { label: "CareSync on X", href: "https://x.com", icon: "x" as const },
  { label: "CareSync on Facebook", href: "https://facebook.com", icon: "facebook" as const },
  { label: "CareSync on LinkedIn", href: "https://linkedin.com", icon: "linkedin" as const },
];
