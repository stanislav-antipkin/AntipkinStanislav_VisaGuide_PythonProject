
const CONFIG_URL = "visa_sources.json";
const CACHE_URL = "requirements_cache.json";

let visaConfig = null;
let requirementsCache = null;

let selectedCountry = null;
let selectedVisaType = null;
let selectedPurpose = null;

const visaTypeNames = {
    C: "C — краткосрочная",
    D: "D — национальная"
};

const purposeNames = {
    tourism: "Туризм",
    visiting_family: "Посещение родственников",
    business: "Деловая поездка",
    study: "Учёба",
    work: "Работа",
    family_reunification: "Воссоединение семьи"
};


// Загрузка конфигурации и кэша
async function loadApplication() {
    try {
        const response = await fetch(CONFIG_URL);

        if (!response.ok) {
            throw new Error("Не удалось загрузить visa_sources.json");
        }

        visaConfig = await response.json();

        // Кэш может быть добавлен отдельным этапом.
        try {
            const cacheResponse = await fetch(CACHE_URL);

            if (cacheResponse.ok) {
                requirementsCache = await cacheResponse.json();
            }
        } catch (error) {
            console.warn("Кэш требований пока недоступен:", error);
        }

        renderCountries();

    } catch (error) {
        console.error(error);
        showMessage("Не удалось загрузить конфигурацию стран.");
    }
}


// Получение списка стран
function getCountries() {
    return visaConfig?.countries || {};
}


// Создание кнопки
function createButton(text, onClick) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", onClick);

    return button;
}


// Отображение стран
function renderCountries() {
    const container = document.getElementById("country-buttons");
    container.innerHTML = "";

    Object.entries(getCountries()).forEach(([code, country]) => {
        const name = country.country_name || code;
        const flag = country.flag ? country.flag + " " : "";

        const button = createButton(
            flag + name,
            () => selectCountry(code)
        );

        container.appendChild(button);
    });
}


// Выбор страны
function selectCountry(code) {
    selectedCountry = code;
    selectedVisaType = null;
    selectedPurpose = null;

    clearContent();

    hideSection("purpose-section");
    hideSection("visa-section");

    const country = getCountries()[code];

    if (!country || !country.visa_types) {
        showMessage("Для этой страны пока не добавлены типы виз.");
        return;
    }

    renderVisaTypes(country.visa_types);
    showSection("visa-section");

    markSelected("country-buttons", code);
}


// Отображение типов виз
function renderVisaTypes(visaTypes) {
    const container = document.getElementById("visa-buttons");
    container.innerHTML = "";

    Object.keys(visaTypes).forEach(code => {
        const button = createButton(
            visaTypeNames[code] || `Виза ${code}`,
            () => selectVisaType(code)
        );

        button.dataset.value = code;
        container.appendChild(button);
    });
}


// Выбор типа визы
function selectVisaType(code) {
    selectedVisaType = code;
    selectedPurpose = null;

    clearContent();
    hideSection("purpose-section");

    const country = getCountries()[selectedCountry];
    const purposes = country.visa_types[code];

    renderPurposes(purposes);
    showSection("purpose-section");

    markSelected("visa-buttons", code);
}


// Отображение целей поездки
function renderPurposes(purposes) {
    const container = document.getElementById("purpose-buttons");
    container.innerHTML = "";

    Object.entries(purposes).forEach(([code, purpose]) => {
        const name =
            purpose.name ||
            purposeNames[code] ||
            code;

        const button = createButton(
            name,
            () => selectPurpose(code)
        );

        button.dataset.value = code;
        container.appendChild(button);
    });
}


// Выбор цели поездки
async function selectPurpose(code) {
    selectedPurpose = code;

    markSelected("purpose-buttons", code);

    const country = getCountries()[selectedCountry];
    const purpose =
        country.visa_types[selectedVisaType][selectedPurpose];

    await renderDocuments(country, purpose);
}


// Основная функция отображения документов
async function renderDocuments(country, purpose) {
    const container = document.getElementById("visa-content");
    container.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent =
        `Документы: ${country.country_name || selectedCountry}`;

    container.appendChild(heading);

    const cachedData = getCachedRequirements();

    // Если есть извлечённые требования, показываем их.
    if (cachedData) {
        renderCachedDocuments(cachedData, container);
        return;
    }

    // Сохраняем старую загрузку испанского туристического PDF.
    if (
        selectedCountry === "Spain" &&
        selectedVisaType === "C" &&
        selectedPurpose === "tourism"
    ) {
        await loadSpainTourismDocuments(container);
        return;
    }

    // Если кэш ещё не создан, показываем источники.
    renderSourceFallback(purpose, container);
}


// Получение кэшированных требований
function getCachedRequirements() {
    if (!requirementsCache) return null;

    return requirementsCache
        ?.countries?.[selectedCountry]
        ?.[selectedVisaType]
        ?.[selectedPurpose] || null;
}


