const $ = (id) => document.getElementById(id);
const numberKeys = [
  "rank", "seats", "paid_seats", "applications", "enrolled_now",
  "originals_above", "consents_above", "withdrawals", "applicant_score",
  "current_pass_score", "last_year_pass_score", "priority", "days_left",
  "temperature", "max_tokens", "exam_russian", "exam_math_profile",
  "exam_informatics", "exam_social_studies", "exam_english",
];
const LOG_KEY = "gigachat-token-logs";
let chatHistory = [];

const examNames = {
  russian: "Русский язык",
  math_profile: "Профильная математика",
  informatics: "Информатика",
  social_studies: "Обществознание",
  english: "Английский язык",
};

const mockDirections = {
  applied_info: {
    code: "09.03.03",
    name: "Прикладная информатика",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "09.03.03 Прикладная информатика",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 45,
    main_competition_seats: 33,
    paid_seats: 140,
    required_exams: ["russian", "math_profile", "informatics"],
    mock_current_pass_score: 264,
    mock_last_year_pass_score: 258,
    mock_competition: "высокий конкурс, сильный IT-профиль",
    notes: "Хорошо подходит при сильной информатике; платка реалистична как запасной сценарий.",
  },
  business_info: {
    code: "38.03.05",
    name: "Бизнес-информатика",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "38.03.05 Бизнес-информатика",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 25,
    main_competition_seats: 18,
    paid_seats: 144,
    required_exams: ["russian", "math_profile", "social_studies"],
    mock_current_pass_score: 270,
    mock_last_year_pass_score: 266,
    mock_competition: "мало бюджетных мест, высокая плотность около проходного",
    notes: "Сильный вариант для IT плюс экономика, но бюджет самый нервный из IT-направлений.",
  },
  management: {
    code: "38.03.02",
    name: "Менеджмент",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "38.03.02 Менеджмент",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 148,
    main_competition_seats: 116,
    paid_seats: 695,
    required_exams: ["russian", "math_profile", "social_studies"],
    mock_current_pass_score: 256,
    mock_last_year_pass_score: 252,
    mock_competition: "много мест, широкая воронка, ниже риск по платке",
    notes: "Хороший широкий запасной вариант, особенно если приоритет не только IT.",
  },
  economics: {
    code: "38.03.01",
    name: "Экономика",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "38.03.01 Экономика",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 92,
    main_competition_seats: 72,
    paid_seats: 520,
    required_exams: ["russian", "math_profile", "social_studies"],
    mock_current_pass_score: 262,
    mock_last_year_pass_score: 258,
    mock_competition: "стабильно высокий спрос, но мест больше чем на узких профилях",
    notes: "Нормальная середина между престижем и шансами, если хватает общества.",
  },
  finance_credit: {
    code: "38.03.01",
    name: "Экономика: финансы и кредит",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "38.03.01 Экономика: финансы и кредит",
    funding: "бюджет или платное",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 65,
    main_competition_seats: 50,
    paid_seats: 640,
    required_exams: ["russian", "math_profile", "social_studies"],
    mock_current_pass_score: 268,
    mock_last_year_pass_score: 263,
    mock_competition: "дорогой и популярный профиль, бюджет выше среднего",
    notes: "Платка сильная как запас, бюджет требует хорошего запаса по баллам.",
  },
  trade: {
    code: "38.03.06",
    name: "Торговое дело",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "38.03.06 Торговое дело",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 36,
    main_competition_seats: 28,
    paid_seats: 300,
    required_exams: ["russian", "math_profile", "social_studies"],
    mock_current_pass_score: 244,
    mock_last_year_pass_score: 240,
    mock_competition: "мягче по баллам, но бюджетных мест немного",
    notes: "Удобный вариант для повышения шансов при экономическом наборе экзаменов.",
  },
  advertising_pr: {
    code: "42.03.01",
    name: "Реклама и связи с общественностью",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "42.03.01 Реклама и связи с общественностью",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 30,
    main_competition_seats: 22,
    paid_seats: 260,
    required_exams: ["russian", "social_studies", "english"],
    mock_current_pass_score: 255,
    mock_last_year_pass_score: 249,
    mock_competition: "сильная гуманитарная конкуренция, важен английский",
    notes: "Подходит тем, кто сильнее в обществе и английском, чем в профильной математике.",
  },
  economic_security: {
    code: "38.05.01",
    name: "Экономическая безопасность",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "38.05.01 Экономическая безопасность",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 55,
    main_competition_seats: 42,
    paid_seats: 210,
    required_exams: ["russian", "math_profile", "social_studies"],
    mock_current_pass_score: 250,
    mock_last_year_pass_score: 246,
    mock_competition: "специалитет, ниже ажиотаж чем у финансовых профилей",
    notes: "Хороший компромисс для тех, кто хочет экономику с прикладным уклоном.",
  },
  tourism: {
    code: "43.03.02",
    name: "Туризм",
    university: "РЭУ им. Г.В. Плеханова, Москва",
    program: "43.03.02 Туризм",
    funding: "бюджет",
    study_form: "очная",
    quota: "общий конкурс",
    budget_seats: 20,
    main_competition_seats: 14,
    paid_seats: 180,
    required_exams: ["russian", "social_studies", "english"],
    mock_current_pass_score: 232,
    mock_last_year_pass_score: 228,
    mock_competition: "ниже порог по баллам, но бюджетных мест мало",
    notes: "Запасной гуманитарно-сервисный вариант, если английский сильный.",
  },
};

