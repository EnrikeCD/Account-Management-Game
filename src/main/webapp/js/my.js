console.log("App started");

// =================== Variables globales ===================
let currentPage = 1;
let pageSize = 5;

// =================== Utilidad ===================
// Validar datos antes de enviar
function validatePlayer(player, isUpdate = false) {
    if (!isUpdate && (!player.name || player.name.length > 12)) {
        alert("Name is required and must be ≤ 12 characters");
        return false;
    }
    if (player.title && player.title.length > 30) {
        alert("Title must be ≤ 30 characters");
        return false;
    }
    if (isNaN(player.level) || player.level < 0 || player.level > 100) {
        alert("Level must be between 0 and 100");
        return false;
    }
    const minDate = new Date("2000-01-01").getTime();
    const maxDate = new Date("3000-12-31").getTime();
    if (player.birthday < minDate || player.birthday > maxDate) {
        alert("Birthday must be between 2000 and 3000");
        return false;
    }
    return true;
}

// =================== Cargar jugadores con paginación ===================
function fetchPlayers(pageNumber = 1, pageSizeParam = 5) {
    fetch(`/rest/players?pageNumber=${pageNumber - 1}&pageSize=${pageSizeParam}`)
        .then(response => response.json())
        .then(players => {
            const table = document.getElementById("playersTable");
            // Limpiar tabla y reinsertar encabezados
            table.innerHTML = `
                <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Title</th>
                    <th>Race</th>
                    <th>Profession</th>
                    <th>Level</th>
                    <th>Birthday</th>
                    <th>Banned</th>
                    <th>Edit</th>
                    <th>Delete</th>
                </tr>
            `;

            players.forEach((player, index) => {
                const row = table.insertRow();
                row.dataset.id = player.id; // guardamos el id en la fila
                row.insertCell(0).innerText = (pageNumber - 1) * pageSizeParam + (index + 1);
                row.insertCell(1).innerText = player.name;
                row.insertCell(2).innerText = player.title;
                row.insertCell(3).innerText = player.race;
                row.insertCell(4).innerText = player.profession;
                row.insertCell(5).innerText = player.level;
                row.insertCell(6).innerText = new Date(player.birthday).toLocaleDateString();
                row.insertCell(7).innerText = player.banned ? "True" : "False";

                // Botón Editar
                const editCell = row.insertCell(8);
                const editImg = document.createElement("img");
                editImg.src = "img/edit.png";
                editImg.style.cursor = "pointer";
                editImg.onclick = () => editPlayer(player.id);
                editCell.appendChild(editImg);

                // Botón Eliminar
                const deleteCell = row.insertCell(9);
                const deleteImg = document.createElement("img");
                deleteImg.src = "img/delete.png";
                deleteImg.style.cursor = "pointer";
                deleteImg.onclick = () => deletePlayer(player.id, pageNumber, pageSizeParam);
                deleteCell.appendChild(deleteImg);
            });

            currentPage = pageNumber;
        })
        .catch(error => console.error("Error loading players:", error));
}

// =================== Paginación ===================
function renderPagination(totalPages) {
    const paginationDiv = document.getElementById("pagination");
    paginationDiv.innerHTML = "";

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement("button");
        btn.innerText = i;
        btn.onclick = () => fetchPlayers(i, pageSize);
        if (i === currentPage) {
            btn.style.fontWeight = "bold";
            btn.style.background = "#ddd";
        }
        paginationDiv.appendChild(btn);
    }
    if(i === currentPage){
        btn.classList.add("active-page");
    }
}

function loadPagination(pageSize) {
    fetch("/rest/players/count")
        .then(res => res.json())
        .then(totalPlayers => {
            const totalPages = Math.ceil(totalPlayers / pageSize);
            renderPagination(totalPages);
        });
}

