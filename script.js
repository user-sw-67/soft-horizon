// мягкие хелперы, чтобы не тащить библиотеки
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const clamp = (min, value, max) => Math.min(Math.max(value, min), max);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- шапка ---------- */
const header = $("#header");
const onScroll = () => header.classList.toggle("is-stuck", window.scrollY > 24);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* ---------- мобильное меню ---------- */
const burger = $("#burger-btn");
const nav = $("#nav-menu");

const setMenu = (open) => {
  burger.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
  document.body.classList.toggle("is-locked", open);
  if (open) {
    // ставим фокус на первую ссылку, чтобы меню можно было пройти с клавиатуры
    const first = $(".nav__link", nav);
    if (first) first.focus({ preventScroll: true });
  } else if (nav.contains(document.activeElement)) {
    burger.focus({ preventScroll: true });
  }
};

burger.addEventListener("click", () => {
  setMenu(burger.getAttribute("aria-expanded") !== "true");
});

$$(".nav__link, .nav__mobile-actions a", nav).forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) setMenu(false);
});

/* ---------- появление блоков ---------- */
const revealItems = $$(".reveal");
if ("IntersectionObserver" in window && !reduced) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
    revealObserver.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

/* ---------- счётчики в герое ---------- */
const animateNumber = (node) => {
  const target = parseFloat(node.dataset.target);
  const decimals = Number(node.dataset.decimals || 0);
  const duration = 1500;
  const start = performance.now();

  const tick = (now) => {
    const progress = clamp(0, (now - start) / duration, 1);
    // easeOutCubic — быстро стартует и мягко тормозит у финального числа
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = target * eased;
    node.textContent = decimals ? value.toFixed(decimals).replace(".", ",") : Math.round(value).toLocaleString("ru-RU");
    if (progress < 1) requestAnimationFrame(tick);
  };

  if (reduced) {
    node.textContent = decimals ? target.toFixed(decimals).replace(".", ",") : target.toLocaleString("ru-RU");
    return;
  }
  requestAnimationFrame(tick);
};

const statNode = $(".hero__stats");
if (statNode && "IntersectionObserver" in window) {
  const statObserver = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      $$("[data-target]", statNode).forEach(animateNumber);
      statObserver.disconnect();
    },
    { threshold: 0.5 }
  );
  statObserver.observe(statNode);
}