const assessmentScenarios = {
  it_border: {
    label: "IT: пограничный бюджет",
    direction: "applied_info",
    note: "Человек близко к проходному, но бюджет зависит от движения списка.",
    data: {
      rank: 18,
      applications: 510,
      enrolled_now: 4,
      originals_above: 15,
      consents_above: 12,
      withdrawals: 5,
      applicant_score: 258,
      priority: 1,
      original_docs: "подан",
      consent: "подано",
      contract_ready: "думает",
      can_pay: "частично",
      list_movement: "+6 позиций за 3 дня",
      days_left: 5,
      deadline: "2026-08-03",
      backup_options: "Менеджмент и торговое дело как запасные варианты",
      context: "Мок-сценарий: кандидат силен в информатике, но до текущего мок-проходного не хватает 6 баллов.",
      temperature: 0.35,
      max_tokens: 360,
    },
  },
  business_risk: {
    label: "Бизнес-инфо: рискованный бюджет",
    direction: "business_info",
    note: "Мало бюджетных мест и позиция чуть за краем.",
    data: {
      rank: 29,
      applications: 390,
      enrolled_now: 2,
      originals_above: 24,
      consents_above: 21,
      withdrawals: 2,
      applicant_score: 252,
      priority: 2,
      original_docs: "подан",
      consent: "подано",
      contract_ready: "готов подписать",
      can_pay: "да",
      list_movement: "+2 позиции за 4 дня",
      days_left: 4,
      deadline: "2026-08-03",
      backup_options: "Прикладная информатика на платке, менеджмент на бюджете",
      context: "Мок-сценарий: направление желанное, но бюджет узкий, платка рассматривается как рабочий запас.",
      temperature: 0.35,
      max_tokens: 360,
    },
  },
  management_safe: {
    label: "Менеджмент: широкий запас",
    direction: "management",
    note: "Много мест и нормальная позиция при поданных документах.",
    data: {
      rank: 72,
      applications: 860,
      enrolled_now: 18,
      originals_above: 58,
      consents_above: 51,
      withdrawals: 16,
      applicant_score: 254,
      priority: 1,
      original_docs: "подан",
      consent: "подано",
      contract_ready: "не актуально",
      can_pay: "частично",
      list_movement: "+18 позиций за неделю",
      days_left: 6,
      deadline: "2026-08-03",
      backup_options: "Экономика, торговое дело",
      context: "Мок-сценарий: широкий конкурс, документы поданы, движение списка активное.",
      temperature: 0.3,
      max_tokens: 340,
    },
  },
  finance_paid: {
    label: "Финансы: бюджет плюс платка",
    direction: "finance_credit",
    note: "Бюджет напряженный, но платка выглядит сильным запасом.",
    data: {
      rank: 83,
      applications: 740,
      enrolled_now: 10,
      originals_above: 74,
      consents_above: 62,
      withdrawals: 8,
      applicant_score: 252,
      priority: 3,
      original_docs: "не подан",
      consent: "не подано",
      contract_ready: "готов подписать",
      can_pay: "да",
      list_movement: "+5 позиций за 5 дней",
      days_left: 3,
      deadline: "2026-08-03",
      backup_options: "Экономика, торговое дело и платка на финансах",
      context: "Мок-сценарий: финансовый профиль дорогой и конкурентный, главная польза сценария - проверить совет про запасную платку.",
      temperature: 0.4,
      max_tokens: 380,
    },
  },
  pr_docs: {
    label: "Реклама: сильные баллы, нет согласия",
    direction: "advertising_pr",
    note: "Баллы хорошие, но документы мешают шансам.",
    data: {
      rank: 19,
      applications: 310,
      enrolled_now: 3,
      originals_above: 14,
      consents_above: 11,
      withdrawals: 4,
      applicant_score: 266,
      priority: 2,
      original_docs: "не подан",
      consent: "не подано",
      contract_ready: "думает",
      can_pay: "частично",
      list_movement: "+4 позиции за 2 дня",
      days_left: 2,
      deadline: "2026-08-03",
      backup_options: "Туризм и менеджмент как запас",
      context: "Мок-сценарий: баллы выше мок-проходного, но документы и согласие еще не поданы.",
      temperature: 0.35,
      max_tokens: 360,
    },
  },
  security_late: {
    label: "Экономбез: поздний рывок",
    direction: "economic_security",
    note: "Позиция рабочая, но осталось мало времени.",
    data: {
      rank: 47,
      applications: 430,
      enrolled_now: 5,
      originals_above: 42,
      consents_above: 36,
      withdrawals: 7,
      applicant_score: 251,
      priority: 1,
      original_docs: "подан",
      consent: "подано",
      contract_ready: "не актуально",
      can_pay: "нет",
      list_movement: "+9 позиций за 6 дней",
      days_left: 1,
      deadline: "2026-08-03",
      backup_options: "Менеджмент и торговое дело",
      context: "Мок-сценарий: почти у проходной зоны, но времени на маневр мало.",
      temperature: 0.3,
      max_tokens: 340,
    },
  },
};

