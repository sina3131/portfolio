/** The invented documents of Nordhamn Freight. The search in scene 4 reads these. */
export type Document = { title: string; year: number; paragraphs: string[][] };

/** Every inner list is one paragraph, and every line is one sentence. */
export const documents: Document[] = [
  {
    title: "Price list",
    year: 2026,
    paragraphs: [
      [
        "You do not pay for the first three days of storage.",
        "After that, the fee is 45 kronor per pallet and day.",
        "The first day is the day the goods arrive.",
      ],
      [
        "After 60 days, goods are moved to the outer warehouse.",
        "The owner pays for the transport.",
      ],
    ],
  },
  {
    title: "Price list",
    year: 2024,
    paragraphs: [
      [
        "You do not pay for the first five days of storage.",
        "After that, the fee is 30 kronor per pallet and day.",
      ],
    ],
  },
  {
    title: "Contract N-204",
    year: 2025,
    paragraphs: [
      [
        "N-204, Bergs Furniture.",
        "Sofas and tables by sea from Gdansk.",
        "Valid until December 2027.",
      ],
      [
        "N-204, special terms.",
        "Saturdays and Sundays are not counted.",
        "Invoices are sent once a month.",
      ],
    ],
  },
  {
    title: "Contract N-117",
    year: 2025,
    paragraphs: [
      [
        "N-117, Vik Paper Mill.",
        "Paper rolls by rail, twice a week.",
        "The rolls must be kept dry.",
      ],
    ],
  },
  {
    title: "Damaged goods",
    year: 2025,
    paragraphs: [
      [
        "Take photos before you move damaged goods.",
        "Send them to customer service within seven days.",
        "We answer every claim in writing.",
      ],
    ],
  },
  {
    title: "Opening hours",
    year: 2026,
    paragraphs: [
      [
        "The terminal is open from 06:00 to 18:00 on weekdays.",
        "At night, drivers use the north gate.",
        "Call the gate before you arrive.",
      ],
    ],
  },
  {
    title: "Dangerous goods",
    year: 2025,
    paragraphs: [
      [
        "Batteries, paint and gas need a safety form.",
        "Without the form, we cannot receive the goods.",
      ],
    ],
  },
  {
    title: "Staff parking",
    year: 2023,
    paragraphs: [
      [
        "Staff park behind the office.",
        "Visitors can park by the main entrance for two hours.",
      ],
    ],
  },
];

export const question =
  "How long can we leave our stuff with you before it costs money? Contract N-204.";
