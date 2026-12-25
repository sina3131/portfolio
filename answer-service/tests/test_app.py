import json
import os

os.environ["ANSWER_SERVICE_KEY"] = "test-key"

import httpx
import pytest
from fastapi.testclient import TestClient

import app as service

ANSWERS = [
    {"question": "What do you work with?", "answer": "Software."},
    {"question": "Could we work together?", "answer": "Let's talk."},
]


@pytest.fixture
def ask():
    """Asks the service a question. A stand-in for Ollama gives the reply we choose."""
    seen = []

    with TestClient(service.app) as client:

        def ask(reply="", status=200, key="test-key", question="Hello?"):
            def ollama(request: httpx.Request) -> httpx.Response:
                seen.append(json.loads(request.content))
                return httpx.Response(status, json={"message": {"content": reply}})

            service.app.state.ollama = httpx.AsyncClient(
                base_url="http://ollama", transport=httpx.MockTransport(ollama)
            )
            return client.post(
                "/pick",
                json={"question": question, "answers": ANSWERS},
                headers={"Authorization": f"Bearer {key}"},
            )

        ask.seen = seen
        yield ask


def test_returns_the_place_of_the_answer(ask):
    assert ask('{"number": 2}').json() == {"place": 1}


def test_returns_nothing_when_no_answer_fits(ask):
    assert ask('{"number": 0}').json() == {"place": None}


def test_the_model_can_only_reply_with_a_number_from_the_list(ask):
    ask('{"number": 1}')
    assert ask.seen[0]["format"]["properties"]["number"]["enum"] == [0, 1, 2]


@pytest.mark.parametrize("reply", ["", "Sure! It is 2", '{"number": 7}', '{"place": 1}'])
def test_a_strange_reply_is_an_error_and_not_an_answer(ask, reply):
    assert ask(reply).status_code == 503


def test_a_broken_model_is_an_error(ask):
    assert ask(status=500).status_code == 503


def test_needs_the_key(ask):
    assert ask('{"number": 1}', key="wrong").status_code == 401
    assert ask.seen == []


def test_refuses_long_questions(ask):
    assert ask('{"number": 1}', question="a" * 201).status_code == 422


def test_protects_the_mac_from_too_many_questions(ask):
    codes = [ask('{"number": 1}').status_code for _ in range(service.MOST_PER_MINUTE + 1)]
    assert codes == [200] * service.MOST_PER_MINUTE + [429]
