// Single source of truth for all portfolio content.
// Everything here is taken from the current resume and the project repositories — do not add claims
// that aren't in them. No invented metrics; unfinished work goes in `inProgress`, never `contribution`.

export const profile = {
  name: "Jeeva G",
  shortName: "JEEVA",
  title: "AI/ML Software Developer",
  /** Hero role line. */
  roles: ["AI/ML Developer", "Software Engineer"],
  positioning: "I build AI systems, not just AI models.",
  /** Hero introduction: what I build, for whom, and what I do beyond engineering. */
  intro:
    "From RAG pipelines and multi-agent workflows to real-time voice, CCTV vision and AR wayfinding — built for companies and in my own independent work. At NeoRains I'm a core contributor to stobay.ai, across AI development, marketing, content and product operations.",
  /** Engineering focus; mirrors the orbits around the hero portrait. */
  domains: ["GenAI & RAG", "Multi-agent systems", "Real-time voice & vision", "Spatial intelligence"],
  /** Experience beyond engineering (NeoRains · stobay.ai). */
  beyond: ["Marketing & growth", "Content creation", "Product & operations"],
  tagline: "Building intelligent systems from AI research to real-world production.",
  portrait: {
    webp: "/profile/jeeva-1024.webp",
    webpSmall: "/profile/jeeva-640.webp",
    jpg: "/profile/jeeva.jpg",
    alt: "Portrait of Jeeva G in a dark suit, arms crossed, smiling",
    width: 974,
    height: 960,
  },
  location: "Madurai, India",
  current: { company: "NeoRains", focus: "stobay.ai" },
  // Public-safe resume (phone number and home address redacted), served from /public.
  // Never point this at the unredacted original.
  resume: { href: "/Jeeva_Ganesan_Resume.pdf", fileName: "Jeeva_Ganesan_Resume.pdf" },
};

export const links = {
  github: "https://github.com/Jiiva-G",
  linkedin: "https://www.linkedin.com/in/jeeva-g-0809162bb/",
  email: "jeevaganesan125@gmail.com",
  aboss: "https://aboss.tech/",
  stobay: "https://stobay.ai/",
};

export type ExternalLink = { label: string; href: string; /** Shown under the link: what it is, and what it is not. */ note?: string };

/** Who a system was built for. Company work is never shown as personal work. */
export type Org = "aboss" | "petals" | "neorains" | "independent";

export const orgs: Record<Org, { name: string; /** Compact form for project references. */ short: string; href?: string }> = {
  aboss: { name: "ABOSS Technologies", short: "ABOSS", href: links.aboss },
  petals: { name: "Petals Automation", short: "Petals" },
  neorains: { name: "NeoRains", short: "NeoRains" },
  independent: { name: "Independent project", short: "Independent" },
};

export type SceneId = "intro" | "capabilities" | "systems" | "stack" | "experience" | "contact";