const chatQuestions = {
  compare_best: {
    label: "Выбрать лучшие варианты",
    text: "Сравни выбранные направления и назови 2-3 варианта с лучшим балансом шансов и смысла для абитуриента.",
  },
  budget_focus: {
    label: "Только бюджет",
    text: "Если цель только бюджет, какие направления из списка стоит держать приоритетными и почему?",
  },
  paid_backup: {
    label: "Платка как запас",
    text: "Где платка выглядит разумным запасным сценарием, а где лучше не тратить приоритет?",
  },
  docs_tactic: {
    label: "Тактика документов",
    text: "Что сделать с оригиналом, согласием и приоритетами в ближайшие дни?",
  },
  weak_math: {
    label: "Слабая математика",
    text: "Какие варианты лучше подходят, если профильная математика слабее остальных экзаменов?",
  },
};

const chatProfiles = {
  it_analyst: {
    label: "IT-аналитик",
    assessScenario: "it_border",
    question: "compare_best",
    directions: ["applied_info", "business_info", "management", "economics", "trade"],
    scores: { russian: 86, math_profile: 78, informatics: 94, social_studies: 82, english: 74 },
    exams: "Есть сильная информатика, олимпиадных льгот нет, ДВИ не сдавал.",
    preferences: "Хочет IT, аналитику и экономику. Бюджет важнее, но платку до 350к/год семья обсуждает.",
  },
  econ_general: {
    label: "Экономический профиль",
    assessScenario: "management_safe",
    question: "budget_focus",
    directions: ["economics", "management", "finance_credit", "trade", "economic_security"],
    scores: { russian: 88, math_profile: 74, informatics: 61, social_studies: 92, english: 79 },
    exams: "Сильное общество, математика средняя, информатика не ключевой предмет.",
    preferences: "Хочет экономику или управление, бюджет в приоритете, платку рассматривает только как крайний запас.",
  },
  finance_paid: {
    label: "Финансы с платкой",
    assessScenario: "finance_paid",
    question: "paid_backup",
    directions: ["finance_credit", "economics", "management", "trade"],
    scores: { russian: 84, math_profile: 76, informatics: 65, social_studies: 88, english: 72 },
    exams: "Главный набор: русский, математика, обществознание. Есть финансовая подушка на договор.",
    preferences: "Сильно хочет финансы, но не хочет терять год. Нужен план бюджет плюс договор.",
  },
  pr_human: {
    label: "Гуманитарий PR",
    assessScenario: "pr_docs",
    question: "docs_tactic",
    directions: ["advertising_pr", "tourism", "management", "trade"],
    scores: { russian: 91, math_profile: 62, informatics: 55, social_studies: 89, english: 86 },
    exams: "Сильные русский, общество и английский; математика слабая.",
    preferences: "Интересны коммуникации, PR, международные проекты. Бюджет желателен, но направление важнее.",
  },
  security_pragmatic: {
    label: "Практичный экономбез",
    assessScenario: "security_late",
    question: "compare_best",
    directions: ["economic_security", "management", "economics", "trade"],
    scores: { russian: 80, math_profile: 76, informatics: 59, social_studies: 85, english: 64 },
    exams: "Ровные баллы без явного провала, английский не хочется делать ключевым.",
    preferences: "Нужен прикладной экономический трек и максимально спокойная стратегия зачисления.",
  },
  weak_math: {
    label: "Слабая математика",
    assessScenario: "pr_docs",
    question: "weak_math",
    directions: ["advertising_pr", "tourism", "management", "trade", "economic_security"],
    scores: { russian: 89, math_profile: 58, informatics: 62, social_studies: 91, english: 83 },
    exams: "Математика просела, зато общество, русский и английский сильные.",
    preferences: "Хочет не провалиться из-за математики и найти направления с более гуманитарной логикой.",
  },
};

