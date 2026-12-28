# Answer service

Runs on a Mac of your own, which can be another one than the Mac you work on. It reads a visitor's question, and a small open model picks the written
answer that fits. The model can only reply with a number from the list, so it can't invent
anything about you. The answers themselves live in `src/content/answers.ts`.

The website works without this service. When it doesn't reply, the visitor's browser searches
the same answers by words.

## Set it up

Do steps 1 to 4 on the Mac that will run the model. The website reaches it through the internet,
so your two Macs don't need to be on the same network.

1. **Check the Mac.** Apple menu, About This Mac. An M chip with 8 GB of memory is enough to try,
   and 16 GB is comfortable. On an Intel Mac the model will probably be too slow.

2. **Install [Ollama](https://ollama.com/download) and
   [Docker Desktop](https://www.docker.com/products/docker-desktop/).** Let both start when you
   log in. Then get the model, about 3 GB:

   ```bash
   ollama pull qwen3.5:4b
   ```

3. **Get this folder and make a key.** The key is a password that only the website and this
   service know.

   ```bash
   git clone -b claude/project-thread-t2g2c1 https://github.com/sina3131/portfolio.git
   cd portfolio/answer-service
   echo "ANSWER_SERVICE_KEY=$(openssl rand -hex 32)" > .env
   docker compose up -d --build
   curl http://localhost:8000/health
   ```

   The last line should say `{"status":"awake"}`. Now ask the model something:

   ```bash
   source .env
   curl http://localhost:8000/pick -H "Authorization: Bearer $ANSWER_SERVICE_KEY" \
     -H "Content-Type: application/json" \
     -d '{"question":"Var jobbar du?","answers":[{"question":"Where do you work?","answer":"At Eggsplain."}]}'
   ```

   `{"place":0}` means that it picked the first answer in the list.

4. **Keep the Mac awake.** In System Settings, look for the setting that prevents automatic
   sleeping when the display is off. It is under Energy on a desktop Mac, and under Battery,
   Options on a laptop, which also has to stay plugged in with the lid open. If the Mac sleeps
   anyway, the website uses its word search.

## Put it online

The tunnel calls out from your Mac to Cloudflare, so you don't open anything in your router.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), go to Networking, Tunnels, and
   create a tunnel. Cloudflare shows an install command. Don't run it, but copy the long code at
   the end of it, which starts with `eyJ`.
2. Add the code to `.env` on the Mac that runs the model, and start the tunnel:

   ```bash
   echo "TUNNEL_TOKEN=paste-the-code-here" >> .env
   docker compose --profile online up -d
   ```

3. In the tunnel, open Routes, then Add route, Published application. Choose the subdomain
   `answers`, your domain, and the service URL `http://answers:8000`.
4. Open `https://answers.your-domain/health`. It should say `awake`.
5. In Vercel, open the project's Settings, Environment Variables. Add `ANSWER_SERVICE_URL` with
   the address `https://answers.your-domain`, and `ANSWER_SERVICE_KEY` with the key from `.env`.
   Deploy again, and the Ask page uses the model.

Never put the key or the tunnel code on GitHub or in a chat.

## Test the model

`src/evaluation/tuning-questions.json` has 36 questions where we know the right answer. Run them before you change the
model, the instructions or the answers:

```bash
uv run try_questions.py qwen3.5:4b
uv run try_questions.py qwen3.5:4b new   # 26 questions that nothing was changed for
```

| | Right | Wrong answer | No answer, but should have |
|---|---|---|---|
| Word search, no model | 20 | 8 | 8 |
| qwen3.5:2b | 30 | 4 | 2 |
| qwen3.5:4b | 35 | 0 | 1 |

Measured on 25 December 2026, before the word search was improved. The page `/testing` shows how
the word search does now. The models have not met the 26 new questions yet. It is a small test that we wrote ourselves, so it helps to compare
models, but it is no promise about real visitors.

## Check the code

```bash
uv run pytest
uv run ruff check .
```