export const scenes: { id: SceneId; label: string }[] = [
  { id: "intro", label: "Intro" },
  { id: "capabilities", label: "Capabilities" },
  { id: "systems", label: "Systems" },
  { id: "stack", label: "Stack" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Connect" },
];

export const navItems: { label: string; target: SceneId }[] = [
  { label: "Work", target: "capabilities" },
  { label: "Systems", target: "systems" },
  { label: "Experience", target: "experience" },
  { label: "Contact", target: "contact" },
];

export type Capability = {
  id: string;
  index: string;
  title: string;
  /** Short form for the 3D cluster label. */
  label: string;
  summary: string;
  nodes: string[];
  /** Ids of the systems this capability shows up in. */
  appliedIn: string[];
};

export const capabilities: Capability[] = [
  {
    id: "genai",
    index: "01",
    title: "GenAI, RAG & Agents",
    label: "GenAI & agents",
    summary: "Retrieval pipelines, LLM orchestration and multi-agent workflows that ground answers in real business documents and satellite data.",
    nodes: ["RAG", "Vector Databases", "Qdrant", "Semantic Embeddings", "LLM Orchestration", "LangChain", "LangGraph", "CrewAI", "Multi-Agent Workflows"],
    appliedIn: ["stobay", "spatial"],
  },
  {
    id: "realtime",
    index: "02",
    title: "Real-Time Voice & Vision",
    label: "Voice & vision",
    summary: "Push-to-talk audio streamed into live captions, and CCTV streams turned into person detections, track IDs, live counts and alerts.",
    nodes: ["WebSocket", "Push-to-Talk", "Audio Transcoding", "ASR / STT", "Live Captioning", "YOLO11", "ByteTrack", "OpenCV", "RTSP"],
    appliedIn: ["realtime-audio", "alpha-vision"],
  },
  {
    id: "spatial",
    index: "03",
    title: "Spatial & Platform Systems",
    label: "Spatial & platform",
    summary: "Location-aware systems and the platform pieces around them — campus AR wayfinding, satellite flood mapping, and one Keycloak sign-in across several products.",
    nodes: ["AR Navigation", "GPS", "Dijkstra Routing", "Leaflet.js", "PostGIS", "MapLibre GL", "Keycloak", "OpenID Connect"],
    appliedIn: ["ar-nav", "spatial", "sso"],
  },
];

export type System = {
  id: string;
  index: string;
  name: string;
  shortName: string;
  kicker: string;
  /** One line for the scene panel; the full description lives in the detail view. */
  summary: string;
  description: string;
  context: string;
  /** Work that exists and was verified in the repository. */
  contribution: string[];
  /** Planned or partly built — shown separately so it is never read as finished. */
  inProgress?: string[];
  status?: "In progress";
  architecture: string[];
  stack: string[];
  org: Org;
  /** Optional note beside the attribution, e.g. "Core contributor". */
  role?: string;
  links?: ExternalLink[];
  /** Formation shown by the 3D scene while this system is in view. Stages must increase in list order. */
  stage: number;
};

// Company work first (ABOSS, then other companies), independent work last.
export const systems: System[] = [
  {
    id: "ar-nav",
    index: "S/01",
    name: "Wayfinder",
    shortName: "Wayfinder",
    kicker: "Camera-based wayfinding",
    summary: "GPS tracking, Dijkstra routing and camera-based AR overlays for indoor and outdoor wayfinding.",
    description:
      "Camera-based AR navigation with real-time GPS tracking, shortest-path routing, device sensors, and directional overlays.",
    context:
      "Finding your way around a large campus — indoors and outdoors — on a mobile device, with directions drawn over the live camera view.",
    contribution: [
      "Developed an interactive campus navigation web app with real-time GPS tracking and shortest-path routing using Dijkstra's algorithm.",
      "Built dynamic map layers with Leaflet.js and the Google Maps API.",
      "Built a camera-based AR module using the device camera feed, sensor fusion and GPS position smoothing for real-time directional overlays.",
    ],
    architecture: ["GPS + sensors", "Position smoothing", "Campus graph", "Dijkstra route", "Map layers", "AR overlay"],
    stack: ["Leaflet.js", "Google Maps API", "GPS", "Dijkstra's Algorithm", "Geolocation", "AR"],
    org: "aboss",
    stage: 2,
  },
  {
    id: "realtime-audio",
    index: "S/02",
    name: "Alpha Voice",
    shortName: "Alpha Voice",
    kicker: "Live voice → live captions",
    summary: "Push-to-talk voice streamed over WebSocket, transcoded and transcribed into live captions.",
    description:
      "Real-time communication and speech-to-text infrastructure using WebSocket-based audio streaming, push-to-talk sessions, automated audio transcoding, and live captioning.",
    context: "Live voice communication across many devices, with speech turned into captions as people talk — on web and mobile.",
    contribution: [
      "Implemented real-time audio communication using WebSocket-based Push-to-Talk with multi-device session management and live broadcasting.",
      "Integrated speech-to-text (STT / ASR) with an automated audio transcoding pipeline.",
      "Delivered real-time live captions across web and mobile interfaces.",
    ],
    architecture: ["Push-to-talk", "WebSocket stream", "Session manager", "Transcoding", "ASR / STT", "Live captions"],
    stack: ["WebSocket", "Push-to-Talk", "Audio Streaming", "Audio Transcoding", "ASR / STT", "Live Captioning"],
    org: "aboss",
    stage: 3,
  },
  {
    id: "alpha-vision",
    index: "S/03",
    name: "Alpha Vision",
    shortName: "Alpha Vision",
    kicker: "AI video analytics · CCTV monitoring",
    summary: "Person detection and tracking on a live CCTV stream, turned into a live people count and alerts.",
    description:
      "AI-powered video analytics and real-time camera monitoring: YOLO11 person detection and ByteTrack tracking on a CCTV stream, a live people count, and threshold alerts.",
    context:
      "Watching camera feeds by hand doesn't scale. Alpha Vision reads the stream from a site's video recorder, counts the people in view and raises an alert when the count crosses a threshold. It is a single-camera MVP today, and only counts and track IDs leave the site — never images or video.",
    contribution: [
      "Built a headless edge service that reads the RTSP stream from a Hikvision NVR, with reconnects, back-off and stall detection.",
      "Ran YOLO11 person detection with ByteTrack tracking to keep a track ID per person and a debounced live people count.",
      "Sent count events to a Cloudflare Worker that validates them, keeps per-camera alert state (threshold, re-arm, cooldown) in a Durable Object and notifies Telegram.",
      "Covered detection parsing, event rules and alerting with unit tests, and ran the real model end to end on sample video.",
    ],
    inProgress: [
      "Validation on the physical camera network, and a deployed alert Worker.",
      "A web console for sites and cameras, currently a development build.",
      "Zones, footfall analytics and live video — planned.",
    ],
    architecture: ["CCTV stream", "YOLO11 detection", "ByteTrack tracking", "Live count", "Alert"],
    stack: ["Python", "YOLO11 (Ultralytics)", "ByteTrack", "OpenCV", "RTSP", "Cloudflare Workers", "Durable Objects", "TypeScript"],
    org: "aboss",
    status: "In progress",
    links: [{ label: "vision.alpha.aboss.tech", href: "https://vision.alpha.aboss.tech/", note: "Alpha Vision console — development build." }],
    stage: 4,
  },
  {
    id: "petition-autofill",
    index: "S/04",
    name: "Petition Autofill",
    shortName: "Petition Autofill",
    kicker: "Public grievance workflow automation",
    summary: "A browser extension that fills a grievance-portal form from a petition number, and leaves submission to the operator.",
    description:
      "A Chrome extension for public grievance petition entry: the operator enters or scans a petition number, and the extension fetches the petition from an authorised API and fills the portal's form for review.",
    context:
      "Entering each public petition by hand means retyping the same details into a long grievance-portal form. The extension removes that repetitive entry. It never clicks Submit — the operator checks the form and submits it.",
    contribution: [
      "Extended the mapping from the petition API's response onto the portal's form fields, with fixture-based tests.",
      "Built the on-page picker for the portal's acknowledgement code, used to fetch the acknowledgement receipt.",
      "Fixed reference-number autofill and its normalisation, with unit tests.",
      "Updated how the petition's scanned documents from the API are attached to the form.",
    ],
    architecture: ["Petition number", "API lookup", "Field mapping", "Form autofill", "Operator submits"],
    stack: ["TypeScript", "Chrome Extension (MV3)", "esbuild", "REST API", "Node test runner"],
    org: "aboss",
    role: "Team project",
    links: [
      {
        label: "Related coverage — Hindu Tamil Thisai",
        href: "https://www.hindutamil.in/news/tamilnadu/ai-uploading-public-petitions-in-few-seconds-krishnagiri-collector-inform",
        note: "In Tamil: the Krishnagiri Collector's Office on using AI to upload public petitions. Context only — it doesn't name this extension or its developers.",
      },
    ],
    stage: 5,
  },
  {
    id: "sso",
    index: "S/05",
    name: "SSO Integration",
    shortName: "SSO Integration",
    kicker: "Centralized identity · multiple products",
    summary: "One Keycloak-based sign-in for several products, with access decided per organization and product.",
    description:
      "Centralized authentication and identity integration for multiple products: a Keycloak identity provider using OpenID Connect, with each product registered as a client and access granted per organization.",
    context:
      "When every product keeps its own login, people sign in again and again and each team rebuilds account handling. A central identity service gives the organization's products one sign-in, with product access decided in one place.",
    contribution: [
      "Worked on Petals Identity: a Keycloak identity provider on Kubernetes that products use through OpenID Connect (authorization code with PKCE).",
      "Designed how an existing product moves onto the shared sign-in: client registration, ID-token validation, back-channel logout and organization-level access checks.",
    ],
    inProgress: ["Bringing further products onto the shared sign-in."],
    // High level only: no hostnames, realms, clients or environment details.
    architecture: ["Product", "Central sign-in", "Keycloak · OIDC", "Org × product access", "Back to product"],
    stack: ["Keycloak", "OpenID Connect", "OAuth 2.0 + PKCE", "Kubernetes", "Identity & access management"],
    org: "petals",
    status: "In progress",
    stage: 6,
  },
  {
    id: "stobay",
    index: "S/06",
    name: "stobay.ai",
    shortName: "stobay.ai",
    kicker: "Enterprise document intelligence",
    summary: "Turning business knowledge into grounded AI experiences across connected workflows.",
    description: "Enterprise AI platform for document-based knowledge and intelligent business conversations.",
    context:
      "stobay.ai is an enterprise AI chatbot platform that powers document-based Q&A for businesses, reachable from the channels teams and customers already use.",
    contribution: [
      "Architected and deployed end-to-end RAG pipelines using vector databases and semantic embedding models.",
      "Engineered the Microsoft Teams app integration via Microsoft Partner Center and Azure Bot Framework, delivering a certified Teams-native AI assistant.",
      "Built Meta (Facebook / Instagram) integrations through the Meta Developer Portal, enabling Instagram DM automation and social-channel AI responses.",
      "Developed LinkedIn data pipelines and integrated LinkedIn Developer Portal APIs for extraction and enrichment workflows.",
      "Implemented web scraping infrastructure with Firecrawl, Bright Data and custom extraction agents to keep knowledge sources enriched.",
      "Designed multi-agent workflows with CrewAI and LangChain for research, summarisation and lead-generation pipelines.",
    ],
    // Public-safe capability flow, not the internal architecture.
    architecture: ["Business knowledge", "Intelligent retrieval", "Contextual reasoning", "AI response"],
    stack: ["RAG", "Vector Databases", "Semantic Retrieval", "LLM Orchestration", "Multi-Agent Workflows", "Enterprise Integrations", "Web Scraping", "Automation"],
    org: "neorains",
    role: "Core contributor",
    links: [{ label: "stobay.ai", href: links.stobay }],
    stage: 7,
  },
  {
    id: "spatial",
    index: "S/07",
    name: "Autonomous Multi-Agent Spatial Intelligence Platform",
    shortName: "Spatial Intelligence Platform",
    kicker: "Satellite imagery × semantic retrieval",
    summary: "Ask in plain language; agents retrieve satellite data, filter it spatially and map flood-affected regions.",
    description:
      "An AI-driven spatial intelligence platform that combines satellite imagery, semantic retrieval, and geospatial analysis to identify and map flood-affected regions from natural language queries.",
    context:
      "Flood mapping normally means manually locating, filtering and analysing satellite scenes. This platform starts from a plain-language question and orchestrates the whole chain automatically.",
    contribution: [
      "Architected an end-to-end platform that orchestrates SAR and optical satellite imagery analysis to detect, segment and map flood-affected regions from natural language queries.",
      "Designed a spatial hybrid RAG pipeline using Qdrant and PostGIS for dual-vector semantic search combined with geospatial boundary filtering across satellite datasets.",
      "Delivered real-time map tile streaming and automated reporting, using MapLibre GL for dynamic raster visualisation and generating flood dossiers with GeoJSON exports.",
    ],
    architecture: ["Natural language", "Agent", "Satellite data", "Semantic retrieval", "PostGIS filtering", "Spatial analysis", "Map / report"],
    stack: ["Python", "FastAPI", "PostgreSQL", "PostGIS", "Qdrant", "LangGraph", "GDAL", "MapLibre GL", "React"],
    org: "independent",
    stage: 8,
  },
];

export type SkillGroup = { id: string; label: string; skills: string[] };

export const skillGroups: SkillGroup[] = [
  { id: "core", label: "Core engineering", skills: ["Python", "TypeScript", "FastAPI", "React"] },
  { id: "agents", label: "LLMs & agents", skills: ["LangChain", "LangGraph", "CrewAI", "RAG", "Prompt Engineering", "Fine-tuning"] },
  { id: "data", label: "Retrieval & data", skills: ["Qdrant", "Vector Databases", "Semantic Embeddings", "PostgreSQL", "PostGIS"] },
  { id: "geo", label: "Geospatial", skills: ["GDAL", "MapLibre GL", "Leaflet.js", "Google Maps API", "Geolocation APIs", "KML", "Dijkstra"] },
  {
    id: "speech",
    label: "Real-time & vision",
    skills: ["WebSocket", "WebRTC", "Push-to-Talk", "Whisper", "Sarvam AI (Saaras v3)", "ASR / STT", "YOLO11", "ByteTrack", "OpenCV"],
  },
  { id: "deploy", label: "Deployment & identity", skills: ["Docker", "Linux", "Application deployment", "Cloudflare Workers", "Keycloak", "OAuth 2.0 / OIDC"] },
  {
    id: "integrations",
    label: "Integrations & automation",
    skills: ["Microsoft Teams App", "Azure Bot Framework", "Meta Developer Portal", "Instagram API", "LinkedIn Developer Portal", "Google Cloud Console", "Chrome Extensions", "n8n", "Firecrawl", "Bright Data"],
  },
  { id: "growth", label: "Product & marketing", skills: ["Meta Ads", "Lead Generation", "Social Media Management", "Content Creation", "Product Operations"] },
];

export type Role = {
  company: string;
  title: string;
  period: string;
  location: string;
  summary: string;
  /** Areas of responsibility, for roles that span more than engineering. */
  areas?: { label: string; detail: string }[];
  link?: ExternalLink;
  focus: string[];
};

export const experience: Role[] = [
  {
    company: "NeoRains",
    title: "AI/ML Software Developer",
    period: "Jan 2026 – Present",
    location: "Madurai, India · On-site",
    summary: "Core contributor to stobay.ai, from AI development through product execution, marketing, lead generation, content and operations.",
    areas: [
      { label: "AI development", detail: "AI/ML features, RAG pipelines, integrations, workflow automation" },
      { label: "Marketing & growth", detail: "Meta Ads campaigns, lead generation, campaign monitoring" },
      { label: "Social & content", detail: "Social media, content creation and publishing, brand communication" },
      { label: "Product & operations", detail: "Product coordination, management, business operations support" },
      { label: "Deployment", detail: "Docker, Linux, containerised deployment and environments" },
    ],
    link: { label: "stobay.ai", href: links.stobay },
    focus: ["stobay.ai", "RAG systems", "Microsoft Teams", "Meta / Instagram", "LinkedIn data", "Web scraping", "CrewAI", "LangChain", "n8n", "Client delivery", "Meta Ads", "Lead generation", "Content", "Docker", "Linux"],
  },
  {
    company: "ABOSS Technologies",
    title: "AI/ML Software Developer",
    period: "Aug 2025 – Jan 2026",
    location: "Madurai, India · On-site",
    summary: "Wayfinder, AR campus navigation with shortest-path routing, and Alpha Voice, push-to-talk audio with live speech-to-text captions.",
    link: { label: "aboss.tech", href: links.aboss },
    focus: ["AR navigation", "GPS", "Dijkstra routing", "WebSocket", "PTT", "Speech-to-text", "Live captioning"],
  },
];

export const education = [
  {
    degree: "M.Sc. Computer Science — AI & ML Specialisation",
    school: "Madurai Kamaraj University",
    period: "2023 – 2025",
    cgpa: "8.7",
  },
  {
    degree: "B.Sc. Computer Science",
    school: "The American College of Arts and Science",
    period: "2019 – 2022",
    cgpa: "7.9",
  },
];