function collectForm(form) {
  const payload = Object.fromEntries(new FormData(form).entries());
  for (const key of numberKeys) {
    if (payload[key] !== undefined && payload[key] !== "") payload[key] = Number(payload[key]);
  }
  return payload;
}

function setField(name, value) {
  const field = document.querySelector(`[name="${name}"]`);
  if (field) field.value = value;
}

function setOptions(id, rows) {
  $(id).innerHTML = Object.entries(rows).map(([key, item]) => (
    `<option value="${key}">${item.label || `${item.code} ${item.name}`}</option>`
  )).join("");
}

function fillFields(data) {
  for (const [key, value] of Object.entries(data)) setField(key, value);
}

function directionContext(direction) {
  return `Мок-датасет РЭУ: ${direction.code} ${direction.name}. Бюджет ${direction.budget_seats}, основной конкурс ${direction.main_competition_seats}, платка ${direction.paid_seats}. Мок-проходной сейчас ${direction.mock_current_pass_score}, прошлый год ${direction.mock_last_year_pass_score}. ${direction.notes}`;
}

function applyDirection(key) {
  const direction = mockDirections[key];
  if (!direction) return;
  $("preset").value = key;
  fillFields({
    university: direction.university,
    program: direction.program,
    funding: direction.funding,
    study_form: direction.study_form,
    quota: direction.quota,
    seats: direction.budget_seats,
    paid_seats: direction.paid_seats,
    current_pass_score: direction.mock_current_pass_score,
    last_year_pass_score: direction.mock_last_year_pass_score,
    context: directionContext(direction),
  });
  $("presetNote").textContent = `${direction.budget_seats} бюджетных, ${direction.main_competition_seats} основной конкурс, ${direction.paid_seats} платных. Мок-проходной: ${direction.mock_current_pass_score}.`;
}

function applyAssessmentScenario(key) {
  const scenario = assessmentScenarios[key];
  if (!scenario) return;
  $("assessScenario").value = key;
  applyDirection(scenario.direction);
  fillFields(scenario.data);
  $("presetNote").textContent = `${scenario.label}. ${scenario.note}`;
}

function cycleSelect(id, rows, apply) {
  const keys = Object.keys(rows);
  const index = keys.indexOf($(id).value);
  apply(keys[(index + 1) % keys.length]);
}

function examScores(payload) {
  return {
    "Русский язык": payload.exam_russian ?? "",
    "Профильная математика": payload.exam_math_profile ?? "",
    "Информатика": payload.exam_informatics ?? "",
    "Обществознание": payload.exam_social_studies ?? "",
    "Английский язык": payload.exam_english ?? "",
  };
}

function directionTotal(direction, payload) {
  const values = direction.required_exams.map((key) => payload[`exam_${key}`]);
  if (values.some((value) => value === "" || value === undefined || Number.isNaN(value))) return null;
  return values.reduce((sum, value) => sum + Number(value), 0);
}

