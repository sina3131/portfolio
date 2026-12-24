# Answer service

Runs on your own Mac. It reads a visitor's question, and a small open model picks the written
answer that fits. The model can only reply with a number from the list, so it can't invent
anything about you. The answers themselves live in `src/content/answers.ts`.

The website works without this service. When it doesn't reply, the visitor's browser searches
the same answers by words.

## Try it on your Mac

1. Install [Ollama](https://ollama.com/download) and get the model, about 3 GB:

   ```bash
   ollama pull qwen3.5:4b
   ```

2. Make a key and start the service, from this folder:

   ```bash
   echo "ANSWER_SERVICE_KEY=$(openssl rand -hex 32)" > .env
   docker compose up -d --build
   curl http://localhost:8000/health
   ```

3. Tell the website where it is. Create `.env.local` in the folder above, with the same key:

   ```
   ANSWER_SERVICE_URL=http://localhost:8000
   ANSWER_SERVICE_KEY=the key from .env
   ```

   Then run `npm run dev` and open http://localhost:3000/ask.

## Test the model

`questions.json` has 34 questions where we know the right answer. Run them before you change the
model, the instructions or the answers:

```bash
uv run try_questions.py qwen3.5:4b
```

| | Right | Wrong answer | No answer, but should have |
|---|---|---|---|
| Word search, no model | 18 | 8 | 8 |
| qwen3.5:2b | 29 | 4 | 1 |
| qwen3.5:4b | 34 | 0 | 0 |

Measured on 24 December 2026. It is a small test that we wrote ourselves, so it helps to compare
models, but it is no promise about real visitors.

## Check the code

```bash
uv run pytest
uv run ruff check .
```