/* ---------- лёгкий наклон сцены за курсором ---------- */
const stageFrame = $(".stage__frame");
if (stageFrame && window.matchMedia("(pointer: fine)").matches && !reduced) {
  const stage = $(".stage");
  stage.addEventListener("pointermove", (event) => {
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stageFrame.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateZ(0)`;
  });
  stage.addEventListener("pointerleave", () => {
    stageFrame.style.transform = "";
  });
}

/* ---------- фильтр преподавателей ---------- */
const filterButtons = $$(".filter");
const teacherCards = $$(".teacher");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });

    const filter = button.dataset.filter;
    teacherCards.forEach((card) => {
      const match = filter === "all" || card.dataset.style === filter || card.dataset.style === "all";
      card.classList.toggle("is-hidden", !match);
    });
  });
});

/* ---------- аккордеон ---------- */
const accordion = $("#faq-accordion");
if (accordion) {
  const items = $$(".accordion__item", accordion);

  items.forEach((item) => {
    const headerBtn = $(".accordion__header", item);
    headerBtn.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      // держим открытым только один пункт — так страница не растягивается
      items.forEach((other) => {
        other.classList.remove("is-open");
        $(".accordion__header", other).setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("is-open");
        headerBtn.setAttribute("aria-expanded", "true");
      }
    });
  });
}

/* ---------- переключатель цен ---------- */
const pricingSwitch = $("#pricing-switch");
if (pricingSwitch) {
  const applyMode = (mode) => {
    $$(".switch__btn", pricingSwitch).forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    pricingSwitch.classList.toggle("is-online", mode === "online");

    $$(".plan__amount").forEach((node) => {
      node.style.opacity = "0";
      setTimeout(() => {
        node.textContent = node.dataset[mode];
        node.style.opacity = "1";
      }, 160);
    });

    $$(".plan__per").forEach((node) => {
      if (!node.dataset[mode]) return;
      node.textContent = node.dataset[mode];
    });
  };

  pricingSwitch.addEventListener("click", (event) => {
    const button = event.target.closest(".switch__btn");
    if (button) applyMode(button.dataset.mode);
  });
}

/* ---------- квиз подбора практики ---------- */
const quizBox = $("#quiz-container");
const quizBar = $("#quiz-progress-bar");
const quizStep = $("#quiz-step-indicator");

const QUIZ = [
  {
    title: "Как ты чувствуешь себя прямо сейчас?",
    text: "Выбери самое честное — без «надо» и «правильно».",
    options: [
      { value: "over", title: "Как перегруженный компьютер", hint: "Мысли гудят, плечи у ушей", scores: { hatha: 1, meditation: 2 } },
      { value: "spring", title: "Как сжатая пружина", hint: "Хочется движения и сброса", scores: { vinyasa: 2, hatha: 1 } },
      { value: "empty", title: "Как выжатый лимон", hint: "Нет сил даже на растяжку", scores: { yin: 2, hatha: 1 } },
      { value: "open", title: "Нормально, но хочется глубины", hint: "Ресурс есть, любопытство тоже", scores: { hatha: 2, vinyasa: 1 } }
    ]
  },
  {
    title: "Какой у тебя опыт практики?",
    text: "Никакого осуждения: ноль — тоже отличный старт.",
    options: [
      { value: "none", title: "Никогда не ступал(а) на коврик", hint: "Начнём с самых простых опор", scores: { hatha: 2, yin: 1 } },
      { value: "some", title: "Пробовал(а) несколько раз", hint: "Помню, где коврик, но не больше", scores: { hatha: 1, vinyasa: 1 } },
      { value: "regular", title: "Практикую регулярно", hint: "Хочется нового уровня", scores: { vinyasa: 2, meditation: 1 } }
    ]
  },
  {
    title: "Какой темп тебе ближе?",
    text: "Если сомневаешься — выбирай то, что звучит приятнее телу.",
    options: [
      { value: "slow", title: "Медленно и мягко", hint: "Больше про выдох, чем про усилие", scores: { yin: 2, hatha: 1 } },
      { value: "flow", title: "Движение и поток", hint: "Хочу вспотеть и выдохнуть", scores: { vinyasa: 2 } },
      { value: "still", title: "Тихо и неподвижно", hint: "Хочу, чтобы никто не трогал", scores: { meditation: 2, yin: 1 } }
    ]
  }
];

const PRACTICES = {
  hatha: {
    title: "Хатха",
    direction: "Хатха",
    text: "Твоё тело просит не подвигаться, а понять, как оно стоит. В хатхе мы выстраиваем опоры, учимся дышать в неудобных позах и замечать напряжение до того, как оно станет болью. Это база, на которой потом растёт всё остальное.",
    meta: ["60 минут", "любой уровень", "Анна Верещагина"],
    tone: "спокойный старт"
  },
  vinyasa: {
    title: "Винаяса",
    direction: "Винаяса",
    text: "Тебе нужен не отдых, а сброс через движение. Винаяса складывает позы в плавную связку, где дыхание задаёт ритм и не даёт голове уйти в переписку. К концу класса ты уставший, но пустой — в хорошем смысле.",
    meta: ["75 минут", "средний уровень", "Мира Ковалёва"],
    tone: "движение и дыхание"
  },
  yin: {
    title: "Инь-йога",
    direction: "Инь-йога",
    text: "Твоему телу нужно не «ещё немного», а разрешение остановиться. Долгие паузы в мягких позах, пледы и болстеры, минимум движения и максимум тишины. Практика, после которой засыпаешь без телефона.",
    meta: ["75 минут", "любой уровень", "Дарья Левина"],
    tone: "мягкое восстановление"
  },
  meditation: {
    title: "Медитация и пранаяма",
    direction: "Медитация",
    text: "Голова перегружена, и новых асан в неё уже не влезет. Здесь мы работаем с дыханием и вниманием: короткие пранаямы, сидячая медитация и честный разговор о том, что мешает быть в моменте. Приходит спокойствие — не сразу, но приходит.",
    meta: ["45 минут", "любой уровень", "Тимур Асланов"],
    tone: "тишина ума"
  }
};

let quizStepIndex = 0;
let quizAnswers = [];

const setQuizProgress = (value, label) => {
  quizBar.style.width = `${clamp(0, value, 100)}%`;
  quizStep.textContent = label;
};

const renderQuestion = () => {
  const question = QUIZ[quizStepIndex];
  setQuizProgress((quizStepIndex / QUIZ.length) * 100, `Шаг ${quizStepIndex + 1} из ${QUIZ.length}`);

  quizBox.innerHTML = `
    <div class="quiz-stage">
      <span class="quiz-stage__count">Вопрос ${quizStepIndex + 1}</span>
      <h3 class="quiz-stage__title">${question.title}</h3>
      <p class="quiz-stage__text">${question.text}</p>
      <div class="quiz-options">
        ${question.options
          .map(
            (option, index) => `
          <button type="button" class="quiz-option" data-value="${option.value}">
            <span class="quiz-option__letter">${String.fromCharCode(65 + index)}</span>
            <span class="quiz-option__body">
              <strong>${option.title}</strong>
              <span>${option.hint}</span>
            </span>
          </button>`
          )
          .join("")}
      </div>
    </div>`;

  $$(".quiz-option", quizBox).forEach((button) => {
    button.addEventListener("click", () => {
      const option = question.options.find((item) => item.value === button.dataset.value);
      quizAnswers.push(option);
      quizStepIndex += 1;
      if (quizStepIndex < QUIZ.length) {
        renderQuestion();
      } else {
        renderResult();
      }
    });
  });
};

const renderResult = () => {
  const scores = { hatha: 0, vinyasa: 0, yin: 0, meditation: 0 };
  quizAnswers.forEach((answer) => {
    Object.entries(answer.scores).forEach(([key, value]) => {
      scores[key] += value;
    });
  });

  const winner = Object.keys(scores).reduce((best, key) => (scores[key] > scores[best] ? key : best), "hatha");
  const practice = PRACTICES[winner];

  setQuizProgress(100, "Готово");
  quizBox.innerHTML = `
    <div class="quiz-result">
      <span class="quiz-result__badge">твоя практика · ${practice.tone}</span>
      <h3 class="quiz-result__title">${practice.title}</h3>
      <p class="quiz-result__text">${practice.text}</p>
      <div class="quiz-result__meta">
        ${practice.meta.map((item) => `<span>${item}</span>`).join("")}
      </div>
      <div class="quiz-actions">
        <button type="button" class="btn btn--primary" id="quiz-book">Записаться на пробное</button>
        <button type="button" class="btn btn--ghost" id="quiz-again">Пройти заново</button>
      </div>
      <button type="button" class="quiz__restart" id="quiz-reset">Хочу посмотреть другие варианты</button>
    </div>`;

  $("#quiz-book").addEventListener("click", () => openBooking({ direction: practice.direction }));
  $("#quiz-again").addEventListener("click", resetQuiz);
  $("#quiz-reset").addEventListener("click", resetQuiz);
};

const resetQuiz = () => {
  quizStepIndex = 0;
  quizAnswers = [];
  renderQuestion();
};

if (quizBox && quizBar) {
  renderQuestion();
}

/* ---------- кастомные селекты ---------- */
const closeSelects = (except) => {
  $$("[data-select].is-open").forEach((select) => {
    if (select === except) return;
    select.classList.remove("is-open");
    $(".select__trigger", select).setAttribute("aria-expanded", "false");
  });
};

$$("[data-select]").forEach((select) => {
  const trigger = $(".select__trigger", select);
  const valueNode = $(".select__value", select);
  const hidden = $('input[type="hidden"]', select);
  const options = $$(".select__option", select);

  const choose = (option) => {
    options.forEach((item) => {
      const active = item === option;
      item.classList.toggle("is-selected", active);
      item.setAttribute("aria-selected", String(active));
    });
    hidden.value = option.dataset.value;
    valueNode.textContent = option.textContent.trim();
    select.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  };

  trigger.addEventListener("click", () => {
    const willOpen = !select.classList.contains("is-open");
    closeSelects(select);
    select.classList.toggle("is-open", willOpen);
    trigger.setAttribute("aria-expanded", String(willOpen));
  });

  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" || !select.classList.contains("is-open")) return;
    event.preventDefault();
    options[0].focus();
  });

  options.forEach((option) => {
    option.tabIndex = 0;
    option.addEventListener("click", () => choose(option));
    option.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        choose(option);
        trigger.focus();
      }
      if (event.key === "Escape") {
        select.classList.remove("is-open");
        trigger.focus();
      }
    });
  });

  select.setSelectValue = (value) => {
    const target = options.find((option) => option.dataset.value === value);
    if (target) choose(target);
  };
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-select]")) closeSelects();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeSelects();
});

/* ---------- уведомление ---------- */
const toast = $("#toast");
let toastTimer;
const hideToast = () => {
  toast.classList.remove("is-visible");
  setTimeout(() => {
    toast.hidden = true;
  }, 300);
};
const showToast = (title = "Заявка принята", text = "Скоро напишем — проверьте Telegram.") => {
  $("strong", toast).textContent = title;
  $("p", toast).textContent = text;
  toast.hidden = false;
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
};
$(".toast__close", toast).addEventListener("click", hideToast);

/* ---------- модальные окна ---------- */
const modals = $$(".modal");
let lastFocused = null;

const closeModals = () => {
  modals.forEach((modal) => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  });
  document.body.classList.remove("is-locked");
  if (lastFocused && document.contains(lastFocused)) lastFocused.focus({ preventScroll: true });
};

const openModal = (id) => {
  const modal = document.getElementById(id);
  if (!modal) return;

  if (nav.classList.contains("is-open")) setMenu(false);
  modals.forEach((item) => {
    item.classList.remove("is-open");
    item.setAttribute("aria-hidden", "true");
  });

  lastFocused = document.activeElement;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("is-locked");

  const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(
    (node) => !node.hidden && node.offsetParent !== null
  );
  setTimeout(() => {
    const target = focusables.find((node) => !node.classList.contains("modal__close")) || focusables[0];
    if (target) target.focus({ preventScroll: true });
  }, 80);
};

modals.forEach((modal) => {
  $$("[data-close-modal]", modal).forEach((node) => node.addEventListener("click", closeModals));
});

document.addEventListener("keydown", (event) => {
  const activeModal = $(".modal.is-open");
  if (!activeModal) return;

  if (event.key === "Escape") {
    closeModals();
    return;
  }

  if (event.key !== "Tab") return;

  // зацикливаем Tab внутри открытого окна, чтобы фокус не улетал на страницу
  const nodes = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', activeModal).filter(
    (node) => node.offsetParent !== null && !node.disabled
  );
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

/* ---------- запись на занятие ---------- */
const bookingForm = $("#modal-booking-form");
const bookingSelect = $("#modal-booking [data-select]");
const planNote = $("#booking-plan-note");
const planValue = $("#booking-plan-value");

function openBooking({ direction, plan } = {}) {
  if (bookingForm) {
    const success = $(".form__success", bookingForm);
    if (success) success.hidden = true;
  }
  if (direction && bookingSelect && bookingSelect.setSelectValue) {
    bookingSelect.setSelectValue(direction);
  }
  if (plan && planNote && planValue) {
    planValue.textContent = plan;
    planNote.hidden = false;
  } else if (planNote) {
    planNote.hidden = true;
  }
  openModal("modal-booking");
}

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-open-modal]");
  if (!trigger) return;
  const id = trigger.dataset.openModal;
  if (id === "modal-booking") {
    openBooking({ direction: trigger.dataset.bookingDirection, plan: trigger.dataset.plan });
  } else {
    openModal(id);
  }
});

/* ---------- карточки преподавателей ---------- */
const TEACHERS = {
  anna: {
    name: "Анна Верещагина",
    initials: "АВ",
    style: "хатха · пранаяма",
    exp: "12 лет практики · 8 лет преподавания",
    quote: "«Тело не любит спешки. Ему нужно, чтобы его заметили».",
    bio: "Начинала с домашней практики после офисной работы, потом училась в Ришикеше и у петербургских преподавателей. Ведёт спокойные классы, где главное — не глубина позы, а честное ощущение опоры. Любит работать с новичками и теми, кто возвращается после травм.",
    tags: ["Хатха", "Пранаяма", "Новички", "Беременность"],
    tones: ["#7d5a44", "#c58f63"],
    direction: "Хатха",
    schedule: ["Пн · 08:00 — Хатха, зал «Небо»", "Ср · 19:30 — Хатха, зал «Рассвет»", "Сб · 10:00 — Пранаяма, зал «Небо»"]
  },
  mira: {
    name: "Мира Ковалёва",
    initials: "МК",
    style: "винаяса · аштанга",
    exp: "8 лет практики · 5 лет преподавания",
    quote: "«Дыхание — единственный ритм, который всегда с тобой».",
    bio: "Пришла в йогу из современного танца, поэтому её классы похожи на хореографию: плавно, музыкально и без пауз, в которых успеваешь подумать о работе. Учит двигаться из центра, а не из «надо ещё глубже».",
    tags: ["Винаяса", "Аштанга", "Средний уровень", "Утро"],
    tones: ["#6d7259", "#b0a883"],
    direction: "Винаяса",
    schedule: ["Вт · 08:00 — Винаяса, зал «Рассвет»", "Чт · 19:00 — Винаяса, зал «Небо»", "Вс · 11:00 — Аштанга-лайт, зал «Небо»"]
  },
  lev: {
    name: "Лев Соколов",
    initials: "ЛС",
    style: "аштанга · силовая",
    exp: "10 лет практики · 6 лет преподавания",
    quote: "«Сила появляется там, где заканчивается привычка напрягаться».",
    bio: "Бывший спортсмен, который нашёл в аштанге способ не травмировать себя. Ведёт сильные классы с вниманием к дыханию и суставам: никакого героизма ради героизма, только честная работа.",
    tags: ["Аштанга", "Сила", "Мужчины", "Средний уровень"],
    tones: ["#5c5f6b", "#a89a8a"],
    direction: "Винаяса",
    schedule: ["Пн · 20:00 — Аштанга, зал «Небо»", "Чт · 07:30 — Силовая винаяса, зал «Рассвет»", "Сб · 12:00 — Аштанга, зал «Небо»"]
  },
  daria: {
    name: "Дарья Левина",
    initials: "ДЛ",
    style: "инь · релаксация",
    exp: "7 лет практики · 4 года преподавания",
    quote: "«Иногда самое смелое действие — просто лечь и ничего не делать».",
    bio: "Психолог по образованию, поэтому в её инь-классах много тишины и мало указаний. Умеет так подобрать болстеры и пледы, что тело сдаётся быстрее, чем голова. Ведёт вечерние практики и йогу-нидру.",
    tags: ["Инь", "Нидра", "Вечер", "Восстановление"],
    tones: ["#7a5d63", "#c99a8d"],
    direction: "Инь-йога",
    schedule: ["Вт · 20:30 — Инь-йога, зал «Рассвет»", "Пт · 19:30 — Инь + нидра, зал «Небо»", "Вс · 18:00 — Восстановительная, зал «Рассвет»"]
  },
  timur: {
    name: "Тимур Асланов",
    initials: "ТА",
    style: "медитация · нидра",
    exp: "9 лет практики · 5 лет преподавания",
    quote: "«Внимание — как кот: приходит, когда перестаёшь звать».",
    bio: "Изучал пранаяму в традиции крипалу и много лет вёл группы осознанности для IT-команд. Объясняет медитацию без мистики и пафоса: как тренировку внимания, которую можно встроить в обычный вторник.",
    tags: ["Медитация", "Пранаяма", "Стресс", "Новички"],
    tones: ["#5f6a5a", "#c2b391"],
    direction: "Медитация",
    schedule: ["Ср · 08:30 — Пранаяма, зал «Рассвет»", "Пт · 08:00 — Медитация, зал «Небо»", "Вс · 09:00 — Нидра, зал «Рассвет»"]
  }
};

const teacherModalCta = $("#teacher-modal-cta");

$$("[data-teacher]").forEach((button) => {
  button.addEventListener("click", () => {
    const data = TEACHERS[button.dataset.teacher];
    if (!data) return;

    const avatar = $("#teacher-modal-avatar");
    avatar.textContent = data.initials;
    avatar.style.setProperty("--tone-1", data.tones[0]);
    avatar.style.setProperty("--tone-2", data.tones[1]);
    $("#teacher-modal-style").textContent = data.style;
    $("#teacher-modal-name").textContent = data.name;
    $("#teacher-modal-exp").textContent = data.exp;
    $("#teacher-modal-quote").textContent = data.quote;
    $("#teacher-modal-bio").textContent = data.bio;
    $("#teacher-modal-tags").innerHTML = data.tags.map((tag) => `<span>${tag}</span>`).join("");
    $("#teacher-modal-schedule").innerHTML =
      "<strong>ближайшие классы</strong>" + data.schedule.map((line) => `<span>${line}</span>`).join("");
    teacherModalCta.dataset.bookingDirection = data.direction;

    openModal("modal-teacher");
  });
});

/* ---------- маска и проверка телефона ---------- */
const formatPhone = (raw) => {
  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits[0] === "8") digits = `7${digits.slice(1)}`;
  if (digits[0] !== "7") digits = `7${digits}`;
  digits = digits.slice(0, 11);

  let result = "+7";
  if (digits.length > 1) result += ` (${digits.slice(1, 4)}`;
  if (digits.length >= 5) result += `) ${digits.slice(4, 7)}`;
  if (digits.length >= 8) result += `-${digits.slice(7, 9)}`;
  if (digits.length >= 10) result += `-${digits.slice(9, 11)}`;
  return result;
};

const isPhoneValid = (value) => {
  const trimmed = value.trim();
  if (trimmed.startsWith("@")) return trimmed.length >= 3;
  return trimmed.replace(/\D/g, "").length >= 10;
};

$$('input[type="tel"]').forEach((input) => {
  input.addEventListener("input", () => {
    // не мешаем, если человек вводит телеграм-ник
    if (/[a-zA-Z@]/.test(input.value)) return;
    input.value = formatPhone(input.value);
    input.closest(".field")?.classList.remove("is-invalid");
  });
});

/* ---------- отправка форм ---------- */
$$("form").forEach((form) => {
  const fields = $$('input[required]:not([type="checkbox"])', form);

  fields.forEach((input) => {
    input.addEventListener("input", () => {
      const valid = input.type === "tel" ? isPhoneValid(input.value) : input.value.trim().length >= 2;
      if (valid) input.closest(".field")?.classList.remove("is-invalid");
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let valid = true;
    let firstInvalid = null;

    fields.forEach((input) => {
      const fieldValid = input.type === "tel" ? isPhoneValid(input.value) : input.value.trim().length >= 2;
      const wrapper = input.closest(".field");
      if (wrapper) wrapper.classList.toggle("is-invalid", !fieldValid);
      if (!fieldValid) {
        valid = false;
        firstInvalid = firstInvalid || input;
      }
    });

    const consent = $('input[type="checkbox"][required]', form);
    if (consent && !consent.checked) {
      showToast("Не хватает согласия", "Поставьте галочку на обработку данных — и всё отправится.");
      consent.focus();
      return;
    }

    if (!valid) {
      firstInvalid?.focus();
      return;
    }

    const success = $(".form__success", form);
    if (success) success.hidden = false;
    showToast("Заявка принята", "Администратор напишет в течение 15 минут.");
  });
});

/* ---------- кнопка наверх ---------- */
$(".footer__up")?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
});


