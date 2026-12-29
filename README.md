# alisinafaramarzi.se

The portfolio of Alisina Faramarzi, forward deployed engineer. You fly between the companies I have worked for,
build a starship by solving a customer's problem, and test the search yourself.

**[Visit the site](https://alisinafaramarzi.se)** · [How it was built](https://alisinafaramarzi.se/built) · [How the search is tested](https://alisinafaramarzi.se/testing)

![The front page](src/app/opengraph-image.png)

## Built with an AI

Claude Code wrote most of the code and the first version of most texts. I decided what to build, what to keep
and what to throw away, and nothing goes live before I have said yes. The commits show who wrote what.

## How it works

```mermaid
flowchart LR
  text["src/content<br>all text"] --> pages["Static pages<br>Next.js"]
  pages --> visitor["The visitor's browser"]
  visitor --> world["3D world<br>three.js"]
  visitor --> demos["Demos and search<br>run in the browser"]
  visitor -. "only if it is switched on" .-> service["Answer service<br>FastAPI + a small open model"]
  service -. "no reply" .-> demos
```

| Decision | Why | What it costs |
| --- | --- | --- |
| Every page is ready before the visit | Fast, and free to host | New text needs a new build |
| The demos run in the browser | No server to pay for or attack | They must be small |
| The site never needs an AI to be awake | It always works | The search understands words, not meaning |
| The model may only pick a written answer | It can't invent anything about me | It can't answer something new |
| A still picture without a graphics card | Everybody gets the content | Two ways to test |

## Test the search

The search on the Ask page gets 62 questions with a known answer, on every change. Nothing was changed to fit
the 26 new ones.

| | Before | Now |
| --- | --- | --- |
| 36 questions we practised on | 20 right, 8 wrong | 32 right, 0 wrong |
| 26 new questions | 15 right, 9 wrong | 19 right, 1 wrong |

In the rest it said that it doesn't know. The questions are in `src/evaluation`, and
`tests/logic/evaluation.test.ts` stops a change that makes the search worse.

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

The two robots of Face2face are made in code too: `src/space/robot-head.ts` has the shape of the head, and
`src/space/robots.ts` puts the plates, the necks and the lights on it.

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
