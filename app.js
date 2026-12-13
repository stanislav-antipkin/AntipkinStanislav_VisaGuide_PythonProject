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

async function loadTourismDocuments() {
    const container = document.getElementById("tourism-documents");

    if (!container) {
        return;
    }

    container.textContent = "Загружаем требования...";

    try {
        const response = await fetch("tourism_documents.json");

        if (!response.ok) {
            throw new Error("Не удалось загрузить JSON");
        }

        const data = await response.json();

        container.innerHTML = "";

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

            const description = document.createElement("p");
            description.textContent = itemText;
            description.style.whiteSpace = "pre-wrap";
            description.style.lineHeight = "1.7";

            card.appendChild(title);
            card.appendChild(description);
            container.appendChild(card);
        });

        const source = document.createElement("p");
        source.textContent = "Источник: официальный документ BLS Spain.";
        container.appendChild(source);

        if (data.checked_at) {
            const checked = document.createElement("p");
            checked.textContent = "Дата проверки: " + data.checked_at;
            container.appendChild(checked);
        }

        if (data.source) {
            const link = document.createElement("a");
            link.href = data.source;
            link.textContent = "Открыть оригинал документа";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            container.appendChild(link);
        }

    } catch (error) {
        container.textContent =
            "Не удалось загрузить документы. Попробуйте позже.";

        console.error(error);
    }
}

// Загружаем туристические документы только на странице Испании.
document.addEventListener("DOMContentLoaded", () => {
    if (window.location.pathname.endsWith("/spain.html")) {
        loadTourismDocuments();
    }
});
