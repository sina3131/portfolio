"""The small web service in front of the model. Only the website may use it."""

import asyncio
import os
import secrets
import time
from collections import deque
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

from picker import WrittenAnswer, pick_answer

KEY = os.environ["ANSWER_SERVICE_KEY"]
MODEL = os.environ.get("MODEL", "qwen3.5:4b")
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")

# The Mac has other things to do. When it gets busy, the website uses its own word search.
MOST_AT_ONCE = 3
MOST_PER_MINUTE = 30


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=200)
    answers: list[WrittenAnswer] = Field(min_length=1, max_length=30)


class Pick(BaseModel):
    """The place of the best answer in the list, counted from 0, or null if none fits."""

    place: int | None


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.waiting = 0
    app.state.latest = deque()
    app.state.one_at_a_time = asyncio.Lock()
    async with httpx.AsyncClient(base_url=OLLAMA_URL, timeout=30) as client:
        app.state.ollama = client
        yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


async def check_key(authorization: Annotated[str, Header()] = "") -> None:
    if not secrets.compare_digest(authorization.encode(), f"Bearer {KEY}".encode()):
        raise HTTPException(401)


async def check_pace(request: Request) -> None:
    state, now = request.app.state, time.monotonic()
    while state.latest and now - state.latest[0] > 60:
        state.latest.popleft()
    if state.waiting >= MOST_AT_ONCE or len(state.latest) >= MOST_PER_MINUTE:
        raise HTTPException(429, "Too many questions right now")
    state.latest.append(now)


@app.post("/pick", dependencies=[Depends(check_key), Depends(check_pace)])
async def pick(question: Question, request: Request) -> Pick:
    state = request.app.state
    state.waiting += 1
    try:
        async with state.one_at_a_time:
            place = await pick_answer(state.ollama, MODEL, question.question, question.answers)
    except (httpx.HTTPError, ValueError, KeyError) as error:
        raise HTTPException(503, "The model did not answer") from error
    finally:
        state.waiting -= 1
    return Pick(place=place)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "awake"}
