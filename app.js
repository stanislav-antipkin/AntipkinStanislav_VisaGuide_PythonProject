const CONFIG_URL = "visa_sources.json";
const CACHE_URL = "requirements_cache.json";

let visaConfig = null;
let requirementsCache = null;

let selectedCountry = null;
let selectedVisaType = null;
let selectedPurpose = null;

const visaTypeNames = {
    C: "C — краткосрочная виза",
    D: "D — национальная виза"
};

const purposeNames = {
    tourism: "Туризм",
    visiting_family: "Посещение родственников",
    business: "Деловая поездка",
    study: "Учёба",
    work: "Работа",
    family_reunification: "Воссоединение семьи"
};

async function loadApplication() {
    const container = document.getElementById("visa-content");

    try {
        const configResponse = await fetch(
            "visa_sources.json?v=" + Date.now()
        );

        if (!configResponse.ok) {
            throw new Error(
                "visa_sources.json: HTTP " + configResponse.status
            );
        }

        visaConfig = await configResponse.json();

        const cacheResponse = await fetch(
            "requirements_cache.json?v=" + Date.now()
        );

        if (!cacheResponse.ok) {
            throw new Error(
                "requirements_cache.json: HTTP " +
                cacheResponse.status
            );
        }

        requirementsCache = await cacheResponse.json();

        console.log("Конфигурация загружена:", visaConfig);
        console.log("Кэш загружен:", requirementsCache);

        renderCountries();

    } catch (error) {
        console.error("Ошибка загрузки:", error);

        if (container) {
            container.textContent =
                "Ошибка загрузки данных: " + error.message;
        }
    }
}

function getCountries() {
    return visaConfig?.countries || {};
}

// ДОБАВЛЕНА ФУНКЦИЯ ПОЛУЧЕНИЯ ДАННЫХ ИЗ КЭША
function getCachedRequirements() {
    return requirementsCache
        ?.countries
        ?.[selectedCountry]
        ?.[selectedVisaType]
        ?.[selectedPurpose] || null;
}

function createButton(text, value, onClick) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = text;
    button.dataset.value = value;
    button.style.padding = "16px 26px";
    button.style.fontSize = "18px";
    button.style.minHeight = "58px";
    button.style.minWidth = "150px";
    button.style.margin = "7px";
    button.style.borderRadius = "10px";
    button.style.border = "2px solid #777";
    button.style.cursor = "pointer";
    button.style.backgroundColor = "#f3f5f8";

    button.addEventListener("click", onClick);

    return button;
}

function renderCountries() {
    const container = document.getElementById("country-buttons");

    container.innerHTML = "";

    Object.entries(getCountries()).forEach(([code, country]) => {
        const name = country.country_name || code;
        const flag = country.flag ? country.flag + " " : "";

        const button = createButton(
            flag + name,
            code,
            () => selectCountry(code)
        );

        container.appendChild(button);
    });
}


function selectCountry(code) {
    selectedCountry = code;
    selectedVisaType = null;
    selectedPurpose = null;

    clearContent();

    hideSection("visa-section");
    hideSection("purpose-section");

    const country = getCountries()[code];

    if (!country || !country.visa_types) {
        showMessage("Для этой страны пока не добавлены типы виз.");
        return;
    }

    renderVisaTypes(country.visa_types);

    showSection("visa-section");

    markSelected("country-buttons", code);
}

function renderVisaTypes(visaTypes) {
    const container = document.getElementById("visa-buttons");

    container.innerHTML = "";

    Object.keys(visaTypes).forEach(code => {
        const button = createButton(
            visaTypeNames[code] || `Виза ${code}`,
            code,
            () => selectVisaType(code)
        );

        container.appendChild(button);
    });
}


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
            code,
            () => selectPurpose(code)
        );

        container.appendChild(button);
    });

    if (Object.keys(purposes).length === 0) {
        showMessage("Для этого типа визы цели поездки не добавлены.");
    }
}


async function selectPurpose(code) {
    selectedPurpose = code;

    markSelected("purpose-buttons", code);

    const country = getCountries()[selectedCountry];

    const purpose =
        country.visa_types[selectedVisaType][selectedPurpose];

    await renderDocuments(country, purpose);
}

async function renderDocuments(country, purpose) {
    const container = document.getElementById("visa-content");

    container.innerHTML = "";

    const heading = document.createElement("h2");

    heading.textContent =
        `Документы: ${country.country_name || selectedCountry}`;

    container.appendChild(heading);

    const purposeHeading = document.createElement("h3");

    purposeHeading.textContent =
        purpose.name ||
        purposeNames[selectedPurpose] ||
        selectedPurpose;

    container.appendChild(purposeHeading);

    // Сначала проверяем общий кэш.
    const cachedData = getCachedRequirements();

    if (cachedData) {
        renderCachedDocuments(cachedData, container);
        return;
    }

    // Если кэша пока нет, показываем все источники
    // выбранной цели из visa_sources.json.
    renderSourceLinks(purpose, container);

    const notice = document.createElement("p");

    notice.textContent =
        "Подробные тексты документов пока не загружены в кэш. " +
        "Ниже доступны исходные страницы источников.";

    container.appendChild(notice);
}