// Отображение общего списка и подробных требований
function renderCachedDocuments(data, container) {
    if (data.intro) {
        const intro = document.createElement("p");
        intro.textContent = data.intro;
        container.appendChild(intro);
    }

    if (!Array.isArray(data.documents)) {
        showMessage("В кэше пока нет списка документов.");
        return;
    }

    data.documents.forEach((documentData, index) => {
        const card = document.createElement("section");

        const heading = document.createElement("h3");
        heading.textContent =
            documentData.title || `Документ ${index + 1}`;

        card.appendChild(heading);

        if (documentData.description) {
            const description = document.createElement("p");
            description.textContent = documentData.description;
            card.appendChild(description);
        }

        if (documentData.url) {
            addLink(card, "Подробнее на сайте источника", documentData.url);
        }

        // Подробности с индивидуальной страницы документа.
        if (Array.isArray(documentData.details)) {
            documentData.details.forEach(detail => {
                if (detail.type === "table") {
                    renderTable(detail.rows, card);
                } else if (detail.text) {
                    const paragraph = document.createElement("p");
                    paragraph.textContent = detail.text;
                    card.appendChild(paragraph);
                }
            });
        }

        container.appendChild(card);
    });

    if (data.source) {
        addLink(container, "Открыть основной источник", data.source);
    }
}


// Отображение таблиц
function renderTable(rows, container) {
    if (!Array.isArray(rows) || rows.length === 0) return;

    const table = document.createElement("table");
    table.border = "1";
    table.cellPadding = "8";

    rows.forEach((row, index) => {
        const tr = document.createElement("tr");

        row.forEach(value => {
            const cell = document.createElement(index === 0 ? "th" : "td");
            cell.textContent = value;
            tr.appendChild(cell);
        });

        table.appendChild(tr);
    });

    container.appendChild(table);
}


// Резервное отображение ссылок из visa_sources.json
function renderSourceFallback(purpose, container) {
    const sources = purpose.sources;

    if (Array.isArray(sources) && sources.length > 0) {
        const list = document.createElement("ol");

        sources.forEach(source => {
            if (!source.url) return;

            const item = document.createElement("li");
            const link = document.createElement("a");

            link.href = source.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = source.title || source.role || "Источник";

            item.appendChild(link);
            list.appendChild(item);
        });

        container.appendChild(list);
    }

    if (purpose.main_checklist) {
        const source = typeof purpose.main_checklist === "string"
            ? purpose.main_checklist
            : purpose.main_checklist.url;

        if (source) {
            addLink(container, "Основной список документов", source);
        }
    }

    if (purpose.bls_url) {
        addLink(container, "Визовый центр", purpose.bls_url);
    }

    if (purpose.consulate_url) {
        addLink(container, "Консульство", purpose.consulate_url);
    }

    if (
        !sources?.length &&
        !purpose.main_checklist &&
        !purpose.bls_url &&
        !purpose.consulate_url
    ) {
        showMessage("Источники документов пока не добавлены.");
    }
}


// Загрузка испанского туристического PDF-кэша
async function loadSpainTourismDocuments(container) {
    try {
        const response = await fetch("tourism_documents.json");

        if (!response.ok) {
            throw new Error("Не удалось загрузить tourism_documents.json");
        }

        const data = await response.json();

        const documentTitles = [
            "Анкета",
            "Фотографии",
            "Заграничный паспорт",
            "Копии заграничного паспорта",
            "Другие заграничные паспорта",
            "Внутренний паспорт",
            "Свидетельство о рождении",
            "Подтверждение проживания",
            "Медицинская страховка",
            "Билеты и маршрут поездки",
            "Экономические гарантии",
            "Сведения о трудовой деятельности",
            "Финансовые гарантии",
            "Документы иностранных граждан",
            "Согласие на выезд несовершеннолетних"
        ];

        const allText = Array.isArray(data.pages)
            ? data.pages.join("\n\n")
            : "";

        const matches = [
            ...allText.matchAll(/(?:^|\s)(\d{1,2})\.\s*/g)
        ];

        matches.forEach((match, index) => {
            const start = match.index + match[0].length;
            const end = matches[index + 1]
                ? matches[index + 1].index
                : allText.length;

            const itemText = allText.slice(start, end).trim();
            const number = Number(match[1]);

            if (number < 1 || number > documentTitles.length) return;

            const card = document.createElement("section");

            const title = document.createElement("h3");
            title.textContent = documentTitles[number - 1];

            const description = document.createElement("p");
            description.textContent = itemText;

            card.appendChild(title);
            card.appendChild(description);
            container.appendChild(card);
        });

        if (data.source) {
            addLink(container, "Источник документов BLS", data.source);
        }

        if (data.checked_at) {
            const date = document.createElement("p");
            date.textContent = `Дата проверки: ${data.checked_at}`;
            container.appendChild(date);
        }

    } catch (error) {
        console.error(error);
        showMessage("Не удалось загрузить испанский список документов.");
    }
}


// Создание ссылки
function addLink(container, title, url) {
    const paragraph = document.createElement("p");
    const link = document.createElement("a");

    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = title;

    paragraph.appendChild(link);
    container.appendChild(paragraph);
}


// Выделение выбранной кнопки
function markSelected(containerId, value) {
    const buttons = document.querySelectorAll(
        `#${containerId} button`
    );

    buttons.forEach(button => {
        button.style.fontWeight =
            button.dataset.value === value ? "bold" : "normal";

        button.setAttribute(
            "aria-pressed",
            button.dataset.value === value ? "true" : "false"
        );
    });
}


// Управление секциями
function showSection(id) {
    document.getElementById(id).hidden = false;
}

function hideSection(id) {
    document.getElementById(id).hidden = true;
}

function clearContent() {
    document.getElementById("visa-content").innerHTML = "";
}

function showMessage(message) {
    const container = document.getElementById("visa-content");
    container.textContent = message;
}


// Запуск
document.addEventListener("DOMContentLoaded", loadApplication);
