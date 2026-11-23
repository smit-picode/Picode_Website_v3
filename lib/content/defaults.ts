import type { CaseStudy, Office, SiteSettings } from "@/lib/content/types";

/**
 * Seed content used until an admin edits it in /admin.
 * ⚠️ Phone numbers, addresses and email domains are PLACEHOLDERS — replace
 * them from the admin panel (or here) with real details before launch.
 */
export const defaultOffices: Office[] = [
  {
    id: "bengaluru",
    name: "Picode India",
    code: "BLR",
    city: "Bengaluru",
    country: "India",
    countryCode: "IN",
    label: "Headquarters",
    address: "Level 5, Tech Park, Outer Ring Road, Bengaluru, Karnataka 560103, India",
    phone: "+91 80 0000 0000",
    email: "india@picode.ai",
    timezone: "IST (UTC+5:30)",
    lat: 12.9716,
    lng: 77.5946,
    isHeadquarters: true,
  },
  {
    id: "dubai",
    name: "Picode Middle East",
    code: "DXB",
    city: "Dubai",
    country: "United Arab Emirates",
    countryCode: "AE",
    label: "Middle East",
    address: "Office 1201, Business Bay, Dubai, United Arab Emirates",
    phone: "+971 4 000 0000",
    email: "uae@picode.ai",
    timezone: "GST (UTC+4)",
    lat: 25.1865,
    lng: 55.2622,
    isHeadquarters: false,
  },
];

export const defaultSettings: SiteSettings = {
  generalEmail: "hello@picode.ai",
  salesEmail: "sales@picode.ai",
  careersEmail: "careers@picode.ai",
  supportEmail: "support@picode.ai",
  responseTime: "Within one business day",
  whatsapp: "",
  show: { generalEmail: true, salesEmail: true, careersEmail: true, supportEmail: true, responseTime: true, whatsapp: true },
};

const study = (
  s: Omit<CaseStudy, "logo" | "desktopImage" | "mobileImage" | "url" | "published" | "facts" | "stack" | "features"> &
    Partial<Pick<CaseStudy, "url" | "facts" | "stack" | "features">>,
): CaseStudy => ({
  url: "",
  logo: "",
  desktopImage: "",
  mobileImage: "",
  published: true,
  facts: [],
  stack: [],
  features: [],
  ...s,
});

/**
 * Seed case studies. Client descriptions and facts come from each client's public pages
 * and press (App Store listings, Gulf News, Signé Magazine, The National, the UK Charity
 * Commission register); "What we did" describes Picode's part. Screenshots and logos can be
 * uploaded in /admin → Case studies; until then the site renders branded previews.
 */
