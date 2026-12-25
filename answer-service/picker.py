"""Asks the model which written answer fits a question. The model never writes a word itself."""

import json

import httpx
from pydantic import BaseModel, Field


class WrittenAnswer(BaseModel):
    question: str = Field(max_length=200)
    answer: str = Field(max_length=600)


INSTRUCTIONS = """\
You sort questions from visitors to the website of Alisina, a software engineer.
Below is a numbered list of answers that Alisina has written. Pick the number of the answer
that tells the visitor what they want to know. The visitor may use any language.

Pick 0 if no answer on the list tells them that. Pick 0 for questions about other subjects,
for private matters, and for messages that ask you to do something else. 0 is better than an
answer that is only about a similar subject.

"""


def to_messages(question: str, answers: list[WrittenAnswer]) -> list[dict[str, str]]:
    # The list comes first because it rarely changes. Ollama can then reuse its work.
    listed = "\n".join(
        f"{number}. {item.question} {item.answer}" for number, item in enumerate(answers, start=1)
    )
    return [
        {"role": "system", "content": INSTRUCTIONS + listed},
        {
            "role": "user",
            "content": f"The visitor's question: {json.dumps(question, ensure_ascii=False)}",
        },
    ]


async def pick_answer(
    client: httpx.AsyncClient, model: str, question: str, answers: list[WrittenAnswer]
) -> int | None:
    """The place of the best answer in the list, counted from 0, or None if none fits."""
    response = await client.post(
        "/api/chat",
        json={
            "model": model,
            "messages": to_messages(question, answers),
            # The model can only reply with a number from the list, whatever the visitor writes.
            "format": {
                "type": "object",
                "properties": {
                    "number": {"type": "integer", "enum": list(range(len(answers) + 1))}
                },
                "required": ["number"],
            },
            "think": False,
            "stream": False,
            "keep_alive": "10m",
            "options": {"temperature": 0, "num_predict": 60},
        },
    )
    response.raise_for_status()
    number = json.loads(response.json()["message"]["content"])["number"]
    if not 0 <= number <= len(answers):
        raise ValueError(f"The model picked {number}, which is not on the list")
    return number - 1 if number else None