function renderCachedDocuments(data, container) {
    const documents = Array.isArray(data?.documents)
        ? data.documents
        : [];

    if (documents.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "Список документов пока не удалось получить автоматически. Откройте официальный источник для уточнения требований.";

        container.appendChild(message);

        if (data?.source) {
            addLink(
                container,
                "Открыть официальный источник",
                data.source
            );
        }

        return;
    }

    const list = document.createElement("div");
    list.className = "requirements-list";

    documents.forEach((doc, index) => {
        if (!doc || typeof doc !== "object") return;

        const card = document.createElement("article");
        card.className = "requirement-card";

        const heading = document.createElement("h3");
        heading.textContent =
            doc.title || `Документ ${index + 1}`;

        card.appendChild(heading);

        if (doc.description) {
            const description = document.createElement("p");
            description.className = "document-description";
            description.textContent = doc.description;
            card.appendChild(description);
        }

        if (Array.isArray(doc.details)) {
            doc.details.forEach(item => {
                if (!item) return;

                if (item.type === "heading") {
                    const subheading =
                        document.createElement("h4");

                    subheading.textContent = item.text || "";
                    card.appendChild(subheading);
                }

                else if (item.type === "text") {
                    const text = item.text || "";
                
                    const lines = text.split(/\n+/);
                
                    lines.forEach(line => {
                        const cleaned = line.trim();
                
                        if (!cleaned) return;
                
                        // Отдельные заголовки разделов
                        if (
                            cleaned === cleaned.toUpperCase() &&
                            cleaned.length < 100 &&
                            /[А-ЯЁ]/.test(cleaned) &&
                            !/^\d+[\.)]/.test(cleaned)
                        ) {
                            const subheading = document.createElement("h4");
                            subheading.textContent = cleaned;
                            card.appendChild(subheading);
                        } else {
                            const paragraph = document.createElement("p");
                            paragraph.textContent = cleaned;
                            card.appendChild(paragraph);
                        }
                    });
                }

                else if (item.type === "table") {
                    renderTable(item.rows, card);
                }
            });
        }

        const url = doc.url || doc.source || "";

        if (url) {
            const link = document.createElement("a");

            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Открыть документ или источник";

            card.appendChild(link);
        }

        list.appendChild(card);
    });

    container.appendChild(list);

    if (data?.source) {
        addLink(
            container,
            "Открыть официальный источник",
            data.source
        );
    }
}

function renderSourceLinks(purpose, container) {
    const sources = purpose.sources || [];

    if (sources.length > 0) {
        const heading = document.createElement("h3");
        heading.textContent = "Источники документов";

        container.appendChild(heading);

        const list = document.createElement("ol");

        sources.forEach(source => {
            if (!source.url) return;

            const item = document.createElement("li");

            const link = document.createElement("a");

            link.href = source.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            link.textContent =
                source.title || source.role || "Источник";

            item.appendChild(link);
            list.appendChild(item);
        });

        container.appendChild(list);
    }

    if (purpose.bls_url || purpose.consulate_url) {
        const heading = document.createElement("h3");

        heading.textContent = "Официальные источники";

        container.appendChild(heading);

        if (purpose.bls_url) {
            addLink(
                container,
                "Визовый центр BLS",
                purpose.bls_url
            );
        }

        if (purpose.consulate_url) {
            addLink(
                container,
                "Консульство Испании",
                purpose.consulate_url
            );
        }
    }

    if (
        sources.length === 0 &&
        !purpose.bls_url &&
        !purpose.consulate_url
    ) {
        const message = document.createElement("p");

        message.textContent = "Источники пока не добавлены.";

        container.appendChild(message);
    }
}


function renderTable(rows, container) {
    if (!Array.isArray(rows) || rows.length === 0) return;

    const table = document.createElement("table");

    table.border = "1";
    table.cellPadding = "8";
    table.style.borderCollapse = "collapse";
    table.style.margin = "15px 0";
    table.style.width = "100%";

    rows.forEach((row, index) => {
        if (!Array.isArray(row)) return;

        const tr = document.createElement("tr");

        row.forEach(value => {
            const cell = document.createElement(
                index === 0 ? "th" : "td"
            );

            cell.textContent = String(value ?? "");
            tr.appendChild(cell);
        });

        table.appendChild(tr);
    });

    if (table.rows.length > 0) {
        container.appendChild(table);
    }
}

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

function markSelected(containerId, value) {
    const buttons = document.querySelectorAll(
        `#${containerId} button`
    );

    buttons.forEach(button => {
        const selected = button.dataset.value === value;

        button.style.backgroundColor =
            selected ? "#dce9ff" : "#f3f5f8";

        button.style.borderColor =
            selected ? "#245bb5" : "#777";

        button.style.fontWeight =
            selected ? "bold" : "normal";

        button.setAttribute(
            "aria-pressed",
            selected ? "true" : "false"
        );
    });
}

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

document.addEventListener("DOMContentLoaded", loadApplication);