export const defaultCaseStudies: CaseStudy[] = [
  study({
    id: "mazingday",
    name: "Mazingday",
    category: "Lifestyle · iOS & Android app",
    location: "",
    headline: "Free time,",
    headlineAccent: "perfectly planned.",
    summary:
      "MazingDay suggests what to do next, for yourself or the people you love, from a library of more than 23,000 activities, including ones you'd never have thought of.",
    challenge:
      "Turn a very large catalogue of activities into suggestions that feel personal, and make planning and booking them effortless on a phone, for a subscription product that has to earn its place every month.",
    services: [
      {
        title: "UI/UX design",
        description: "User-centred, data-driven flows for discovering, saving and planning activities, designed to keep people coming back.",
      },
      { title: "App development", description: "Native-feel iOS and Android apps, with the booking process automated to keep operating costs down." },
    ],
    outcome:
      "A subscription app with monthly, quarterly and annual plans, where finding something to do takes a few taps instead of an evening of searching.",
    facts: [
      { value: "23,000+", label: "activities to discover" },
      { value: "3", label: "subscription plans" },
      { value: "2", label: "platforms: iOS & Android" },
    ],
    stack: ["iOS", "Android", "In-app subscriptions", "Recommendations"],
    features: ["Daily suggestions", "Plan for loved ones", "Saved activities", "Bookings"],
    accent: "#E8743B",
    preview: "mobile",
    order: 0,
  }),
  study({
    id: "vaultwealth",
    name: "VaultWealth",
    category: "Fintech · Web & mobile",
    location: "Abu Dhabi, UAE",
    headline: "Invest",
    headlineAccent: "responsibly.",
    summary:
      "Vault is a UAE private-wealth platform: a dedicated adviser, customisable equity and bond portfolios, private-market access and global investing, regulated by the ADGM's FSRA.",
    challenge:
      "Make private-banking-grade wealth management feel simple and trustworthy for clients investing from $100K to $5M+, without losing the human adviser at the centre of it.",
    services: [
      {
        title: "Journey design",
        description: "A guided goals → current wealth → plan journey that improves the customer experience, lifts conversion and builds loyalty.",
      },
      {
        title: "Product development",
        description: "Investment products and portfolio views that meet investors' needs and create new revenue for the business.",
      },
    ],
    outcome:
      "Clients go from first visit to a personal plan in three clear steps, and follow portfolios, savings and private-market holdings in one place on web and mobile.",
    facts: [
      { value: "$100K–5M+", label: "client portfolio range" },
      { value: "3-step", label: "goals-to-plan journey" },
      { value: "FSRA", label: "regulated in ADGM" },
    ],
    stack: ["Web app", "iOS", "Android", "Portfolio analytics"],
    features: ["Personal plan", "Portfolios", "Private markets", "High-yield savings"],
    accent: "#1E6B4C",
    preview: "both",
    order: 1,
  }),
  study({
    id: "yla-metal",
    name: "Yla-Metal",
    category: "Luxury furniture · Shopify",
    location: "Dubai, UAE",
    url: "https://yla-metal.com",
    headline: "Nature, crafted",
    headlineAccent: "into luxury.",
    summary:
      "Yla is a Dubai atelier making sculptural indoor furniture in metal. Its debut Audace Collection comes from founder Benoît Rondard, after two decades in metal design, with designer Rémi Damilleville.",
    challenge:
      "Launch a new luxury brand online with a storefront that feels like a gallery, not a catalogue, while keeping Shopify's checkout behind it and staying fast and visible in search.",
    services: [
      {
        title: "Custom Shopify frontend",
        description: "A bespoke headless storefront on Shopify's Storefront API that reflects the brand's high-end, architectural design.",
      },
      {
        title: "Performance & prerendering",
        description: "Server rendering, prerendering and SEO best practice for fast loads and a seamless browsing experience.",
      },
    ],
    outcome:
      "A launch-ready storefront for the Audace Collection: editorial product pages, Shopify commerce underneath, and pages that load fast and are built to rank.",
    facts: [
      { value: "Audace", label: "debut collection" },
      { value: "20 yrs", label: "of metal design behind it" },
      { value: "Headless", label: "Shopify storefront" },
    ],
    stack: ["Shopify", "Storefront API", "Server-side rendering", "SEO"],
    features: ["The collection", "Sculptural pieces", "Craftsmanship", "Enquire"],
    accent: "#0E5A5F",
    preview: "both",
    order: 2,
  }),
  study({
    id: "breakbread",
    name: "Breakbread",
    category: "Social dining · Web & mobile",
    location: "Sharjah, UAE",
    headline: "Make it",
    headlineAccent: "a moment.",
    summary:
      "Breakbread is a UAE marketplace for supper clubs, brunches, workshops and private chef's tables, where vetted local hosts list their events and guests book a seat at the table.",
    challenge:
      "Move a live, growing marketplace off its Ruby backend to something that scales in real time, without pausing bookings or destabilising the apps hosts and guests already use.",
    services: [
      {
        title: "Backend migration to Supabase",
        description: "Moved core services from Ruby to Supabase for scalable, real-time data management.",
      },
      {
        title: "Legacy system maintenance",
        description: "Ongoing support and improvements to the existing stack to keep the platform stable throughout the transition.",
      },
    ],
    outcome:
      "Core services now run on Supabase with real-time data, and hosts and guests kept booking through the switch on the web and on the iOS and Android apps.",
    facts: [
      { value: "6", label: "kinds of experience" },
      { value: "Vetted", label: "hosts only" },
      { value: "Insured", label: "every guest & host" },
    ],
    stack: ["Supabase", "PostgreSQL", "Ruby (legacy)", "iOS", "Android"],
    features: ["Supper clubs", "Chef's tables", "Workshops", "Host an event"],
    accent: "#F26A1B",
    preview: "both",
    order: 3,
  }),
  study({
    id: "hasanah",
    name: "Hasanah",
    category: "Giving platform · Website",
    location: "United Kingdom",
    url: "https://hasanah.org",
    headline: "Where generosity",
    headlineAccent: "meets purpose.",
    summary:
      "HasanaH is a UK-registered giving platform that connects donors with vetted education, food-security and healthcare projects, supporting Zakat and Sadaqah while welcoming donors of all faiths.",
    challenge:
      "Help donors find, trust and fund projects in more than 70 locations, with every campaign's vetting visible, donations tracked, and giving as easy once as it is every month.",
    services: [
      {
        title: "Donor-first website",
        description: "Project discovery, campaign pages and a simple one-time or monthly donation flow, designed around trust.",
      },
      {
        title: "Performance & prerendering",
        description: "Server rendering and prerendering so campaign pages load fast and are easy to find and share.",
      },
    ],
    outcome:
      "A fast, transparent home for thousands of campaigns, where donors can see what a project does and where it is before they give.",
    facts: [
      { value: "$95M+", label: "impact value (reported)" },
      { value: "4,500+", label: "projects" },
      { value: "70+", label: "locations" },
    ],
    stack: ["Server-side rendering", "Prerendering", "Donations", "SEO"],
    features: ["Vetted projects", "Monthly giving", "Zakat", "Impact tracking"],
    accent: "#0B7A55",
    preview: "both",
    order: 4,
  }),
];
