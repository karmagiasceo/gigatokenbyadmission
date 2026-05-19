import json
import os
import ssl
import urllib.error
import urllib.parse
import urllib.request
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).parent
PUBLIC = ROOT / "public"


def load_env():
    env_path = ROOT / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ[key.strip()] = value.strip().strip('"').strip("'")


load_env()

TOKEN_CACHE = {"token": None, "expires_at": 0}


def env(name, default=None):
    load_env()
    return os.getenv(name, default)


def ssl_context():
    verify_ssl = env("GIGACHAT_VERIFY_SSL", "false").lower() in {"1", "true", "yes"}
    return None if verify_ssl else ssl._create_unverified_context()


def request_json(url, payload=None, headers=None, form=False, method=None):
    data = None
    if payload is not None:
        if form:
            data = urllib.parse.urlencode(payload).encode("utf-8")
        else:
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")

    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method or ("POST" if data else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=40, context=ssl_context()) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"GigaChat HTTP {error.code}: {detail}") from error


def get_token():
    access_token = env("GIGACHAT_ACCESS_TOKEN")
    if access_token:
        return access_token
    if TOKEN_CACHE["token"]:
        return TOKEN_CACHE["token"]

    auth_key = env("GIGACHAT_AUTH_KEY") or env("GIGACHAT_CREDENTIALS")
    if not auth_key:
        raise RuntimeError("Добавь GIGACHAT_AUTH_KEY в .env или переменные окружения.")

    auth = auth_key if auth_key.lower().startswith("basic ") else f"Basic {auth_key}"
    result = request_json(
        env("GIGACHAT_AUTH_URL", "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"),
        {"scope": env("GIGACHAT_SCOPE", "GIGACHAT_API_PERS")},
        {
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
            "RqUID": str(uuid.uuid4()),
            "Authorization": auth,
        },
        form=True,
    )
    TOKEN_CACHE["token"] = result["access_token"]
    TOKEN_CACHE["expires_at"] = result.get("expires_at", 0)
    return TOKEN_CACHE["token"]


FIELDS = [
    ("university", "Вуз"),
    ("program", "Направление"),
    ("funding", "Основа поступления"),
    ("study_form", "Форма обучения"),
    ("quota", "Категория конкурса"),
    ("rank", "Место абитуриента в списке"),
    ("seats", "Всего мест"),
    ("paid_seats", "Платных мест"),
    ("applications", "Заявлений в конкурсе"),
    ("enrolled_now", "Уже зачислено/прошло выше"),
    ("originals_above", "Оригиналов выше абитуриента"),
    ("consents_above", "Согласий выше абитуриента"),
    ("applicant_score", "Баллы абитуриента"),
    ("current_pass_score", "Текущий проходной балл"),
    ("last_year_pass_score", "Проходной балл прошлого года"),
    ("priority", "Приоритет заявления"),
    ("original_docs", "Оригинал документов"),
    ("consent", "Согласие на зачисление"),
    ("contract_ready", "Готовность к договору на платку"),
    ("can_pay", "Платка финансово доступна"),
    ("list_movement", "Движение списка за последние дни"),
    ("withdrawals", "Отказы/снятые заявления выше"),
    ("days_left", "Дней до дедлайна"),
    ("deadline", "Дата дедлайна"),
    ("backup_options", "Запасные варианты"),
    ("context", "Дополнительный контекст"),
]


def build_messages(data):
    facts = []
    for key, label in FIELDS:
        value = data.get(key)
        if value is None or value == "":
            continue
        facts.append(f"- {label}: {value}")

    user_text = "Данные по абитуриенту:\n" + "\n".join(facts)

    return [
        {
            "role": "system",
            "content": (
                "Ты абитуриент-бот. По входным данным сам оцени шансы поступления: низкие, умеренные, хорошие или высокие. "
                "Учитывай место в списке, число мест, бюджет/платку, приоритет, оригинал/согласие, баллы, проходные, движение списка и дедлайны. "
                "Не обещай результат и не изображай официальную приемную комиссию. "
                "Ответь красиво и практично: 1 строка с оценкой, 2-3 предложения объяснения, затем короткий совет что сделать дальше."
            ),
        },
        {"role": "user", "content": user_text},
    ]


def fact_lines(data):
    lines = []
    for key, label in FIELDS:
        value = data.get(key)
        if value is None or value == "":
            continue
        lines.append(f"- {label}: {value}")
    return lines


