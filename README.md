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

All text of the story is in `src/content`. Each scene has its own file in `src/content/scenes`.

The companies and projects in the 3D space are in `src/content/experience.ts`. The space itself is
in `src/space`: `forms.ts` has the shapes, `places.ts` says where they are,
`sky.ts` has the universe around them, and `guide.ts` has the hand that shows how it works.

## Change the documents in scene 4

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