// =================== Crear nuevo jugador ===================
document.getElementById("createPlayerForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const player = {
        name: document.getElementById("nameInput").value.trim(),
        title: document.getElementById("titleInput").value.trim(),
        race: document.getElementById("raceInput").value,
        profession: document.getElementById("professionInput").value,
        level: parseInt(document.getElementById("levelInput").value, 10),
        birthday: new Date(document.getElementById("birthdayInput").value).getTime(),
        banned: document.getElementById("bannedInput").value === "true"
    };

    if (!validatePlayer(player, false)) return;

    fetch("/rest/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(player)
    })
        .then(res => {
            if (!res.ok) {
                return res.text().then(msg => {
                    console.error("Server response:", msg);
                    throw new Error("Error creating player: " + res.status + " → " + msg);
                });
            }
            return res.json();
        })
        .then(data => {
            console.log("Player created:", data);
            document.getElementById("createPlayerForm").reset();
            fetchPlayers(currentPage, pageSize);
            loadPagination(pageSize);
        })
        .catch(error => alert(error.message));
});

// =================== Eliminar jugador ===================
function deletePlayer(id, pageNumber, pageSize) {
    if (!confirm("Confirm that you want to delete this account")) return;

    fetch(`/rest/players/${id}`, { method: "DELETE" })
        .then(res => {
            if (res.ok) {
                alert("Player successfully deleted");
                fetchPlayers(pageNumber, pageSize);
                loadPagination(pageSize);
            } else {
                alert("Error: Failed to delete player");
            }
        })
        .catch(error => console.error("Error on DELETE:", error));
}

// =================== Editar jugador ===================
function editPlayer(id) {
    const row = document.querySelector(`#playersTable tr[data-id='${id}']`);
    if (!row) return;

    // Cambiar icono Editar por Guardar
    const editImg = row.cells[8].querySelector("img");
    editImg.src = "img/save.png";
    editImg.onclick = () => savePlayer(id, row);

    // Hacer celdas editables
    for (let i of [1, 2, 3, 4, 5, 7]) {
        const cell = row.cells[i];
        const oldValue = cell.innerText;

        if (i === 7) {
            const select = document.createElement("select");
            ["true", "false"].forEach(val => {
                const opt = document.createElement("option");
                opt.value = val;
                opt.text = val;
                if (oldValue.toLowerCase() === val) opt.selected = true;
                select.appendChild(opt);
            });
            cell.innerText = "";
            cell.appendChild(select);
        } else {
            const input = document.createElement("input");
            input.value = oldValue;
            input.style.width = "100%";
            cell.innerText = "";
            cell.appendChild(input);
        }
    }

    // Ocultar botón eliminar
    row.cells[9].querySelector("img").style.display = "none";
}

function savePlayer(id, row) {
    const updatedPlayer = {
        id: id,
        name: row.cells[1].querySelector("input").value,
        title: row.cells[2].querySelector("input").value,
        race: row.cells[3].querySelector("input").value,
        profession: row.cells[4].querySelector("input").value,
        level: parseInt(row.cells[5].querySelector("input").value),
        birthday: new Date(row.cells[6].innerText).getTime(), // mantenemos fecha original
        banned: row.cells[7].querySelector("select").value === "true"
    };

    if (!validatePlayer(updatedPlayer, true)) return;

    fetch(`/rest/players/${id}`, {
        method: "POST", // 👈 update usa POST en este backend
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPlayer)
    })
        .then(res => {
            if (res.ok) {
                alert("Player updated successfully");
                fetchPlayers(currentPage, pageSize);
                loadPagination(pageSize);
            } else {
                return res.text().then(msg => {
                    console.error("Server response:", msg);
                    alert("Error updating player: " + msg);
                });
            }
        })
        .catch(error => console.error("Error in POST:", error));
}

// =================== Inicialización ===================
function loadPlayers() {
    fetchPlayers(currentPage, pageSize);
    loadPagination(pageSize);
}

document.getElementById("pageSizeSelect").addEventListener("change", function () {
    pageSize = parseInt(this.value);
    fetchPlayers(1, pageSize);
    loadPagination(pageSize);
});

window.onload = loadPlayers;