def build_chat_messages(data):
    applicant = data.get("applicant", {})
    exams = data.get("exams", "").strip()
    exam_scores = data.get("exam_scores", {})
    directions = data.get("directions", [])
    preferences = data.get("preferences", "").strip()
    question = data.get("message", "").strip() or "Что еще стоит рассмотреть для повышения шансов поступления?"
    history = data.get("history", [])[-6:]

    context = ["Контекст абитуриента:", *fact_lines(applicant)]
    if exams:
        context.append(f"- Сданные экзамены и результаты: {exams}")
    if exam_scores:
        scores = ", ".join(f"{name}: {score}" for name, score in exam_scores.items() if score != "")
        context.append(f"- Баллы по предметам: {scores}")
    if directions:
        context.append("Рассматриваемые направления из мок-датасета:")
        for item in directions:
            context.append(
                "- {code} {name}: экзамены {exams}; бюджет {budget}, основной конкурс {main}, платка {paid}; "
                "мок-проходной сейчас {current}, прошлый год {last_year}; балл абитуриента по этому набору {total}; "
                "разница с текущим проходным {delta}; заметки: {notes}".format(
                    code=item.get("code", ""),
                    name=item.get("name", ""),
                    exams=", ".join(item.get("exam_names", [])),
                    budget=item.get("budget_seats", "-"),
                    main=item.get("main_competition_seats", "-"),
                    paid=item.get("paid_seats", "-"),
                    current=item.get("mock_current_pass_score", "-"),
                    last_year=item.get("mock_last_year_pass_score", "-"),
                    total=item.get("applicant_total", "-"),
                    delta=item.get("delta_to_current", "-"),
                    notes=item.get("notes", "-"),
                )
            )
    if preferences:
        context.append(f"- Интересы/ограничения/пожелания: {preferences}")

    messages = [
        {
            "role": "system",
            "content": (
                "Ты консультант абитуриента. Отвечай как чат: учитывай контекст кандидата, экзамены, баллы, бюджет/платку и текущую позицию. "
                "Выбирай и сравнивай только направления, которые переданы в контексте как рассматриваемые. "
                "Предлагай направления, форматы и тактику, которые могут повысить шансы прохода, но не обещай зачисление. "
                "Если данных мало, явно назови какие 2-3 факта стоит уточнить. Пиши коротко, по делу и по-русски."
            ),
        },
        {"role": "user", "content": "\n".join(context)},
    ]

    for item in history:
        role = item.get("role")
        content = item.get("content")
        if role in {"user", "assistant"} and content:
            messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": question})
    return messages


def normalized_temperature(value):
    try:
        temperature = float(value)
    except (TypeError, ValueError):
        temperature = 0.4
    temperature = max(0.0, min(1.0, temperature))
    return round(temperature / 0.05) * 0.05


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self.send_json(200, {"ok": True, "model": env("GIGACHAT_MODEL", "GigaChat-2")})
            return
        if self.path == "/api/models":
            try:
                result = request_json(
                    f"{env('GIGACHAT_BASE_URL', 'https://gigachat.devices.sberbank.ru/api/v1')}/models",
                    headers={
                        "Accept": "application/json",
                        "Authorization": f"Bearer {get_token()}",
                    },
                )
                self.send_json(200, result)
            except Exception as error:
                self.send_json(500, {"error": str(error)})
            return
        super().do_GET()

    def do_POST(self):
        if self.path not in {"/api/generate", "/api/chat"}:
            self.send_json(404, {"error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            messages = build_chat_messages(data) if self.path == "/api/chat" else build_messages(data)
            payload = {
                "model": env("GIGACHAT_MODEL", "GigaChat-2"),
                "messages": messages,
                "temperature": normalized_temperature(data.get("temperature", 0.45)),
                "max_tokens": int(data.get("max_tokens", 420 if self.path == "/api/chat" else 320)),
            }
            result = request_json(
                f"{env('GIGACHAT_BASE_URL', 'https://gigachat.devices.sberbank.ru/api/v1')}/chat/completions",
                payload,
                {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "Authorization": f"Bearer {get_token()}",
                },
            )
            answer = result["choices"][0]["message"]["content"]
            self.send_json(200, {"answer": answer, "usage": result.get("usage", {}), "model": payload["model"]})
        except Exception as error:
            self.send_json(500, {"error": str(error)})


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Open http://127.0.0.1:{port}")
    server.serve_forever()
