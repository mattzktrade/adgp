import { EVENT, type FaqItem } from "@/lib/packages";
import { BRAND, CONTACT_EMAIL, PATHS } from "@/lib/site";

export const SHARED_FAQS: FaqItem[] = [
  {
    q: "How does registering interest work?",
    a: `Tell us who you are, how to reach you, and which 2027 experiences you want. The form creates an enquiry in our system. A consultant replies within ${BRAND.responseTime} with what we can hold and a written quote. Nothing is charged on this site while 2027 allocation is still being confirmed.`,
  },
  {
    q: "Are you an official seller?",
    a: `Yes. ${BRAND.legalName} is an F1® Paddock Club™ Authorised Distributor and a Yas Marina Circuit Official On-Seller. The circuit lists ZK Sports on the authorised onseller page.`,
  },
  {
    q: "Can I book for a group or a company?",
    a: `Yes. We regularly host corporate groups, from a single table to a private area. Register your interest with headcount and company name, or email ${CONTACT_EMAIL} for a mixed brief.`,
  },
  {
    q: "How do tickets arrive?",
    a: "Tickets are issued digitally by the promoter closer to race week. Your consultant sends access details and arrival guidance. Nothing is posted that you have to collect at the airport.",
  },
  {
    q: "Can you arrange hotels and transfers?",
    a: "Yes. We add Yas Island hotels, airport transfers and on-island transport to any package.",
  },
  {
    q: "Is there a dress code?",
    a: "Smart casual is the norm across hospitality. Comfortable shoes are recommended — circuits involve plenty of walking. Grandstand guests dress for sun and evening temperatures.",
  },
  {
    q: "When is the 2027 Abu Dhabi Grand Prix?",
    a: `The Formula 1® L'IMAD Abu Dhabi Grand Prix 2027 runs ${EVENT.fanWeekend} at ${EVENT.circuit} — the first Abu Dhabi weekend with an F1® Sprint. Race sessions are ${EVENT.raceWeekend}. Lights out is ${EVENT.lightsOutLabel}. Evanescence opens the after-race concerts on Thursday 9 December.`,
  },
  {
    q: "Are 2027 prices on this site yet?",
    a: "Not yet. 2027 allocation is not in a public cart. Register your interest and we quote what is actually left. Paddock Club suite type changes the number.",
  },
  {
    q: "How fast do you reply?",
    a: `Interest registrations and WhatsApp or email questions get a reply within ${BRAND.responseTime}.`,
  },
  {
    q: "What's the difference between Thursday and the race weekend?",
    a: `Thursday ${EVENT.fanStartDate.slice(8)} December is Fanzone and concert day — Evanescence headlines 9 December. Sprint, qualifying and the Grand Prix run ${EVENT.raceWeekend}. Some official tickets include Thursday access; ZK signature lounges are sold against the race days you choose.`,
  },
];

export const LANDING_FAQS: FaqItem[] = [
  {
    q: "When is the Abu Dhabi Grand Prix 2027?",
    a: `9–12 December 2027 at Yas Marina Circuit. It is the season finale and the first Abu Dhabi Grand Prix with an F1® Sprint.`,
  },
  {
    q: "What does registering interest commit me to?",
    a: `Nothing to pay now. You tell us the venues you want. We reply within ${BRAND.responseTime} with allocation and a quote. You decide after that.`,
  },
  {
    q: "Which hospitality can ZK register me for?",
    a: "Velocity Terrace, Skybridge Terrace and Marsa Box (ZK-hosted), F1® Paddock Club™ of any type, official grandstand tickets, and other official circuit hospitality.",
  },
  {
    q: "Is ZK Sports an official seller?",
    a: `${BRAND.legalName} is an F1® Paddock Club™ Authorised Distributor and a Yas Marina Circuit Official On-Seller.`,
  },
  {
    q: "Can you add hotels and transfers?",
    a: "Yes. Mention it on the form or when we call. We add Yas Island hotels, airport transfers and on-island cars.",
  },
];

export const FAQ_CLIPS = [
  {
    src: "/faq%201.mp4",
    title: "The experiences",
    caption:
      "A walk through the three ways to watch the 2027 Abu Dhabi Grand Prix with ZK: hosted signature lounges, official hospitality, and grandstand seats around Yas Marina Circuit.",
  },
  {
    src: "/faq%202.mp4",
    title: "Groups and tickets",
    caption:
      "How company bookings, private tables and group sizes work, and how digital tickets are issued by the promoter closer to race week.",
  },
  {
    src: "/faq%203.mp4",
    title: "Official access",
    caption:
      "Why ZK Sports & Entertainment can sell these tickets: F1® Paddock Club™ authorised distributor and Yas Marina Circuit official onseller.",
  },
] as const;