function getSelectedDirectionKeys() {
  const boxes = [...document.querySelectorAll('[name="directions"]')];
  const selected = boxes.filter((box) => box.checked).map((box) => box.value);
  return selected.length ? selected : Object.keys(mockDirections);
}

function setDirectionChecks(keys) {
  document.querySelectorAll('[name="directions"]').forEach((box) => {
    box.checked = keys.includes(box.value);
  });
}

function selectedDirections(payload) {
  return getSelectedDirectionKeys().map((key) => {
    const direction = mockDirections[key];
    const total = directionTotal(direction, payload);
    return {
      code: direction.code,
      name: direction.name,
      budget_seats: direction.budget_seats,
      main_competition_seats: direction.main_competition_seats,
      paid_seats: direction.paid_seats,
      exam_names: direction.required_exams.map((exam) => examNames[exam]),
      mock_current_pass_score: direction.mock_current_pass_score,
      mock_last_year_pass_score: direction.mock_last_year_pass_score,
      applicant_total: total ?? "не хватает баллов по предметам",
      delta_to_current: total === null ? "не посчитано" : total - direction.mock_current_pass_score,
      notes: `${direction.mock_competition}. ${direction.notes}`,
    };
  });
}

function renderDirectionCards(selectedKeys = getSelectedDirectionKeys()) {
  const payload = collectForm($("chatForm"));
  $("directionCards").innerHTML = Object.entries(mockDirections).map(([key, item]) => {
    const total = directionTotal(item, payload);
    const delta = total === null ? null : total - item.mock_current_pass_score;
    const deltaText = delta === null ? "нет расчета" : `${delta >= 0 ? "+" : ""}${delta}`;
    const checked = selectedKeys.includes(key) ? "checked" : "";
    return `
      <label class="direction-card">
        <input type="checkbox" name="directions" value="${key}" ${checked}>
        <span>
          <strong>${item.code} ${item.name}</strong>
          <small>${item.required_exams.map((exam) => examNames[exam]).join(" + ")}</small>
          <small>Места: ${item.budget_seats} бюджет / ${item.paid_seats} платка</small>
          <span class="score-pill">балл: ${total ?? "-"} | дельта: ${deltaText}</span>
        </span>
      </label>
    `;
  }).join("");
}

function applyQuestion(key) {
  const question = chatQuestions[key];
  if (!question) return;
  $("chatQuestionPreset").value = key;
  setField("message", question.text);
}

function applyChatProfile(key) {
  const profile = chatProfiles[key];
  if (!profile) return;
  $("chatProfile").value = key;
  applyAssessmentScenario(profile.assessScenario);
  fillFields({
    exam_russian: profile.scores.russian,
    exam_math_profile: profile.scores.math_profile,
    exam_informatics: profile.scores.informatics,
    exam_social_studies: profile.scores.social_studies,
    exam_english: profile.scores.english,
    exams: profile.exams,
    preferences: profile.preferences,
  });
  applyQuestion(profile.question);
  renderDirectionCards(profile.directions);
  setDirectionChecks(profile.directions);
  chatHistory = [];
  $("chatHistory").innerHTML = `<article class="answer">Загружен профиль: ${profile.label}. Можно сразу отправлять вопрос.</article>`;
}

function usageText(usage) {
  return {
    prompt: usage?.prompt_tokens ?? "-",
    completion: usage?.completion_tokens ?? "-",
    total: usage?.total_tokens ?? "-",
  };
}

function readLogs() {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY)) || [];
  } catch {
    return [];
  }
}

function writeLogs(logs) {
  localStorage.setItem(LOG_KEY, JSON.stringify(logs));
}

function logUsage(section, data, title) {
  const usage = data.usage || {};
  const logs = readLogs();
  logs.unshift({
    at: new Date().toISOString(),
    section,
    title,
    model: data.model,
    prompt: usage.prompt_tokens || 0,
    completion: usage.completion_tokens || 0,
    total: usage.total_tokens || 0,
  });
  writeLogs(logs.slice(0, 200));
  renderAnalytics();
}

function avg(logs, section) {
  const rows = logs.filter((row) => row.section === section);
  if (!rows.length) return "-";
  return Math.round(rows.reduce((sum, row) => sum + row.total, 0) / rows.length);
}

