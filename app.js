async function loadTourismDocuments() {
    const container = document.getElementById("tourism-documents");

    try {
        const response = await fetch("tourism_documents.json");

        if (!response.ok) {
            throw new Error("Не удалось загрузить файл");
        }

        const data = await response.json();

        container.innerHTML = "";

        const heading = document.createElement("h4");
        heading.textContent = "Список документов для туристической визы C";
        container.appendChild(heading);

        data.pages.forEach((page, index) => {
            const pageHeading = document.createElement("h4");
            pageHeading.textContent = `Страница ${index + 1}`;
            container.appendChild(pageHeading);

            const text = document.createElement("pre");
            text.textContent = page;
            text.style.whiteSpace = "pre-wrap";
            container.appendChild(text);
        });

        const source = document.createElement("p");
        source.textContent = "Источник: официальный PDF BLS Spain";
        container.appendChild(source);

    } catch (error) {
        container.textContent = "Не удалось загрузить список документов.";
        console.error(error);
    }
}

loadTourismDocuments();