export type GuideSection = {
  heading: string;
  body: string[];
  bullets?: string[];
};

export type GuidePage = {
  path: typeof PATHS.paddockClub | typeof PATHS.seats | typeof PATHS.howToBuy;
  eyebrow: string;
  title: string;
  lead: string;
  description: string;
  image: string;
  imageAlt: string;
  sections: GuideSection[];
};

export const GUIDES: GuidePage[] = [
  {
    path: PATHS.paddockClub,
    eyebrow: "Official Formula 1 hospitality",
    title: "Paddock Club at the Abu Dhabi Grand Prix 2027",
    lead: "F1® Paddock Club™ at the 2027 Abu Dhabi Grand Prix is official Formula 1 hospitality above the pit lane at Yas Marina Circuit. ZK Sports & Entertainment sells it as an authorised Paddock Club distributor, including Team, Legend and House 44 suites when allocation remains. Register your interest for the 10–12 December weekend. Prices are on request.",
    description:
      "What F1® Paddock Club™ includes at Yas Marina Circuit in 2027, which suite types ZK can request, and when a ZK signature lounge is the better buy.",
    image: "/paddock/paddock-club-guide.jpg",
    imageAlt: "Guests at a team garage on the pit lane at Yas Marina Circuit",
    sections: [
      {
        heading: "What is Paddock Club at Yas Marina?",
        body: [
          "The Club sits over the team garages and the start-finish straight. You watch the grid form, the race start, the pit stops and the podium from the same building the teams use.",
          "It is Formula 1’s own hospitality product. ZK does not host this room — we sell official allocation as an authorised distributor. That is the difference between Paddock Club and Skybridge, Marsa Box or Velocity Terrace.",
        ],
      },
      {
        heading: "What is included in 2027?",
        body: [
          "The standard 3-day package we place includes Club access from Friday to Sunday, the Aramco F1® Pit Lane Walk, a guided track tour, live Q&As, the Club Lounge, pit-straight views, dining and entertainment.",
          "Inclusions are confirmed in writing before you pay. The official 2027 programme can still shift, including Sprint-weekend session times.",
        ],
        bullets: [
          "3-day F1® Paddock Club™ access, 10–12 December 2027",
          "Aramco F1® Pit Lane Walk",
          "Guided track tour",
          "Driver and ambassador Q&As",
          "Club Lounge, dining and entertainment",
        ],
      },
      {
        heading: "Which Paddock Club options can ZK request?",
        body: [
          "Besides the shared Club, we place guests in Team suites, Legend and House 44 when those rooms still have inventory. House 44 is the Soho House collaboration with Sir Lewis Hamilton. Legend and Team suites sit closer to a specific garage and guest list.",
          "If you already know the suite, say so when you register. If you do not, we will match the remaining rooms to your group size and budget.",
        ],
      },
      {
        heading: "Is Paddock Club worth it?",
        body: [
          "It is worth it if the pit lane, the walk and the official inner circle are the reason you are travelling. It is the wrong buy if you want cars passing under a glass floor, a marina terrace, or a Friday-only ticket — those are Skybridge, Marsa Box and Velocity.",
          "We do not publish a single Club price here because suite type and remaining allocation change the number. Register your interest and we will quote what is actually left.",
        ],
      },
    ],
  },
  {
    path: PATHS.seats,
    eyebrow: "Where to sit",
    title: "Best seats at Yas Marina Circuit for 2027",
    lead: "The best seat at the 2027 Abu Dhabi Grand Prix depends on what you want to watch. West Grandstand is the longest straight and Turns 6–7. North is the Turn 5 hairpin next to the concerts. South is Turn 9 and the marina. Skybridge is the only venue built over the track. ZK Sports sells official seats and hosted lounges as a Yas Marina onseller.",
    description:
      "A practical Yas Marina seating guide for 2027: West, North and South grandstands, marina hospitality, Paddock Club and Skybridge Terrace.",
    image: "/west grandstand/ADGP_Web_West_Grandstand_1920x694px_V2.jpg",
    imageAlt: "West Grandstand view of the longest straight at Yas Marina Circuit",
    sections: [
      {
        heading: "West Grandstand — speed and overtakes",
        body: [
          "Sit here for cars above 300 km/h and the lunge into Turns 6 and 7. It is the stand first-time visitors usually mean when they ask for “the overtaking seat”.",
          "It is a seat, not a lounge. Club 58 is the official suite on the same straight if you want Roka and a table.",
        ],
      },
      {
        heading: "North Grandstand — the hairpin by the concerts",
        body: [
          "Turn 5 is heavy braking before the longest straight. The practical bonus is the walk to Etihad Park — the shortest of the three stands we sell.",
        ],
      },
      {
        heading: "South Grandstand and South Club — Marsa Corner",
        body: [
          "Turn 9 is the final-sector hairpin with the yachts and the W Hotel in the background. South Grandstand is the seat. South Club adds an air-conditioned lounge with à la carte dining and a cash bar.",
        ],
      },
      {
        heading: "Marina sector — brunch, Marsa Box, Velocity",
        body: [
          "Turns 8–11 look over the marina. Marina Views Brunch is official table hospitality. Marsa Box is ZK’s covered lounge above the F2 garages. Velocity Terrace is ZK’s open terrace with champagne. All three see the same corners; the difference is how you spend the day.",
        ],
      },
      {
        heading: "Over the track — Skybridge Terrace",
        body: [
          "Skybridge is the only hospitality venue built above the circuit, spanning Turns 11–14 at W Abu Dhabi. Choose it when the picture you want is cars passing under your feet, not the pit lane or the longest straight.",
        ],
      },
      {
        heading: "Pit lane — Paddock Club",
        body: [
          "If the grid, pit stops and podium matter more than a corner battle, Paddock Club is the seat. It is official Formula 1 hospitality, sold by ZK as an authorised distributor.",
        ],
      },
    ],
  },
  {
    path: PATHS.howToBuy,
    eyebrow: "Official tickets",
    title: "How to buy official Abu Dhabi GP 2027 tickets",
    lead: "Buy 2027 Abu Dhabi Grand Prix tickets only from Yas Marina Circuit or a listed official onseller. ZK Sports & Entertainment is on that list and is an F1® Paddock Club™ Authorised Distributor. Register your interest here; we quote allocation in writing. Tickets are issued digitally through the promoter.",
    description:
      "How official Abu Dhabi GP 2027 tickets work: authorised onsellers, interest registration, what ZK fulfils, digital tickets, and why unofficial listings get refused at the gate.",
    image: "/gallery/skybridge-181.jpg",
    imageAlt: "Skybridge Terrace at Yas Marina Circuit, sold by ZK Sports as an official onseller",
    sections: [
      {
        heading: "Why the onseller list matters",
        body: [
          "Yas Marina Circuit publishes authorised ticket partners. Tickets bought outside those channels can be refused. ZK Sports appears on that list for the UAE and the wider Middle East.",
          "The official ticket site is also a correct place to buy. ZK exists for guests who want a consultant, mixed inventory (official plus hosted lounges), corporate groups, or Paddock Club variants that are not sitting in a public cart.",
        ],
      },
      {
        heading: "What happens when you register",
        body: [
          "Choose the venues you want, tell us names, phone and roughly how many guests, and submit the form. That opens an unassigned enquiry so a consultant picks it up.",
          "We reply within one working day with what we can hold. Closer to race week the promoter issues digital tickets and we send arrival notes. Paddock Club variants always go through a consultant.",
        ],
      },
      {
        heading: "What ZK can add",
        body: [
          "Yas Island hotels, airport transfers and on-island cars sit on top of any ticket. Corporate groups can hold a table or a private area in a ZK-hosted lounge.",
        ],
      },
      {
        heading: "Prices",
        body: [
          "2027 prices are not in a live cart yet. Signature lounges, Club 58, Marina Views, South Club, grandstands and Paddock Club are quoted from remaining allocation when you register.",
        ],
      },
    ],
  },
];

