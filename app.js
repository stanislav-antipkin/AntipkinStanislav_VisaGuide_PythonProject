const CONFIG_URL = "visa_sources.json";

let visaConfig = null;

// Названия типов виз
const visaTypeNames = {
    C: "C — краткосрочная виза",
    D: "D — национальная виза"
};

// Названия целей поездки, если в JSON нет собственного name
const purposeNames = {
    tourism: "Туризм",
    visiting_family: "Посещение родственников",
    business: "Деловая поездка",
    study: "Учёба",
    work: "Работа",
    family_reunification: "Воссоединение семьи"
};


// Загрузка основного JSON
async function loadVisaConfig() {
    try {
        const response = await fetch(CONFIG_URL);

        if (!response.ok) {
            throw new Error("Не удалось загрузить visa_sources.json");
        }

        visaConfig = await response.json();

        populateCountries();

    } catch (error) {
        console.error(error);
        showMessage("Не удалось загрузить список стран.");
    }
}


// Получение списка стран
function getCountries() {
    if (!visaConfig || !visaConfig.countries) {
        return {};
    }

    return visaConfig.countries;
}


// Заполнение списка стран
function populateCountries() {
    const select = document.getElementById("country-select");
    const countries = getCountries();

    select.innerHTML = '<option value="">Выберите страну</option>';

    Object.entries(countries).forEach(([code, country]) => {
        const option = document.createElement("option");

        option.value = code;
        option.textContent =
            (country.flag ? country.flag + " " : "") +
            (country.country_name || code);

        select.appendChild(option);
    });
}


// Обработка выбора страны
function handleCountryChange() {
    const countryCode = document.getElementById("country-select").value;

    resetSelect("visa-type", "Выберите тип визы");
    resetSelect("trip-purpose", "Выберите цель поездки");

    hideSection("visa-section");
    hideSection("purpose-section");
    clearContent();

    if (!countryCode) return;

    const country = getCountries()[countryCode];

    if (!country || !country.visa_types) return;

    populateVisaTypes(country.visa_types);
    showSection("visa-section");
}


// Заполнение типов виз
function populateVisaTypes(visaTypes) {
    const select = document.getElementById("visa-type");

    Object.entries(visaTypes).forEach(([code, visa]) => {
        const option = document.createElement("option");

        option.value = code;
        option.textContent = visaTypeNames[code] || `Виза ${code}`;

        select.appendChild(option);
    });
}


// Обработка выбора типа визы
function handleVisaTypeChange() {
    const countryCode = document.getElementById("country-select").value;
    const visaType = document.getElementById("visa-type").value;

    resetSelect("trip-purpose", "Выберите цель поездки");
    hideSection("purpose-section");
    clearContent();

    if (!countryCode || !visaType) return;

    const country = getCountries()[countryCode];
    const purposes = country.visa_types[visaType];

    if (!purposes) return;

    populatePurposes(purposes);
    showSection("purpose-section");
}


// Заполнение целей поездки
function populatePurposes(purposes) {
    const select = document.getElementById("trip-purpose");

    Object.entries(purposes).forEach(([code, purpose]) => {
        const option = document.createElement("option");

        option.value = code;
        option.textContent =
            purpose.name || purposeNames[code] || code;

        select.appendChild(option);
    });
}


// Обработка выбора цели поездки
async function handlePurposeChange() {
    const countryCode = document.getElementById("country-select").value;
    const visaType = document.getElementById("visa-type").value;
    const purposeCode = document.getElementById("trip-purpose").value;

    clearContent();

    if (!countryCode || !visaType || !purposeCode) return;

    const country = getCountries()[countryCode];
    const purpose = country.visa_types[visaType][purposeCode];

    const container = document.getElementById("visa-content");

    const heading = document.createElement("h2");
    heading.textContent =
        `Документы: ${country.country_name || countryCode}`;

    container.appendChild(heading);

    // Испанский туристический чек-лист
    if (
        countryCode === "Spain" &&
        visaType === "C" &&
        purposeCode === "tourism"
    ) {
        await loadSpainTourismDocuments(container);
        return;
    }

    // Отображение источников требований
    if (purpose.sources && purpose.sources.length > 0) {
        renderSources(purpose.sources, container);
    } else {
        const message = document.createElement("p");
        message.textContent =
            "Источники документов пока не добавлены.";

        container.appendChild(message);
    }

    // Ссылки на основные страницы визового центра
    if (purpose.bls_url || purpose.consulate_url) {
        renderOfficialLinks(purpose, container);
    }
}


// Отображение ссылок на источники
function renderSources(sources, container) {
    const list = document.createElement("ul");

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


// Отображение основных официальных ссылок
function renderOfficialLinks(purpose, container) {
    const heading = document.createElement("h3");
    heading.textContent = "Официальные источники";

    container.appendChild(heading);

    if (purpose.bls_url) {
        addLink(container, "Визовый центр", purpose.bls_url);
    }

    if (purpose.consulate_url) {
        addLink(container, "Консульство", purpose.consulate_url);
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


// Загрузка прежнего испанского чек-листа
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

        const allText = data.pages.join("\n\n");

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
            description.style.whiteSpace = "pre-wrap";

            card.appendChild(title);
            card.appendChild(description);

            container.appendChild(card);
        });

        if (data.source) {
            addLink(container, "Источник документов", data.source);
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


// Вспомогательные функции интерфейса
function resetSelect(id, placeholder) {
    const select = document.getElementById(id);
    select.innerHTML = "";

    const option = document.createElement("option");
    option.value = "";
    option.textContent = placeholder;

    select.appendChild(option);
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


// Запуск приложения
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("country-select")
        .addEventListener("change", handleCountryChange);

    document.getElementById("visa-type")
        .addEventListener("change", handleVisaTypeChange);

    document.getElementById("trip-purpose")
        .addEventListener("change", handlePurposeChange);

    loadVisaConfig();
});
