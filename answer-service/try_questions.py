"""Tries the model on questions where we know the right answer. Run it before you change model.

uv run try_questions.py qwen3.5:4b          the questions that were used while building
uv run try_questions.py qwen3.5:4b new      questions that nothing was changed for
"""

import asyncio
import json
import subprocess
import sys
import time
from pathlib import Path

import httpx

from picker import WrittenAnswer, pick_answer

HERE = Path(__file__).parent


def read_answers() -> list[WrittenAnswer]:
    """The answers live in the website, so we let Node.js read them from there."""
    script = (
        'import("./src/content/answers.ts").then((m) => console.log(JSON.stringify(m.answers)))'
    )
    output = subprocess.run(
        ["node", "--no-warnings", "-e", script], cwd=HERE.parent, capture_output=True, check=True
    )
    return [WrittenAnswer(**item) for item in json.loads(output.stdout)]


async def main(model: str, name: str = "tuning") -> None:
    answers = read_answers()
    questions = json.loads((HERE.parent / "src" / "evaluation" / f"{name}-questions.json").read_text())
    wrong_answers = missed = 0
    seconds = []
    async with httpx.AsyncClient(base_url="http://localhost:11434", timeout=120) as client:
        for question, expected in questions:
            start = time.perf_counter()
            place = await pick_answer(client, model, question, answers)
            seconds.append(time.perf_counter() - start)
            picked = None if place is None else answers[place].question
            if picked != expected:
                print(f"{question}\n  should be: {expected}\n  picked:    {picked}")
                wrong_answers += picked is not None
                missed += picked is None
    right = len(questions) - wrong_answers - missed
    middle = sorted(seconds)[len(seconds) // 2]
    print(
        f"\n{model}: {right} of {len(questions)} right, {wrong_answers} wrong answers, "
        f"{missed} missed. Usually {middle:.1f} seconds."
    )


if __name__ == "__main__":
    asyncio.run(main(*sys.argv[1:3]))
