"""Isolated A2UI teaching demo. The API accepts no Classroom credentials."""
import json
import re
import httpx
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from travel_a2ui.doors.http import app as travel

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
samples = {
    "ja": ["助詞の使い分け", "図書館（　）勉強します。", "に", "で",
           "「で」表示动作发生的场所。「に」通常用于表示存在的位置，例如「図書館にいます」。"],
    "en": ["Simple past", "Yesterday I ___ to school.", "go", "went",
           "Yesterday 指向过去。go 的过去式是不规则变化 went。"],
}
catalog = "https://travel-a2ui.dev/catalogs/a2ui-travel/catalog.json"


def clean(value):
    if not isinstance(value, str) or not 0 < len(value.strip()) <= 400:
        raise ValueError
    return re.sub(r"[<>\[\]*_`#|!]", "", value.strip()).replace("\n", " ")


async def generate(key, topic):
    payload = {
        "model": "deepseek-flash", "thinking": {"type": "disabled"},
        "max_tokens": 600, "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": 'Create one short English or Japanese grammar exercise. Return JSON only with five plain string fields: topic, question (use （　） as blank), wrong, correct, explanation (Chinese). Distinct short answer options. No links or Markdown.'},
            {"role": "user", "content": topic},
        ],
    }
    async with httpx.AsyncClient(timeout=35) as client:
        response = await client.post("https://api.deepseek.com/chat/completions",
                                     headers={"Authorization": "Bearer " + key}, json=payload)
        if response.status_code in (401, 402, 429):
            raise HTTPException(response.status_code)
        response.raise_for_status()
        obj = json.loads(response.json()["choices"][0]["message"]["content"])
        result = [clean(obj[k]) for k in ("topic", "question", "wrong", "correct", "explanation")]
        if result[2] == result[3] or any(not s or key in s for s in result):
            raise ValueError
        return result


def surface(data, choice):
    title, question, wrong, correct, note = data
    def text(name, value):
        return {"id": name, "component": "Text", "text": value}
    items = [text("title", "#### " + title), text("question", "### " + question)]
    children = ["title", "question"]
    if choice:
        items += [text("result", ("✓ 正确" if choice == correct else "再想一想") + " · " + correct),
                  text("note", note)]
        children += ["result", "note"]
    else:
        for name, label in sorted([("a", wrong), ("b", correct)], key=lambda x: x[1]):
            items += [text(name+"Label", label),
                      {"id": name, "component": "Button", "child": name+"Label",
                       "variant": "primary", "action": {"event": {"name": name}}}]
            children.append(name)
    items.append({"id": "root", "component": "Column", "align": "stretch", "children": children})
    return {"version": "1.0", "createSurface": {"surfaceId": "lesson", "catalogId": catalog, "components": items}}


@app.post("/api/lesson")
async def lesson(request: Request):
    if request.headers.get("sec-fetch-site", "same-origin") != "same-origin":
        raise HTTPException(403)
    if not request.headers.get("content-type","").startswith("application/json"):
        raise HTTPException(415)
    try:
        body = await request.json()
        choice = None
        if "action" in body:
            data = [clean(v) for v in body["lesson"]]
            if len(data) != 5:
                raise ValueError
            choice = data[{"a": 2, "b": 3}[body["action"]["name"]]]
        elif body.get("topic"):
            key = request.headers.get("x-deepseek-key","").strip()
            if not re.fullmatch(r"sk-[a-zA-Z0-9_-]{12,180}", key):
                raise HTTPException(401)
            data = await generate(key, clean(body["topic"]))
        else:
            data = samples[body.get("sample", "ja")]
        return JSONResponse({"lesson": data, "messages": [surface(data, choice)]},
                            headers={"Cache-Control": "no-store"})
    except (ValueError, KeyError, IndexError, TypeError, httpx.HTTPError):
        raise HTTPException(502, "Could not build exercise") from None


app.mount("/", travel)
