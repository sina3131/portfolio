# Underneath

The portfolio of Alisina Faramarzi. Built with Next.js, React and TypeScript.

## Run it

You need Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Change the text

All text of the story is in `src/content`. Each step of the mission has its own file in `src/content/mission`,
and `src/content/report.ts` has the flight report.

## The 3D

Every page with 3D uses the same sun, planets, stars and light. They are in `src/universe`:
`film.ts` turns the measured light into a picture on the screen, and `power.ts` finds out what the
computer can manage. A computer without a graphics card gets a still picture.

| Folder | What it draws |
| --- | --- |
| `src/cosmos` | The universe behind the front page |
| `src/playground` | The landscape and the network that visitors play with |
| `src/space` | The companies and projects. Their text is in `src/content/experience.ts` |
| `src/about` | The pages about me. Their text is in `src/content/about.ts` |
| `src/ship` | The starship, the crew and the robot. `views.ts` says what each address shows |

The face in `public/about` is a photo on the 3D shape that was measured in it. `src/about/head.ts` puts the
hood of an astronaut around it, and `src/about/helmet.ts` makes the helmet. With a new photo in
`src/pictures/alisina-at-desk.jpg`, run `python tools/head/make-head.py` to make the face again. The packages
that it needs are named at the top of the file.

The maps in `public/space` come from other people. They are named in
`src/content/credits.ts`, which the page `/credits` shows. Two of them, the stars and the Milky Way,
have the licence CC BY-SA 4.0.

## Change the documents in step 4

The search reads `src/content/documents.ts`. The word search runs in the browser. The scores for
the search by meaning come from a small open model, which runs on your own computer. After a change:

```bash
cd tools/meaning
npm install
npm run scores
```

## The answer service

The Ask page works on its own. With the service in `answer-service`, a small open model on your
own computer picks the answer instead. The steps are in `answer-service/README.md`.

## Check it

```bash
npm run lint
npm run typecheck
npm test              # the logic: search, assistant, filter, answers
npm run build
npx playwright install chromium   # only the first time
npm run test:browser  # a real browser clicks through the finished site
```

GitHub runs the same checks on every push. See `.github/workflows/check.yml`.

## Run it in Docker

```bash
docker build -t underneath .
docker run --rm -p 3000:3000 underneath
```
