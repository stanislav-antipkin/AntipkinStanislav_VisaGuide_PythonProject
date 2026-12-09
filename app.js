const main = document.querySelector("main");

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

function clearMain() {
    main.innerHTML = "";
}

function createButton(text, action) {
    const button = document.createElement("button");
    button.textContent = text;
    button.style.display = "block";
    button.style.width = "100%";
    button.style.padding = "14px";
    button.style.margin = "10px 0";
    button.style.cursor = "pointer";
    button.style.textAlign = "left";
    button.style.fontSize = "16px";
    button.addEventListener("click", action);
    main.appendChild(button);
}

function showCountries() {
    clearMain();

    const heading = document.createElement("h2");
    heading.textContent = "🇪🇸 Испания";
    main.appendChild(heading);

    const description = document.createElement("p");
    description.textContent = "Выбери срок визы:";
    main.appendChild(description);

    createButton("Краткосрочная виза C", showShortVisas);
    createButton("Долгосрочная виза D", showLongVisas);
}

function showShortVisas() {
    clearMain();

    const heading = document.createElement("h2");
    heading.textContent = "Краткосрочная виза C";
    main.appendChild(heading);

    createButton("Туристическая поездка", loadTourismDocuments);
    createButton("Посещение родственников и друзей", showUnavailable);
    createButton("Деловая поездка с приглашением от организации", showUnavailable);

    createButton("← Назад", showCountries);
}

function showLongVisas() {
    clearMain();

    const heading = document.createElement("h2");
    heading.textContent = "Долгосрочная виза D";
    main.appendChild(heading);

    createButton("Учёба", showUnavailable);
    createButton("Работа", showUnavailable);
    createButton("Воссоединение семьи", showUnavailable);

    createButton("← Назад", showCountries);
}

function showUnavailable() {
    clearMain();

    const message = document.createElement("p");
    message.textContent =
        "Информация для этой категории пока готовится.";
    main.appendChild(message);

    createButton("← Назад к категориям", showCountries);
}

async function loadTourismDocuments() {
    clearMain();

    const heading = document.createElement("h2");
    heading.textContent = "🇪🇸 Испания — туристическая поездка";
    main.appendChild(heading);

    const loading = document.createElement("p");
    loading.textContent = "Загружаем требования...";
    main.appendChild(loading);

    try {
        const response = await fetch("tourism_documents.json");

        if (!response.ok) {
            throw new Error("Не удалось загрузить JSON");
        }

        const data = await response.json();

        clearMain();
        main.appendChild(heading);

        const intro = document.createElement("p");
        intro.textContent = "Список документов для туристической визы C";
        main.appendChild(intro);

        const allText = data.pages.join("\n\n");

        const matches = [...allText.matchAll(/(?:^|\s)(\d{1,2})\.\s*/g)];

        matches.forEach((match, index) => {
            const start = match.index + match[0].length;
            const end = matches[index + 1]
                ? matches[index + 1].index
                : allText.length;

            const itemText = allText.slice(start, end).trim();
            const number = Number(match[1]);

            if (number < 1 || number > documentTitles.length) {
                return;
            }

            const card = document.createElement("section");
            card.style.padding = "14px";
            card.style.margin = "14px 0";
            card.style.border = "1px solid #ddd";
            card.style.borderRadius = "8px";

            const title = document.createElement("h3");
            title.textContent = documentTitles[number - 1];
            title.style.marginTop = "0";

            const description = document.createElement("p");
            description.textContent = itemText;
            description.style.whiteSpace = "pre-wrap";
            description.style.lineHeight = "1.7";
            description.style.marginBottom = "0";

            card.appendChild(title);
            card.appendChild(description);
            main.appendChild(card);
        });

        const source = document.createElement("p");
        source.textContent = "Источник: официальный документ BLS Spain.";
        main.appendChild(source);

        if (data.checked_at) {
            const checked = document.createElement("p");
            checked.textContent = "Дата проверки: " + data.checked_at;
            main.appendChild(checked);
        }

        if (data.source) {
            const link = document.createElement("a");
            link.href = data.source;
            link.textContent = "Открыть оригинал документа";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            main.appendChild(link);
        }

        createButton("← Назад к категориям виз", showShortVisas);

    } catch (error) {
        clearMain();

        const message = document.createElement("p");
        message.textContent = "Не удалось загрузить документы.";
        main.appendChild(message);

        console.error(error);
    }
}

showCountries();