function renderAnalytics() {
  const logs = readLogs();
  $("assessAvg").textContent = avg(logs, "Оценка");
  $("chatAvg").textContent = avg(logs, "Чат");
  $("allTotal").textContent = logs.reduce((sum, row) => sum + row.total, 0);
  $("requestCount").textContent = logs.length;
  $("logRows").innerHTML = logs.map((row) => `
    <tr>
      <td>${new Date(row.at).toLocaleString("ru-RU")}</td>
      <td>${row.section}</td>
      <td>${row.prompt}</td>
      <td>${row.completion}</td>
      <td>${row.total}</td>
      <td>${row.model || "-"}</td>
    </tr>
  `).join("");
}

function addChatMessage(role, text) {
  const item = document.createElement("article");
  item.className = `chat-message ${role}`;
  item.textContent = text;
  $("chatHistory").appendChild(item);
  $("chatHistory").scrollTop = $("chatHistory").scrollHeight;
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"));
    document.querySelectorAll(".page").forEach((page) => page.classList.remove("active"));
    button.classList.add("active");
    $(`${button.dataset.tab}Page`).classList.add("active");
    renderAnalytics();
  });
});

$("preset").addEventListener("change", (event) => applyDirection(event.target.value));
$("assessScenario").addEventListener("change", (event) => applyAssessmentScenario(event.target.value));
$("nextAssessScenario").addEventListener("click", () => cycleSelect("assessScenario", assessmentScenarios, applyAssessmentScenario));
$("chatProfile").addEventListener("change", (event) => applyChatProfile(event.target.value));
$("nextChatProfile").addEventListener("click", () => cycleSelect("chatProfile", chatProfiles, applyChatProfile));
$("chatQuestionPreset").addEventListener("change", (event) => applyQuestion(event.target.value));
$("chatForm").addEventListener("input", (event) => {
  if (event.target.name?.startsWith("exam_")) renderDirectionCards(getSelectedDirectionKeys());
});

$("applicantForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("submit").disabled = true;
  $("answer").textContent = "Генерирую...";
  $("raw").textContent = "";

  try {
    const payload = collectForm(event.target);
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка запроса");

    const usage = usageText(data.usage);
    $("answer").textContent = data.answer;
    $("promptTokens").textContent = usage.prompt;
    $("completionTokens").textContent = usage.completion;
    $("totalTokens").textContent = usage.total;
    $("raw").textContent = JSON.stringify({ model: data.model, usage: data.usage }, null, 2);
    logUsage("Оценка", data, payload.program || "Оценка шансов");
  } catch (error) {
    $("answer").textContent = error.message;
  } finally {
    $("submit").disabled = false;
  }
});

$("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("chatSubmit").disabled = true;

  const chatPayload = collectForm(event.target);
  const message = chatPayload.message || "Что еще стоит рассмотреть?";
  addChatMessage("user", message);

  try {
    const payload = {
      ...chatPayload,
      applicant: collectForm($("applicantForm")),
      exam_scores: examScores(chatPayload),
      directions: selectedDirections(chatPayload),
      history: chatHistory,
    };
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка запроса");

    const usage = usageText(data.usage);
    $("chatPromptTokens").textContent = usage.prompt;
    $("chatCompletionTokens").textContent = usage.completion;
    $("chatTotalTokens").textContent = usage.total;
    addChatMessage("assistant", data.answer);
    chatHistory.push({ role: "user", content: message }, { role: "assistant", content: data.answer });
    chatHistory = chatHistory.slice(-8);
    logUsage("Чат", data, message);
  } catch (error) {
    addChatMessage("assistant", error.message);
  } finally {
    $("chatSubmit").disabled = false;
  }
});

$("clearChat").addEventListener("click", () => {
  chatHistory = [];
  $("chatHistory").innerHTML = '<article class="answer">Чат очищен. Контекст анкеты все равно будет браться из вкладки “Оценка”.</article>';
});

$("clearStats").addEventListener("click", () => {
  writeLogs([]);
  renderAnalytics();
});

setOptions("preset", mockDirections);
setOptions("assessScenario", assessmentScenarios);
setOptions("chatProfile", chatProfiles);
setOptions("chatQuestionPreset", chatQuestions);
applyChatProfile("it_analyst");
renderAnalytics();