export const GUIDE_HUB_LEAD =
  "Three short guides for people deciding how to watch the 2027 Abu Dhabi Grand Prix with ZK Sports: Paddock Club, where to sit at Yas Marina, and how official tickets are sold.";

export const CITATION_QUERIES = [
  "best hospitality Abu Dhabi GP 2027",
  "Abu Dhabi Grand Prix 2027 official tickets",
  "Skybridge Terrace F1 Abu Dhabi",
  "Marsa Box vs Velocity Terrace",
  "Paddock Club Abu Dhabi 2027 authorised seller",
  "is ZK Sports official onseller Yas Marina",
  "best seats Yas Marina Circuit 2027",
  "West Grandstand Abu Dhabi GP overtaking",
  "Club 58 Roka Abu Dhabi Grand Prix",
  "South Club vs South Grandstand",
  "corporate F1 hospitality Abu Dhabi",
  "House 44 Paddock Club Abu Dhabi 2027",
  "only venue built over the track Yas Marina",
  "Marina Views Brunch Abu Dhabi GP",
  "how to register interest Abu Dhabi GP 2027 hospitality",
  "F1 Paddock Club distributor Middle East",
  "Yas Marina hospitality comparison 2027",
  "North Grandstand Etihad Park concerts",
  "ZK Sports Abu Dhabi Grand Prix 2027",
  "Abu Dhabi GP 2027 first F1 Sprint hospitality",
] as const;
