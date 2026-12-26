/** The invented manuals on board the Small Step. The search in step 4 reads these. */
export type Document = { title: string; year: number; paragraphs: string[][] };

/** Every inner list is one paragraph, and every line is one sentence. */
export const documents: Document[] = [
  {
    title: "Air manual",
    year: 2032,
    paragraphs: [
      [
        "If the air cleaner stops, the air behind a closed door is safe for three hours.",
        "After that, put on your mask and leave.",
        "The danger is too much carbon dioxide, not too little oxygen.",
      ],
      [
        "Change the filters every 90 days.",
        "Old filters go in the recycling locker.",
      ],
    ],
  },
  {
    title: "Air manual",
    year: 2030,
    paragraphs: [
      [
        "If the air cleaner stops, the air behind a closed door is safe for five hours.",
        "After that, put on your mask and leave.",
      ],
    ],
  },
  {
    title: "Cabin list",
    year: 2032,
    paragraphs: [
      [
        "K-204, green door, deck two.",
        "Two beds and one window.",
        "The blanket is new.",
      ],
      [
        "K-204, special rules.",
        "Half the normal size, so cut every time limit in half.",
        "Inspected once a month.",
      ],
    ],
  },
  {
    title: "Engine manual",
    year: 2031,
    paragraphs: [
      [
        "Cool the pumps before you start the engines.",
        "Never start with a closed valve.",
        "Check the pressure twice.",
      ],
    ],
  },
  {
    title: "Spacesuits",
    year: 2032,
    paragraphs: [
      [
        "Two people check every suit.",
        "Look at the gloves first, because they wear out first.",
        "Write down every scratch.",
      ],
    ],
  },
  {
    title: "Kitchen rules",
    year: 2032,
    paragraphs: [
      [
        "No bread on board, because crumbs float into the machines.",
        "Tortillas are fine.",
        "Clean the coffee machine on Fridays.",
      ],
    ],
  },
  {
    title: "Solar storms",
    year: 2031,
    paragraphs: [
      [
        "When the alarm sounds, everybody moves behind the water tanks.",
        "Stay there until the captain calls.",
      ],
    ],
  },
  {
    title: "Laundry",
    year: 2029,
    paragraphs: [
      [
        "There is no washing machine on board.",
        "Pack enough socks for the whole trip.",
      ],
    ],
  },
];

export const question =
  "The ventilation is broken. How long can we breathe in here? Cabin K-204.";
