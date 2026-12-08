// =========================================================
// CREW LIST APP + WEBSITE-ONLY USERNAME LOGIN
// =========================================================

const SUPABASE_URL = "https://sowppuoliusghxjfgbyp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_2KhjlXnIVP30dNUrsIVhCg_Hal6Aiw0";
const SESSION_STORAGE_KEY = "crewweb_session";
const SUPABASE_API = SUPABASE_URL + "/functions/v1/get-crewlist";

let flights = [];
let activeAuthUserId = null;
let crewWebSession = null;

const excelFile = document.getElementById("excelFile");
const fileName = document.getElementById("fileName");
const statusBox = document.getElementById("status");
const departureInput = document.getElementById("departureFlight");
const arrivalInput = document.getElementById("arrivalFlight");
const checkBtn = document.getElementById("checkBtn");
const memberIdInput = document.getElementById("memberEmployeeId");
const memberCheckBtn = document.getElementById("memberCheckBtn");
const resultBox = document.getElementById("result");
const hanPairBtn = document.getElementById("hanPairBtn");
const baseSelect = document.getElementById("baseSelect");
const loginScreen = document.getElementById("loginScreen");
const loginForm = document.getElementById("loginForm");
const loginUsername = document.getElementById("loginUsername");
const loginPassword = document.getElementById("loginPassword");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");
const appContent = document.getElementById("appContent");
const logoutBtn = document.getElementById("logoutBtn");
const baseDropdown = document.getElementById("baseDropdown");
const baseToggle = document.getElementById("baseToggle");
const baseMenu = document.getElementById("baseMenu");
const baseCurrent = document.getElementById("baseCurrent");
const scheduleTimeSelect = document.getElementById("scheduleTimeSelect");
const timeDropdown = document.getElementById("timeDropdown");
const timeToggle = document.getElementById("timeToggle");
const timeMenu = document.getElementById("timeMenu");
const timeCurrent = document.getElementById("timeCurrent");

function getSelectedBases() {
    const selected = Array.from(baseSelect?.selectedOptions || []).map(option => option.value);
    return selected.length ? selected : ["HAN"];
}

function getSelectedTimeRanges() {
    const selected = Array.from(scheduleTimeSelect?.selectedOptions || []).map(option => option.value);
    return selected.length && !selected.includes("all") ? selected : ["all"];
}

function closeBaseMenu() {
    if (!baseMenu || !baseToggle) return;
    baseMenu.hidden = true;
    baseToggle.setAttribute("aria-expanded", "false");
}

function renderBaseMenu() {
    if (!baseSelect || !baseMenu || !baseCurrent) return;

    const selected = new Set(getSelectedBases());
    const values = Array.from(selected);
    baseCurrent.textContent = values.length === 1 ? values[0] : `${values.length} BASES`;
    baseMenu.innerHTML = Array.from(baseSelect.options, option => `
        <button class="base-option${selected.has(option.value) ? " is-selected" : ""}"
            type="button" role="option" aria-selected="${selected.has(option.value)}"
            data-value="${escapeHtml(option.value)}">
            <span>${escapeHtml(option.textContent)}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3 3 7-7" /></svg>
        </button>
    `).join("");
}

if (baseDropdown && baseToggle && baseMenu && baseSelect) {
    renderBaseMenu();

    baseToggle.addEventListener("click", () => {
        const opening = baseMenu.hidden;
        if (opening) renderBaseMenu();
        baseMenu.hidden = !opening;
        baseToggle.setAttribute("aria-expanded", String(opening));
    });

    baseMenu.addEventListener("click", event => {
        const menuOption = event.target.closest?.(".base-option");
        if (!menuOption) return;

        const option = Array.from(baseSelect.options).find(item => item.value === menuOption.dataset.value);
        if (!option) return;
        option.selected = !option.selected;
        if (!Array.from(baseSelect.selectedOptions).length) {
            const hanOption = Array.from(baseSelect.options).find(item => item.value === "HAN");
            if (hanOption) hanOption.selected = true;
        }
        baseSelect.dispatchEvent(new Event("change", { bubbles: true }));
        Array.from(baseMenu.querySelectorAll(".base-option")).find(item => item.dataset.value === option.value)?.focus();
    });

    baseSelect.addEventListener("change", () => {
        renderBaseMenu();
        showBaseAircraftPairs();
    });

    baseToggle.addEventListener("keydown", event => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        renderBaseMenu();
        baseMenu.hidden = false;
        baseToggle.setAttribute("aria-expanded", "true");
        Array.from(baseMenu.querySelectorAll(".base-option")).find(option => option.dataset.value === getSelectedBases()[0])?.focus();
    });

    baseMenu.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeBaseMenu();
            baseToggle.focus();
        }
    });

    document.addEventListener("click", event => {
        const path = event.composedPath?.() || [];
        if (!path.includes(baseDropdown) && !baseDropdown.contains(event.target)) closeBaseMenu();
    });
}

function closeTimeMenu() {
    if (!timeMenu || !timeToggle) return;
    timeMenu.hidden = true;
    timeToggle.setAttribute("aria-expanded", "false");
}

function renderTimeMenu() {
    if (!scheduleTimeSelect || !timeMenu || !timeCurrent) return;

    const selected = new Set(getSelectedTimeRanges());
    const labels = { all: "ALL", before12: "00–12", "12to20": "12–20", after20: "20+" };
    const values = Array.from(selected);
    timeCurrent.textContent = values.length === 1
        ? labels[values[0]] || "ALL"
        : `${values.length} KHUNG`;
    timeMenu.innerHTML = Array.from(scheduleTimeSelect.options, option => `
        <button class="base-option${selected.has(option.value) ? " is-selected" : ""}"
            type="button" role="option" aria-selected="${selected.has(option.value)}"
            data-value="${escapeHtml(option.value)}">
            <span>${escapeHtml(option.textContent)}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3 3 7-7" /></svg>
        </button>
    `).join("");
}

if (timeDropdown && timeToggle && timeMenu && scheduleTimeSelect) {
    renderTimeMenu();

    timeToggle.addEventListener("click", () => {
        const opening = timeMenu.hidden;
        if (opening) renderTimeMenu();
        timeMenu.hidden = !opening;
        timeToggle.setAttribute("aria-expanded", String(opening));
    });

    timeMenu.addEventListener("click", event => {
        const menuOption = event.target.closest?.(".base-option");
        if (!menuOption) return;

        const option = Array.from(scheduleTimeSelect.options).find(item => item.value === menuOption.dataset.value);
        if (!option) return;

        if (option.value === "all") {
            Array.from(scheduleTimeSelect.options).forEach(item => { item.selected = item.value === "all"; });
        } else {
            const allOption = Array.from(scheduleTimeSelect.options).find(item => item.value === "all");
            if (allOption) allOption.selected = false;
            option.selected = !option.selected;
            if (!Array.from(scheduleTimeSelect.selectedOptions).length && allOption) allOption.selected = true;
        }

        scheduleTimeSelect.dispatchEvent(new Event("change", { bubbles: true }));
        Array.from(timeMenu.querySelectorAll(".base-option")).find(item => item.dataset.value === option.value)?.focus();
    });

    scheduleTimeSelect.addEventListener("change", () => {
        renderTimeMenu();
        showBaseAircraftPairs();
    });

    timeToggle.addEventListener("keydown", event => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        renderTimeMenu();
        timeMenu.hidden = false;
        timeToggle.setAttribute("aria-expanded", "true");
        Array.from(timeMenu.querySelectorAll(".base-option")).find(option => option.dataset.value === getSelectedTimeRanges()[0])?.focus();
    });

    timeMenu.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeTimeMenu();
            timeToggle.focus();
        }
    });

    document.addEventListener("click", event => {
        const path = event.composedPath?.() || [];
        if (!path.includes(timeDropdown) && !timeDropdown.contains(event.target)) closeTimeMenu();
    });
}
function readCrewWebSession() {
    try {
        const saved = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "null");
        if (saved?.accessToken && saved?.expiresAt && Date.parse(saved.expiresAt) > Date.now()) return saved;
    } catch (error) {
        console.warn("Could not read login session:", error);
    }
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
}

function showSignedOut() {
    activeAuthUserId = null;
    crewWebSession = null;
    localStorage.removeItem(SESSION_STORAGE_KEY);
    appContent.hidden = true;
    loginScreen.hidden = false;
    loginPassword.value = "";
    loginMessage.textContent = "";
}

async function showSignedIn(session) {
    if (!session?.accessToken || !session?.expiresAt || Date.parse(session.expiresAt) <= Date.now()) {
        showSignedOut();
        return;
    }

    crewWebSession = session;
    loginScreen.hidden = true;
    appContent.hidden = false;

    if (activeAuthUserId !== session.username) {
        activeAuthUserId = session.username;
        await loadLatestCrewList();
    }
}

if (excelFile) {
    excelFile.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (!file) return;

        fileName.textContent = file.name;
        statusBox.textContent = "⏳ Đang đọc Crew List...";
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const workbook = XLSX.read(e.target.result, { type: "array", cellDates: false });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
                parseCrewList(rows);
            } catch (error) {
                console.error("Excel error:", error);
                flights = [];
                statusBox.textContent = "❌ Không thể đọc file Excel.";
            }
        };
        reader.readAsArrayBuffer(file);
    });
}

async function loadLatestCrewList() {
    try {
        statusBox.textContent = "⏳ Đang kết nối Crew List...";
        const accessToken = crewWebSession?.accessToken;
        if (!accessToken) throw new Error("Vui lòng đăng nhập lại.");

        const apiResponse = await fetch(SUPABASE_API, {
            method: "GET",
            headers: {
                "apikey": SUPABASE_ANON_KEY,
                "Authorization": "Bearer " + accessToken
            },
            cache: "no-store"
        });
        if (!apiResponse.ok) throw new Error("API Error: " + apiResponse.status);

        const apiData = await apiResponse.json();
        if (!apiData.success || !apiData.signedUrl) throw new Error("Không lấy được Crew List URL");

        statusBox.textContent = "⏳ Đang tải Crew List mới nhất...";
        const excelResponse = await fetch(apiData.signedUrl, { cache: "no-store" });
        if (!excelResponse.ok) throw new Error("Không tải được file Excel");

        const workbook = XLSX.read(await excelResponse.arrayBuffer(), { type: "array", cellDates: false });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
        fileName.textContent = `${apiData.fileName || "crewlist.xlsx"} (AUTO SYNC)`;
        parseCrewList(rows);
        console.log("Crew List synchronized!");
    } catch (error) {
        console.error("AUTO SYNC ERROR:", error);
        statusBox.textContent = "⚠️ Không thể tự động tải Crew List. Vui lòng tải file thủ công.";
    }
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "ĐANG ĐĂNG NHẬP...";

    try {
        const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/login_crew_web", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_ANON_KEY,
                "Authorization": "Bearer " + SUPABASE_ANON_KEY
            },
            body: JSON.stringify({ p_username: loginUsername.value.trim(), p_password: loginPassword.value })
        });
        const result = await response.json();
        if (!response.ok || !result.success || !result.accessToken || !result.expiresAt) {
            loginMessage.textContent = "Tài khoản hoặc mật khẩu chưa đúng. Vui lòng thử lại.";
            return;
        }

        const session = {
            username: loginUsername.value.trim(),
            accessToken: result.accessToken,
            expiresAt: result.expiresAt
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        await showSignedIn(session);
    } catch (error) {
        console.error("Login error:", error);
        loginMessage.textContent = "Không kết nối được dịch vụ đăng nhập. Vui lòng thử lại.";
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "ĐĂNG NHẬP";
    }
});

logoutBtn.addEventListener("click", async () => {
    const token = crewWebSession?.accessToken;
    showSignedOut();
    if (!token) return;
    try {
        await fetch(SUPABASE_URL + "/rest/v1/rpc/logout_crew_web", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_ANON_KEY,
                "Authorization": "Bearer " + SUPABASE_ANON_KEY
            },
            body: JSON.stringify({ p_token: token })
        });
    } catch (error) {
        console.warn("Could not revoke web session:", error);
    }
});

crewWebSession = readCrewWebSession();
if (crewWebSession) showSignedIn(crewWebSession);
else showSignedOut();


// =========================================================
// 
// =========================================================

function normalizeHeader(value) {

    return String(
        value ?? ""
    )
    .trim()
    .toUpperCase()
    .replace(
        /\s+/g,
        " "
    )
    .replace(
        /\n/g,
        " "
    );

}


// =========================================================
// FIND COLUMN
// =========================================================

function findColumn(
    header,
    names
) {

    for (
        let i = 0;
        i < header.length;
        i++
    ) {

        const value =
            normalizeHeader(
                header[i]
            );


        if (!value) {
            continue;
        }


        for (
            const name of names
        ) {

            if (
                value ===
                normalizeHeader(name)
            ) {

                return i;

            }

        }

    }


    return -1;

}


// =========================================================
// FIND CREW COLUMN
// =========================================================

function findCrewColumn(
    header
) {

    return findColumn(
        header,
        [
            "CREW",
            "CREW NAME",
            "CREW NAMES",
            "CREW LIST",
            "CREW MEMBER",
            "CREW MEMBERS",
            "CREW MEMBERS NAME",
            "TỔ BAY",
            "TEN TO BAY"
        ]
    );

}


// =========================================================
// FIND CREW COUNT COLUMN
// =========================================================

function findCrewCountColumn(
    header
) {

    return findColumn(
        header,
        [
            "CREW #",
            "CREW#",
            "CREW NO",
            "CREW NO.",
            "CREW NUMBER",
            "CREW COUNT",
            "NUMBER OF CREW",
            "CREW MEMBERS #",
            "CREW MEMBER #",
            "SỐ LƯỢNG TỔ BAY",
            "SO LUONG TO BAY"
        ]
    );

}


// =========================================================
// FIND HEADER ROW
// =========================================================

function findHeaderRow(
    rows
) {

    for (
        let i = 0;
        i < Math.min(
            rows.length,
            40
        );
        i++
    ) {

        const row =
            rows[i] || [];


        let hasFlight =
            false;

        let hasCrew =
            false;


        for (
            const cell of row
        ) {

            const value =
                normalizeHeader(
                    cell
                );


            if (
                value === "FLT" ||
                value === "FLIGHT" ||
                value === "FLIGHT NO" ||
                value === "FLIGHT NUMBER"
            ) {

                hasFlight = true;

            }


            if (
                value === "CREW" ||
                value === "CREW NAME" ||
                value === "CREW LIST" ||
                value === "CREW MEMBERS" ||
                value === "TỔ BAY"
            ) {

                hasCrew = true;

            }

        }


        if (
            hasFlight &&
            hasCrew
        ) {

            return i;

        }

    }


    return -1;

}


// =========================================================
// PARSE CREW LIST
// =========================================================

function parseCrewList(
    rows
) {

    flights = [];


    const headerRow =
        findHeaderRow(
            rows
        );


    if (
        headerRow === -1
    ) {

        statusBox.innerHTML =
            "❌ Không tìm thấy dòng header FLT / CREW.";

        return;

    }


    const header =
        rows[
            headerRow
        ];


    // -----------------------------------------------------
    // COLUMNS
    // -----------------------------------------------------

    const flightCol =
        findColumn(
            header,
            [
                "FLT",
                "FLIGHT",
                "FLIGHT NO",
                "FLIGHT NUMBER"
            ]
        );


    const crewCol =
        findCrewColumn(
            header
        );


    const crewCountCol =
        findCrewCountColumn(
            header
        );


    const dateCol =
        findColumn(
            header,
            [
                "DATE",
                "DAY"
            ]
        );


    const typeCol =
        findColumn(
            header,
            [
                "TYPE"
            ]
        );


    const regCol =
        findColumn(
            header,
            [
                "REG",
                "REGISTRATION"
            ]
        );


    const acCol =
        findColumn(
            header,
            [
                "AC",
                "A/C",
                "AIRCRAFT"
            ]
        );


    const depCol =
        findColumn(
            header,
            [
                "DEP",
                "FROM"
            ]
        );


    const arrCol =
        findColumn(
            header,
            [
                "ARR",
                "TO"
            ]
        );


    const stdCol =
        findColumn(
            header,
            [
                "STD"
            ]
        );


    const staCol =
        findColumn(
            header,
            [
                "STA"
            ]
        );


    const etdCol =
        findColumn(
            header,
            [
                "ETD"
            ]
        );


    const etaCol =
        findColumn(
            header,
            [
                "ETA"
            ]
        );


    if (
        flightCol === -1
    ) {

        statusBox.innerHTML =
            "❌ Không tìm thấy cột FLT.";

        return;

    }


    if (
        crewCol === -1
    ) {

        statusBox.innerHTML =
            "❌ Không tìm thấy cột CREW.";

        return;

    }


    console.log(
        "================================"
    );

    console.log(
        "HEADER ROW:",
        headerRow + 1
    );

    console.log(
        "FLT:",
        columnLetter(
            flightCol
        )
    );

    console.log(
        "CREW:",
        columnLetter(
            crewCol
        )
    );

    console.log(
        "CREW #:",
        crewCountCol >= 0
            ? columnLetter(
                crewCountCol
            )
            : "Không có"
    );


    let currentFlight =
        null;


    for (
        let i =
            headerRow + 1;

        i <
            rows.length;

        i++
    ) {

        const row =
            rows[i] || [];


        const flightText =
            String(
                row[flightCol] ??
                ""
            ).trim();


        // -------------------------------------------------
        // NEW FLIGHT
        // -------------------------------------------------

        if (
            flightText !== ""
        ) {

            currentFlight = {

                flight:
                    normalizeFlightNumber(
                        flightText
                    ),

                originalFlight:
                    flightText,

                date:
                    dateCol >= 0
                        ? row[dateCol]
                        : "",

                type:
                    typeCol >= 0
                        ? row[typeCol]
                        : "",

                reg:
                    regCol >= 0
                        ? row[regCol]
                        : "",

                aircraft:
                    acCol >= 0
                        ? row[acCol]
                        : "",

                dep:
                    depCol >= 0
                        ? normalizeAirport(
                            row[depCol]
                        )
                        : "",

                arr:
                    arrCol >= 0
                        ? normalizeAirport(
                            row[arrCol]
                        )
                        : "",

                std:
                    stdCol >= 0
                        ? row[stdCol]
                        : "",

                sta:
                    staCol >= 0
                        ? row[staCol]
                        : "",

                etd:
                    etdCol >= 0
                        ? row[etdCol]
                        : "",

                eta:
                    etaCol >= 0
                        ? row[etaCol]
                        : "",

                crewCount:
                    crewCountCol >= 0
                        ? row[crewCountCol]
                        : "",

                crew: [],

                rowIndex:
                    i

            };


            flights.push(
                currentFlight
            );

        }


        if (
            !currentFlight
        ) {

            continue;

        }


        // -------------------------------------------------
        // CREW
        // -------------------------------------------------

        const crewValue =
            row[crewCol];


        if (
            crewValue ===
                undefined ||

            crewValue ===
                null ||

            String(
                crewValue
            ).trim() === ""
        ) {

            continue;

        }


        const members =
            String(
                crewValue
            )
            .split(
                /\r?\n/
            )
            .map(
                x =>
                    x.trim()
            )
            .filter(
                x =>
                    x !== ""
            );


        members.forEach(
            member => {

                const crew =
                    parseCrew(
                        member
                    );


                if (
                    crew.name
                ) {

                    currentFlight.crew.push(
                        crew
                    );

                }

            }
        );

    }


    // -----------------------------------------------------
    // REMOVE DUPLICATE CREW
    // -----------------------------------------------------

    flights.forEach(
        flight => {

            const seen =
                new Set();


            flight.crew =
                flight.crew.filter(
                    crew => {

                        const key =
                            normalizeName(
                                crew.name
                            );


                        if (
                            !key ||
                            seen.has(key)
                        ) {

                            return false;

                        }


                        seen.add(
                            key
                        );


                        return true;

                    }
                );

        }
    );


    // -----------------------------------------------------
    // TOTAL CREW
    // -----------------------------------------------------

    let totalCrew =
        0;


    flights.forEach(
        flight => {

            totalCrew +=
                flight.crew.length;

        }
    );


    statusBox.innerHTML =

        "✅ Đã tải <b>" +
        flights.length +
        "</b> chuyến bay." +

        " &nbsp; " +

        "Tìm thấy <b>" +
        totalCrew +
        "</b> thành viên." +

        "<br>" +

        "<small>" +

        "Header: dòng " +
        (
            headerRow + 1
        ) +

        " | FLT: cột " +
        columnLetter(
            flightCol
        ) +

        " | CREW: cột " +
        columnLetter(
            crewCol
        ) +

        (
            crewCountCol >= 0

                ? " | CREW #: cột " +
                  columnLetter(
                      crewCountCol
                  )

                : ""
        ) +

        "</small>";

}


// =========================================================
// NORMALIZE FLIGHT NUMBER
// =========================================================

function normalizeFlightNumber(value) {
    let text = String(value ?? "").trim().toUpperCase();
    text = text.replace(/^VJ/, "").replace(/\s+/g, "").replace(/\*+$/, "");
    text = text.replace(/^(\d+)[A-Z]+$/, "$1");

    if (/^\d+\.0$/.test(text)) {
        text = text.slice(0, -2);
    }

    return text;
}

// NORMALIZE AIRPORT
// =========================================================

function normalizeAirport(
    value
) {

    return String(
        value ?? ""
    )
    .trim()
    .toUpperCase();

}


// =========================================================
// NORMALIZE NAME
// =========================================================

function normalizeName(
    value
) {

    return String(
        value ?? ""
    )
    .toUpperCase()
    .trim()
    .replace(
        /\s+/g,
        " "
    );

}


// =========================================================
// PARSE CREW
// =========================================================

function parseCrew(
    text
) {

    let value =
        String(
            text ?? ""
        ).trim();


    let role =
        "";


    const matches =
        value.match(
            /\((.*?)\)/g
        );


    if (
        matches
    ) {

        const roles =
            [];


        matches.forEach(
            item => {

                let inside =
                    item
                    .replace(
                        /^\(/,
                        ""
                    )
                    .replace(
                        /\)$/,
                        ""
                    )
                    .trim();


                inside =
                    inside
                    .split(
                        ","
                    )
                    .map(
                        x =>
                            x.trim()
                    )
                    .filter(
                        x =>
                            x &&
                            x.toUpperCase() !==
                            "DHD"
                    )
                    .join(
                        " / "
                    );


                if (
                    inside
                ) {

                    roles.push(
                        inside
                    );

                }

            }
        );


        role =
            roles.join(
                " / "
            );

    }


    value =
        value.replace(
            /\(.*?\)/g,
            ""
        );


    value =
        value.replace(
            /^\s*-\s*/,
            ""
        );


    value =
        value.replace(
            /\+/g,
            ""
        );


    value =
        value.trim();


    return {

        role:
            role,

        name:
            value

    };

}


// =========================================================
// FIND FLIGHT
// =========================================================

function findFlight(
    number,
    options = {}
) {

    const target =
        normalizeFlightNumber(
            number
        );


    const candidates =
        flights.filter(
            flight =>

                normalizeFlightNumber(
                    flight.flight
                ) === target

        );


    if (
        !candidates.length
    ) {

        return null;

    }


    const requestedBases = Array.isArray(options.fromBases)
        ? options.fromBases
        : [options.fromBase || (options.fromHAN === true ? "HAN" : "")].filter(Boolean);

    if (requestedBases.length) {
        const baseFlight = candidates.find(
            flight => requestedBases.includes(normalizeAirport(flight.dep))
        );

        if (baseFlight) {
            return baseFlight;
        }
    }


    if (
        candidates.length === 1
    ) {

        return candidates[0];

    }


    return candidates[0];

}


// =========================================================
// PARSE DATE
// =========================================================

function parseDate(
    value
) {

    if (
        value instanceof Date
    ) {

        return {

            year:
                value.getFullYear(),

            month:
                value.getMonth() + 1,

            day:
                value.getDate()

        };

    }


    if (
        typeof value ===
        "number"
    ) {

        const epoch =
            new Date(
                Date.UTC(
                    1899,
                    11,
                    30
                )
            );


        const date =
            new Date(
                epoch.getTime() +
                value *
                86400000
            );


        return {

            year:
                date.getUTCFullYear(),

            month:
                date.getUTCMonth() + 1,

            day:
                date.getUTCDate()

        };

    }


    const text =
        String(
            value ?? ""
        ).trim();


    if (
        !text
    ) {

        return null;

    }


    // DD/MM/YYYY
    // DD-MM-YYYY

    let match =
        text.match(
            /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/
        );


    if (
        match
    ) {

        let day =
            Number(
                match[1]
            );

        let month =
            Number(
                match[2]
            );

        let year =
            Number(
                match[3]
            );


        if (
            year < 100
        ) {

            year += 2000;

        }


        return {

            year,
            month,
            day

        };

    }


    // YYYY/MM/DD
    // YYYY-MM-DD

    match =
        text.match(
            /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/
        );


    if (
        match
    ) {

        return {

            year:
                Number(
                    match[1]
                ),

            month:
                Number(
                    match[2]
                ),

            day:
                Number(
                    match[3]
                )

        };

    }


    const parsed =
        new Date(
            text
        );


    if (
        !isNaN(
            parsed.getTime()
        )
    ) {

        return {

            year:
                parsed.getFullYear(),

            month:
                parsed.getMonth() + 1,

            day:
                parsed.getDate()

        };

    }


    return null;

}


// =========================================================
// PARSE TIME
// =========================================================

function parseTime(
    value
) {

    if (
        value instanceof Date
    ) {

        return {

            hour:
                value.getHours(),

            minute:
                value.getMinutes()

        };

    }


    if (
        typeof value ===
        "number"
    ) {

        // -------------------------------------------------
        // EXCEL TIME
        // -------------------------------------------------

        if (
            value >= 0 &&
            value < 1
        ) {

            const minutes =
                Math.round(
                    value *
                    1440
                );


            return {

                hour:
                    Math.floor(
                        minutes / 60
                    ) % 24,

                minute:
                    minutes % 60

            };

        }


        // -------------------------------------------------
        // HHMM
        // -------------------------------------------------

        const number =
            Math.floor(
                value
            );


        const hour =
            Math.floor(
                number / 100
            );


        const minute =
            number % 100;


        if (
            hour <= 23 &&
            minute <= 59
        ) {

            return {

                hour,
                minute

            };

        }

    }


    const text =
        String(
            value ?? ""
        ).trim();


    if (
        !text
    ) {

        return null;

    }


    // HH:MM

    let match =
        text.match(
            /^(\d{1,2}):(\d{2})/
        );


    if (
        match
    ) {

        return {

            hour:
                Number(
                    match[1]
                ),

            minute:
                Number(
                    match[2]
                )

        };

    }


    // HHMM

    match =
        text.match(
            /^(\d{3,4})$/
        );


    if (
        match
    ) {

        const number =
            Number(
                match[1]
            );


        const hour =
            Math.floor(
                number / 100
            );


        const minute =
            number % 100;


        if (
            hour <= 23 &&
            minute <= 59
        ) {

            return {

                hour,
                minute

            };

        }

    }


    return null;

}


// =========================================================
// GET FLIGHT DATE + TIME
// =========================================================

function getOvernightDayOffset(departureTime, arrivalTime) {
    if (!departureTime || !arrivalTime) return 0;

    const departureMinutes = departureTime.hour * 60 + departureTime.minute;
    const arrivalMinutes = arrivalTime.hour * 60 + arrivalTime.minute;

    return departureMinutes - arrivalMinutes > 12 * 60 ? 1 : 0;
}

function getFlightDateTime(flight) {
    if (!flight) return NaN;

    const hasEtd = flight.etd !== "" && flight.etd !== null && flight.etd !== undefined;
    const time = hasEtd ? flight.etd : flight.std;
    const date = parseDate(flight.date);
    const parsedTime = parseTime(time);

    if (!date || !parsedTime) return NaN;

    const dayOffset = hasEtd
        ? getOvernightDayOffset(parseTime(flight.std), parsedTime)
        : 0;

    return new Date(
        date.year,
        date.month - 1,
        date.day + dayOffset,
        parsedTime.hour,
        parsedTime.minute,
        0,
        0
    ).getTime();
}

// =========================================================
// GET SPECIFIC FLIGHT DATETIME
// =========================================================

function getFlightDateTimeByField(flight, field) {
    if (!flight) return NaN;

    const time = flight[field];
    if (time === "" || time === null || time === undefined) return NaN;

    const date = parseDate(flight.date);
    const parsedTime = parseTime(time);
    if (!date || !parsedTime) return NaN;

    let dayOffset = 0;
    if (field === "sta") {
        dayOffset = getOvernightDayOffset(parseTime(flight.std), parsedTime);
    } else if (field === "eta") {
        const scheduledDeparture = parseTime(flight.std);
        const estimatedDeparture = flight.etd ? parseTime(flight.etd) : scheduledDeparture;
        const departureDayOffset = flight.etd
            ? getOvernightDayOffset(scheduledDeparture, estimatedDeparture)
            : 0;
        dayOffset = departureDayOffset + getOvernightDayOffset(estimatedDeparture, parsedTime);
    }

    return new Date(
        date.year,
        date.month - 1,
        date.day + dayOffset,
        parsedTime.hour,
        parsedTime.minute,
        0,
        0
    ).getTime();
}

// FIND CREW SOURCE
// =========================================================

function findSourceForCrew(
    currentFlight,
    crew
) {

    const currentTime =
        getFlightDateTime(
            currentFlight
        );


    const currentDep =
        normalizeAirport(
            currentFlight.dep
        );


    const personName =
        normalizeName(
            crew.name
        );


    const candidates =
        [];


    flights.forEach(
        flight => {

            if (
                flight ===
                currentFlight
            ) {

                return;

            }


            if (
                !flight.crew ||
                !flight.crew.length
            ) {

                return;

            }


            const previousArr =
                normalizeAirport(
                    flight.arr
                );


            if (
                !currentDep ||
                previousArr !== currentDep
            ) {

                return;

            }


            const previousTime =
                getFlightDateTime(
                    flight
                );


            if (
                !isFinite(
                    currentTime
                ) ||
                !isFinite(
                    previousTime
                )
            ) {

                return;

            }


            if (
                previousTime >=
                currentTime
            ) {

                return;

            }


            const found =
                flight.crew.some(
                    member =>

                        normalizeName(
                            member.name
                        ) ===
                        personName
                );


            if (
                !found
            ) {

                return;

            }


            candidates.push({

                flight:
                    flight,

                difference:
                    currentTime -
                    previousTime

            });

        }
    );


    candidates.sort(
        (
            a,
            b
        ) =>
            a.difference -
            b.difference
    );


    if (
        candidates.length
    ) {

        return candidates[0].flight;

    }


    return null;

}


// =========================================================
// GET CREW SOURCES
// =========================================================

function getCrewSources(
    flight
) {

    if (
        !flight ||
        !flight.crew
    ) {

        return [];

    }


    return flight.crew.map(
        crew => ({

            crew:
                crew,

            source:
                findSourceForCrew(
                    flight,
                    crew
                )

        })
    );

}


// =========================================================
// CHECK CREW
// =========================================================

function checkCrew() {

    const fromNumber =
        normalizeFlightNumber(
            departureInput
                ? departureInput.value
                : ""
        );


    const toNumber =
        normalizeFlightNumber(
            arrivalInput
                ? arrivalInput.value
                : ""
        );


    // -----------------------------------------------------
    // ONLY DEPARTURE
    // -----------------------------------------------------

    if (
        fromNumber &&
        !toNumber
    ) {

        showCrewSource(
            fromNumber
        );

        return;

    }


    // -----------------------------------------------------
    // BOTH
    // -----------------------------------------------------

    if (
        fromNumber &&
        toNumber
    ) {

        comparePair(
            fromNumber,
            toNumber
        );

        return;

    }


    // -----------------------------------------------------
    // ONLY ARRIVAL
    // -----------------------------------------------------

    if (
        !fromNumber &&
        toNumber
    ) {

        showError(
            "Hãy nhập chuyến bay ở ô TỔ BAY ĐI."
        );

        return;

    }


    showError(
        "Vui lòng nhập số hiệu chuyến bay."
    );

}


// =========================================================
// COMPARE CREW PAIR
// =========================================================

function comparePair(
    fromNumber,
    toNumber
) {

    const fromFlight =
        findFlight(
            fromNumber,
            {
                fromBases: getSelectedBases()
            }
        );


    const toFlight =
        findFlight(
            toNumber
        );


    if (
        !fromFlight
    ) {

        showError(

            "Không tìm thấy chuyến bay <b>VJ" +
            escapeHtml(
                fromNumber
            ) +
            "</b>."

        );

        return;

    }


    if (
        !toFlight
    ) {

        showError(

            "Không tìm thấy chuyến bay <b>VJ" +
            escapeHtml(
                toNumber
            ) +
            "</b>."

        );

        return;

    }


    if (
        !fromFlight.crew ||
        !fromFlight.crew.length
    ) {

        showError(

            "VJ" +
            escapeHtml(
                fromNumber
            ) +
            " không có dữ liệu tổ bay."

        );

        return;

    }


    if (
        !toFlight.crew ||
        !toFlight.crew.length
    ) {

        showError(

            "VJ" +
            escapeHtml(
                toNumber
            ) +
            " không có dữ liệu tổ bay."

        );

        return;

    }


    const toSet =
        new Set(

            toFlight.crew.map(
                crew =>
                    normalizeName(
                        crew.name
                    )
            )

        );


    const keptCrew =
        fromFlight.crew.filter(

            crew =>
                toSet.has(
                    normalizeName(
                        crew.name
                    )
                )

        );


    const notKeptCrew =
        fromFlight.crew.filter(

            crew =>
                !toSet.has(
                    normalizeName(
                        crew.name
                    )
                )

        );


    const totalCrew =
        fromFlight.crew.length;


    const keptCount =
        keptCrew.length;


    const notKeptCount =
        notKeptCrew.length;


    const keptPercent =
        totalCrew > 0

            ? (
                keptCount /
                totalCrew
            ) * 100

            : 0;


    console.log(
        "=============================="
    );

    console.log(
        "TỔ BAY ĐI:",
        fromFlight.flight
    );

    console.log(
        "TỔ BAY ĐẾN:",
        toFlight.flight
    );

    console.log(
        "TỔNG:",
        totalCrew
    );

    console.log(
        "GIỮ:",
        keptCount
    );

    console.log(
        "KHÔNG GIỮ:",
        notKeptCount
    );

    console.log(
        "TỶ LỆ:",
        keptPercent + "%"
    );


    if (
        keptPercent > 50
    ) {

        showNoChangeMajority(
            fromFlight,
            toFlight,
            keptCount,
            totalCrew,
            notKeptCrew
        );

        return;

    }


    showChangedDepartureOnly(
        fromFlight,
        toFlight,
        notKeptCrew
    );

}


// =========================================================
// SHOW NO CHANGE
// =========================================================

function showNoChangeMajority(
    fromFlight,
    toFlight,
    keptCount,
    totalCrew,
    notKeptCrew
) {

    const percent =
        totalCrew > 0
            ? Math.round(
                (
                    keptCount /
                    totalCrew
                ) * 100
            )
            : 0;


    const notKeptSources =
        notKeptCrew.map(
            crew => ({

                crew:
                    crew,

                source:
                    findSourceForCrew(
                        fromFlight,
                        crew
                    )

            })
        );


    let membersHtml =
        "";


    notKeptSources.forEach(
        item => {

            const source =
                item.source
                    ? "VJ" +
                      item.source.flight
                    : "HN";


            membersHtml += `

                <div
                    style="
                        display:flex;
                        align-items:center;
                        gap:10px;
                        padding:11px 14px;
                        border-bottom:1px solid #e5e7eb;
                        background:#ffffff;
                    "
                >

                    <div
                        style="
                            min-width:42px;
                            color:#64748b;
                            font-size:12px;
                            font-weight:800;
                        "
                    >

                        ${escapeHtml(
                            item.crew.role
                        )}

                    </div>


                    <div
                        style="
                            flex:1;
                            color:#1e3a5f;
                            font-size:13px;
                            font-weight:700;
                        "
                    >

                        ${escapeHtml(
                            item.crew.name
                        )}

                    </div>


                    <div
                        style="
                            min-width:65px;
                            text-align:right;
                            color:${
                                source === "HN"
                                    ? "#64748b"
                                    : "#e21b23"
                            };
                            font-size:12px;
                            font-weight:800;
                        "
                    >

                        ← ${escapeHtml(
                            source
                        )}

                    </div>

                </div>

            `;

        }
    );


    let notKeptHtml =
        "";


    if (
        notKeptSources.length > 0
    ) {

        notKeptHtml = `

            <div
                style="
                    margin-top:14px;
                    background:#f8fafc;
                    border:1px solid #dbe3ec;
                    border-radius:10px;
                    overflow:hidden;
                "
            >

                <div
                    style="
                        padding:12px 14px;
                        background:#eef2f7;
                        color:#334155;
                        font-size:11px;
                        font-weight:800;
                        letter-spacing:.6px;
                    "
                >

                    THÀNH VIÊN KHÔNG TIẾP TỤC
                    Ở VJ${escapeHtml(
                        toFlight.flight
                    )}

                </div>


                ${membersHtml}

            </div>

        `;

    }


    resultBox.innerHTML = `

        <div class="no-change">

            <div class="no-change-icon">
                ✓
            </div>


            <div class="no-change-title">
                KHÔNG ĐỔI TỔ
            </div>


            <div class="no-change-detail">

                Cặp chuyến:

                <b>
                    VJ${escapeHtml(
                        fromFlight.flight
                    )}
                </b>

                →

                <b>
                    VJ${escapeHtml(
                        toFlight.flight
                    )}
                </b>


                <br><br>


                <strong>
                    ${keptCount}/${totalCrew}
                </strong>

                thành viên của tổ bay đi
                vẫn tiếp tục ở

                <strong>
                    VJ${escapeHtml(
                        toFlight.flight
                    )}
                </strong>.


                <br>


                <strong>
                    ${percent}% tổ bay được giữ nguyên.
                </strong>


                ${notKeptHtml}

            </div>

        </div>

    `;

}


// =========================================================
// SHOW CREW SOURCE
// =========================================================

function showCrewSource(
    flightNumber
) {

    const flight =
        findFlight(
            flightNumber,
            {
                fromBases: getSelectedBases()
            }
        );


    if (
        !flight
    ) {

        showError(

            "Không tìm thấy chuyến bay <b>VJ" +
            escapeHtml(
                flightNumber
            ) +
            "</b>."

        );

        return;

    }


    if (
        !flight.crew ||
        !flight.crew.length
    ) {

        showError(

            "VJ" +
            escapeHtml(
                flightNumber
            ) +
            " không có dữ liệu tổ bay."

        );

        return;

    }


    const sources =
        getCrewSources(
            flight
        );


    const departureBase = normalizeAirport(flight.dep);
    const crewBaseLabel = departureBase === "HAN" ? "HN" : (departureBase || "HN");

    renderCrewSourceResult(flight, sources, crewBaseLabel);

}


// =========================================================
// RENDER CREW SOURCE
// =========================================================

function renderCrewSourceResult(flight, sources, baseLabel = "HN") {

    const groups =
        new Map();


    sources.forEach(
        item => {

            const key =
                item.source

                    ? "VJ" +
                      item.source.flight

                    : baseLabel;


            if (
                !groups.has(
                    key
                )
            ) {

                groups.set(
                    key,
                    {

                        source:
                            item.source,

                        members:
                            []

                    }
                );

            }


            groups
                .get(
                    key
                )
                .members
                .push(
                    item.crew
                );

        }
    );


    let summary =
        "";


    groups.forEach(
        (
            group,
            key
        ) => {

            const count =
                group.members.length;


            const isHN =
                key === baseLabel;


            summary += `

                <span
                    style="
                        display:inline-flex;
                        align-items:center;
                        gap:6px;
                        margin-right:8px;
                        margin-bottom:6px;
                        padding:6px 10px;
                        border-radius:6px;
                        background:${
                            isHN
                                ? "#e2e8f0"
                                : "#dbeafe"
                        };
                        color:${
                            isHN
                                ? "#475569"
                                : "#0f4c81"
                        };
                        font-size:12px;
                        font-weight:800;
                    "
                >

                    ${escapeHtml(
                        key
                    )}

                    <span>
                        ${count} người
                    </span>

                </span>

            `;

        }
    );


    let detail =
        "";


    sources.forEach(
        item => {

            const source =
                item.source

                    ? "VJ" +
                      item.source.flight

                    : baseLabel;


            detail += `

                <div
                    class="crew-member"
                >

                    <div
                        class="crew-role"
                    >

                        ${escapeHtml(
                            item.crew.role
                        )}

                    </div>


                    <div
                        class="crew-name"
                    >

                        ${escapeHtml(
                            item.crew.name
                        )}

                    </div>


                    <div
                        style="
                            margin-left:auto;
                            min-width:70px;
                            text-align:right;
                            font-size:12px;
                            font-weight:800;
                            color:${
                                source === baseLabel
                                    ? "#64748b"
                                    : "#e21b23"
                            };
                        "
                    >

                        ← ${escapeHtml(
                            source
                        )}

                    </div>

                </div>

            `;

        }
    );


    resultBox.innerHTML = `

        <div class="result-card">

            <div class="result-header">

                <div>

                    <div class="result-title">

                        TỔ BAY VJ${escapeHtml(
                            (flight.originalFlight ?? flight.flight)
                        )}

                    </div>


                    <div class="result-subtitle">

                        ${escapeHtml(
                            flight.dep
                        )}

                        →

                        ${escapeHtml(
                            flight.arr
                        )}

                    </div>

                </div>

            </div>


            <div
                style="
                    padding:16px 20px;
                    background:#f8fafc;
                    border-bottom:1px solid #dbe3ec;
                "
            >

                <div
                    style="
                        font-size:11px;
                        color:#64748b;
                        font-weight:800;
                        margin-bottom:9px;
                        letter-spacing:.8px;
                    "
                >

                    NGUỒN TỔ BAY

                </div>


                ${summary}

            </div>


            <div class="crew-list">

                ${detail}

            </div>

        </div>

    `;

}


// =========================================================
// SHOW CHANGED DEPARTURE ONLY
// =========================================================

function showChangedDepartureOnly(
    fromFlight,
    toFlight,
    notKeptCrew
) {

    const crewSources =
        getCrewSources(
            fromFlight
        );


    let crewHtml =
        "";


    crewSources.forEach(
        item => {

            const source =
                item.source

                    ? "VJ" +
                      item.source.flight

                    : "HN";


            crewHtml += `

                <div
                    class="crew-member"
                >

                    <div
                        class="crew-role"
                    >

                        ${escapeHtml(
                            item.crew.role
                        )}

                    </div>


                    <div
                        class="crew-name"
                    >

                        ${escapeHtml(
                            item.crew.name
                        )}

                    </div>


                    <div
                        style="
                            margin-left:auto;
                            min-width:70px;
                            text-align:right;
                            font-size:12px;
                            font-weight:800;
                            color:${
                                source === "HN"
                                    ? "#64748b"
                                    : "#e21b23"
                            };
                        "
                    >

                        ← ${escapeHtml(
                            source
                        )}

                    </div>

                </div>

            `;

        }
    );


    const sourceGroups =
        new Map();


    crewSources.forEach(
        item => {

            const source =
                item.source

                    ? "VJ" +
                      item.source.flight

                    : "HN";


            if (
                !sourceGroups.has(
                    source
                )
            ) {

                sourceGroups.set(
                    source,
                    0
                );

            }


            sourceGroups.set(
                source,
                sourceGroups.get(
                    source
                ) + 1
            );

        }
    );


    let sourceSummary =
        "";


    sourceGroups.forEach(
        (
            count,
            source
        ) => {

            const isHN =
                source === "HN";


            sourceSummary += `

                <span
                    style="
                        display:inline-flex;
                        align-items:center;
                        gap:6px;
                        margin-right:8px;
                        margin-bottom:6px;
                        padding:6px 10px;
                        border-radius:6px;
                        background:${
                            isHN
                                ? "#e2e8f0"
                                : "#dbeafe"
                        };
                        color:${
                            isHN
                                ? "#475569"
                                : "#0f4c81"
                        };
                        font-size:12px;
                        font-weight:800;
                    "
                >

                    ${escapeHtml(
                        source
                    )}

                    <span>
                        ${count} người
                    </span>

                </span>

            `;

        }
    );


    let html = `

        <div class="change-result">

            <div class="change-icon">
                !
            </div>


            <div class="change-title">
                CÓ ĐỔI TỔ
            </div>


            <div class="change-detail">

                Cặp chuyến:

                <b>
                    VJ${escapeHtml(
                        fromFlight.flight
                    )}
                </b>

                →

                <b>
                    VJ${escapeHtml(
                        toFlight.flight
                    )}
                </b>

            </div>

        </div>


        <div class="result-card">

            <div class="result-header">

                <div>

                    <div class="result-title">

                        TỔ BAY VJ${escapeHtml(
                            fromFlight.flight
                        )}

                    </div>


                    <div class="result-subtitle">

                        ${escapeHtml(
                            fromFlight.dep
                        )}

                        →

                        ${escapeHtml(
                            fromFlight.arr
                        )}

                    </div>

                </div>

            </div>


            <div
                style="
                    padding:14px 16px;
                    background:#f8fafc;
                    border-bottom:1px solid #dbe3ec;
                "
            >

                <div
                    style="
                        font-size:11px;
                        color:#64748b;
                        font-weight:800;
                        letter-spacing:.8px;
                        margin-bottom:9px;
                    "
                >

                    NGUỒN TỔ BAY

                </div>


                ${sourceSummary}

            </div>


            <div class="crew-list">

                ${crewHtml}

            </div>

        </div>

    `;


    if (
        notKeptCrew &&
        notKeptCrew.length
    ) {

        html += `

            <div class="difference">

                <div class="difference-title">

                    THÀNH VIÊN TỔ BAY ĐI
                    KHÔNG CÒN Ở
                    VJ${escapeHtml(
                        toFlight.flight
                    )}

                </div>

        `;


        notKeptCrew.forEach(
            crew => {

                html += `

                    <div
                        class="difference-row"
                    >

                        <span
                            class="removed"
                        >
                            ❌
                        </span>


                        <span>

                            ${escapeHtml(
                                crew.role
                            )}

                        </span>


                        <span
                            class="removed"
                        >

                            ${escapeHtml(
                                crew.name
                            )}

                        </span>

                    </div>

                `;

            }
        );


        html += `

            </div>

        `;

    }


    resultBox.innerHTML =
        html;

}


// =========================================================
// ERROR
// =========================================================

function showError(
    message
) {

    resultBox.innerHTML = `

        <div class="notfound">

            ❌ ${message}

        </div>

    `;

}


// =========================================================
// COLUMN LETTER
// =========================================================

function columnLetter(
    index
) {

    if (
        index < 0
    ) {

        return "?";

    }


    let result =
        "";


    let number =
        index + 1;


    while (
        number > 0
    ) {

        const remainder =
            (
                number - 1
            ) % 26;


        result =
            String.fromCharCode(
                65 +
                remainder
            ) +
            result;


        number =
            Math.floor(
                (
                    number - 1
                ) / 26
            );

    }


    return result;

}


// =========================================================
// ESCAPE HTML
// =========================================================

function escapeHtml(
    text
) {

    return String(
        text ?? ""
    )
    .replace(
        /&/g,
        "&amp;"
    )
    .replace(
        /</g,
        "&lt;"
    )
    .replace(
        />/g,
        "&gt;"
    )
    .replace(
        /"/g,
        "&quot;"
    )
    .replace(
        /'/g,
        "&#039;"
    );

}


// =========================================================
// ENTER - DEPARTURE
// =========================================================

if (
    departureInput
) {

    departureInput.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key ===
                "Enter"
            ) {

                event.preventDefault();


                if (
                    arrivalInput
                ) {

                    arrivalInput.focus();

                }

            }

        }
    );

}


// =========================================================
// ENTER - ARRIVAL
// =========================================================

if (
    arrivalInput
) {

    arrivalInput.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key ===
                "Enter"
            ) {

                event.preventDefault();

                checkCrew();

            }

        }
    );

}


function searchCrewMemberFlights() {
    const employeeId = String(memberIdInput?.value ?? "").replace(/\D/g, "");

    if (!flights.length) {
        showError("Vui lòng tải file Crew List trước.");
        return;
    }

    if (!employeeId) {
        showError("Vui lòng nhập mã nhân viên.");
        memberIdInput?.focus();
        return;
    }

    const employeeCodePattern = new RegExp("(^|\\D)" + employeeId + "(?=\\D|$)");
    const matches = flights.filter(flight =>
        Array.isArray(flight.crew) &&
        flight.crew.some(crew => employeeCodePattern.test(String(crew.name ?? "")))
    );

    if (!matches.length) {
        resultBox.innerHTML = `
            <div class="member-search-empty">
                Không tìm thấy mã nhân viên <strong>${escapeHtml(employeeId)}</strong> trong Crew List.
            </div>
        `;
        return;
    }

    matches.sort((a, b) => {
        const aTime = getFlightDateTime(a);
        const bTime = getFlightDateTime(b);
        return Number.isFinite(aTime) && Number.isFinite(bTime) ? aTime - bTime : 0;
    });

    resultBox.innerHTML = `
        <section class="member-search-result">
            <header class="member-search-result-header">
                <div>
                    <h2>CHUYẾN BAY CỦA NHÂN VIÊN ${escapeHtml(employeeId)}</h2>
                    <span>${matches.length} chuyến bay</span>
                </div>
            </header>
            <div class="member-flight-list">
                ${matches.map(flight => `
                    <article class="member-flight-item">
                        <div class="member-flight-topline">
                            <strong>VJ${escapeHtml(String(flight.originalFlight ?? flight.flight).trim())}</strong>
                            <span>${escapeHtml(formatShortDate(flight))}</span>
                        </div>
                        <div class="member-flight-route">${escapeHtml(flight.dep || "—")} → ${escapeHtml(flight.arr || "—")}</div>
                        <div class="member-flight-times">STD ${escapeHtml(formatFlightTime(flight, "std"))} <span>·</span> STA ${escapeHtml(formatFlightTime(flight, "sta"))}</div>
                    </article>
                `).join("")}
            </div>
        </section>
    `;
}
// =========================================================
// CHECK BUTTON
// =========================================================

if (
    checkBtn
) {

    checkBtn.addEventListener(
        "click",
        checkCrew
    );

}


if (memberCheckBtn) {
    memberCheckBtn.addEventListener("click", searchCrewMemberFlights);
}

if (memberIdInput) {
    memberIdInput.addEventListener("input", () => {
        memberIdInput.value = memberIdInput.value.replace(/\D/g, "");
    });
    memberIdInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            searchCrewMemberFlights();
        }
    });
}
// =========================================================
// ONLY NUMBER INPUT
// =========================================================

function onlyNumberInput(
    input
) {

    if (
        !input
    ) {

        return;

    }


    input.addEventListener(
        "input",
        function () {

            this.value =
                this.value.replace(
                    /[^0-9]/g,
                    ""
                );

        }
    );

}


onlyNumberInput(
    departureInput
);

onlyNumberInput(
    arrivalInput
);


// =========================================================
// HAN AIRCRAFT PAIR
// =========================================================
//
// =========================================================

function getBaseAircraftPairs(base) {

    // -----------------------------------------------------
    // ARRIVALS TO HAN
    // -----------------------------------------------------

    const arrivals =
        flights.filter(
            flight => {

                const reg =
                    String(
                        flight.reg ??
                        ""
                    ).trim();


                return (

                    normalizeAirport(
                        flight.arr
                    ) === base

                    &&

                    reg !== ""

                    &&

                    isFinite(
                        getFlightDateTimeByField(
                            flight,
                            "sta"
                        )
                    )

                );

            }
        );


    // -----------------------------------------------------
    // DEPARTURES FROM HAN
    // -----------------------------------------------------

    const departures =
        flights.filter(
            flight => {

                const reg =
                    String(
                        flight.reg ??
                        ""
                    ).trim();


                return (

                    normalizeAirport(
                        flight.dep
                    ) === base

                    &&

                    reg !== ""

                    &&

                    isFinite(
                        getFlightDateTimeByField(
                            flight,
                            "std"
                        )
                    )

                );

            }
        );


    // -----------------------------------------------------
    // SORT ARRIVALS
    // -----------------------------------------------------

    arrivals.sort(
        (
            a,
            b
        ) =>

            getFlightDateTimeByField(
                a,
                "sta"
            )

            -

            getFlightDateTimeByField(
                b,
                "sta"
            )

    );


    // -----------------------------------------------------
    // SORT DEPARTURES
    // -----------------------------------------------------

    departures.sort(
        (
            a,
            b
        ) =>

            getFlightDateTimeByField(
                a,
                "std"
            )

            -

            getFlightDateTimeByField(
                b,
                "std"
            )

    );



    const usedArrivals =
        new Set();


    const results =
        [];


    // -----------------------------------------------------
    // PROCESS EVERY HAN DEPARTURE
    // -----------------------------------------------------

    departures.forEach(
        departure => {

            const departureReg =
                String(
                    departure.reg ??
                    ""
                )
                .trim()
                .toUpperCase();


            const departureTime =
                getFlightDateTimeByField(
                    departure,
                    "std"
                );


            // -------------------------------------------------
            // FIND PREVIOUS ARRIVAL
            // -------------------------------------------------

            const candidates =
                arrivals.filter(
                    arrival => {

                        if (
                            usedArrivals.has(
                                arrival
                            )
                        ) {

                            return false;

                        }


                        const arrivalReg =
                            String(
                                arrival.reg ??
                                ""
                            )
                            .trim()
                            .toUpperCase();


                        if (
                            arrivalReg !==
                            departureReg
                        ) {

                            return false;

                        }


                        const arrivalTime =
                            getFlightDateTimeByField(
                                arrival,
                                "sta"
                            );


                        if (
                            !isFinite(
                                arrivalTime
                            )
                        ) {

                            return false;

                        }


                        return (
                            arrivalTime <
                            departureTime
                        );

                    }
                );


            // -------------------------------------------------
           
            // -------------------------------------------------

            if (
                candidates.length
            ) {

                candidates.sort(
                    (
                        a,
                        b
                    ) =>

                        getFlightDateTimeByField(
                            b,
                            "sta"
                        )

                        -

                        getFlightDateTimeByField(
                            a,
                            "sta"
                        )

                );


                const arrival =
                    candidates[0];


                usedArrivals.add(
                    arrival
                );


                results.push({

                    arrival:
                        arrival,

                    departure:
                        departure,

                    isPair:
                        true

                });

            }


            // -------------------------------------------------
           
            // -------------------------------------------------

            else {

                results.push({

                    arrival:
                        null,

                    departure:
                        departure,

                    isPair:
                        false

                });

            }

        }
    );


    // -----------------------------------------------------
    // FINAL SORT BY DEP / STD
    // -----------------------------------------------------

    results.sort(
        (
            a,
            b
        ) =>

            getFlightDateTimeByField(
                a.departure,
                "std"
            )

            -

            getFlightDateTimeByField(
                b.departure,
                "std"
            )

    );


    return results;

}


// =========================================================
// FORMAT SHORT DATE
// =========================================================

function formatShortDate(
    flight
) {

    if (
        !flight
    ) {

        return "";

    }


    const date =
        parseDate(
            flight.date
        );


    if (
        !date
    ) {

        return String(
            flight.date ??
            ""
        );

    }


    const day =
        String(
            date.day
        ).padStart(
            2,
            "0"
        );


    const monthNames = [

        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec"

    ];


    return (

        day +

        "-" +

        monthNames[
            date.month - 1
        ]

    );

}


// =========================================================
// FORMAT FLIGHT TIME
// =========================================================

function formatFlightTime(
    flight,
    field
) {

    if (
        !flight
    ) {

        return "--:--";

    }


    const value =
        flight[field];


    if (
        value === null ||
        value === undefined ||
        String(
            value
        ).trim() === ""
    ) {

        return "--:--";

    }


    if (
        value instanceof Date
    ) {

        return (

            String(
                value.getHours()
            ).padStart(
                2,
                "0"
            )

            +

            ":"

            +

            String(
                value.getMinutes()
            ).padStart(
                2,
                "0"
            )

        );

    }


    const parsed =
        parseTime(
            value
        );


    if (
        parsed
    ) {

        return (

            String(
                parsed.hour
            ).padStart(
                2,
                "0"
            )

            +

            ":"

            +

            String(
                parsed.minute
            ).padStart(
                2,
                "0"
            )

        );

    }


    return String(
        value
    ).trim();

}


// =========================================================
// FORMAT AIRCRAFT TYPE
// =========================================================

function formatAircraftType(
    value
) {

    let aircraft =
        String(
            value ?? ""
        ).trim();


    if (
        !aircraft
    ) {

        return "";

    }


    if (
        /^\d+$/.test(
            aircraft
        )
    ) {

        aircraft =
            "A" +
            aircraft;

    }


    return aircraft;

}


// =========================================================
// GET CREW SOURCE LABEL
// =========================================================

function getCrewSourceLabel(flight, crew, baseLabel = "HN") {

    const source =
        findSourceForCrew(
            flight,
            crew
        );


    const sourceLabel = source
        ? String(source.flight)
        : baseLabel;

    return sourceLabel === "HN" && baseLabel !== "HN"
        ? baseLabel
        : sourceLabel;

}


// =========================================================
// GET CREW RESULT FOR HAN ROW
// =========================================================
// =========================================================

function getHANCrewResult(arrival, departure, isPair, baseLabel = "HN") {

    if (
        !departure ||
        !departure.crew ||
        !departure.crew.length
    ) {

        return "—";

    }


    // -----------------------------------------------------

    // -----------------------------------------------------

    if (
        !isPair ||
        !arrival
    ) {

        return buildCrewSourceSummary(departure, baseLabel);

    }


    if (
        !arrival.crew ||
        !arrival.crew.length
    ) {

        return buildCrewSourceSummary(departure, baseLabel);

    }


    // -----------------------------------------------------
    // -----------------------------------------------------

    const departureSet =
        new Set(

            departure.crew.map(
                crew =>
                    normalizeName(
                        crew.name
                    )
            )

        );


    const keptCount =
        arrival.crew.filter(
            crew =>
                departureSet.has(
                    normalizeName(
                        crew.name
                    )
                )
        ).length;


    const totalArrivalCrew =
        arrival.crew.length;


    const keptPercent =
        totalArrivalCrew > 0
            ? (
                keptCount /
                totalArrivalCrew
            ) * 100
            : 0;


    // -----------------------------------------------------

    // -----------------------------------------------------

    if (
        keptPercent > 50
    ) {

        return "X";

    }


    // -----------------------------------------------------
    // -----------------------------------------------------

    return buildCrewSourceSummary(departure, baseLabel);

}


// =========================================================
// BUILD CREW SOURCE SUMMARY
// =========================================================

function buildCrewSourceSummary(flight, baseLabel = "HN") {

    if (
        !flight ||
        !flight.crew ||
        !flight.crew.length
    ) {
        return "—";
    }


    let hasBaseCrew = false;



    const sourceGroups =
        new Map();


    flight.crew.forEach(
        crew => {

            const source =
                getCrewSourceLabel(
                    flight,
                    crew,
                    baseLabel
                );


            /*
            
             */
            if (
                source === baseLabel
            ) {

                hasBaseCrew = true;

                return;

            }


            /*
            
             */
            let role =
                String(
                    crew.role ?? ""
                ).trim();


           
            if (
                role.includes("/")
            ) {

                role =
                    role
                    .split("/")[0]
                    .trim();

            }


            if (
                !role
            ) {

                role = "CREW";

            }


            /*
            
             */
            if (
                !sourceGroups.has(source)
            ) {

                sourceGroups.set(
                    source,
                    new Map()
                );

            }


            const roleGroups =
                sourceGroups.get(source);


            /*
            
             */
            if (
                !roleGroups.has(role)
            ) {

                roleGroups.set(
                    role,
                    0
                );

            }


            roleGroups.set(
                role,
                roleGroups.get(role) + 1
            );

        }
    );


    /*
     * ---------------------------------------------------
     */

    if (
        !hasBaseCrew &&
        sourceGroups.size === 1
    ) {

        return Array.from(
            sourceGroups.keys()
        )[0];

    }


    /*
     * ---------------------------------------------------
     */

    const parts = [];

if (hasBaseCrew) {
    parts.push(baseLabel);
}

sourceGroups.forEach(
    (roleGroups, source) => {

        const roleParts = [];

        roleGroups.forEach(
            (count, role) => {
                roleParts.push(
                    count + role
                );
            }
        );

        parts.push(
            roleParts.join("/") +
            " " +
            source
        );
    }
);

return parts.length
    ? parts.join("\n")
    : "—";

    /*
    
     */
    sourceGroups.forEach(
        (
            roleGroups,
            source
        ) => {

            const roleParts =
                [];


            /*
             
             */
            roleGroups.forEach(
                (
                    count,
                    role
                ) => {

                    roleParts.push(
                        count + role
                    );

                }
            );


            /*
             
             */

            parts.push(
                roleParts.join("/") +
                " " +
                source
            );

        }
    );


    /*
     
     */

    return parts.length
        ? parts.join(" + ")
        : "—";

}


// =========================================================
// SHOW HAN AIRCRAFT PAIRS
// =========================================================

function getScheduleDateKey(flight) {
    const date = parseDate(flight?.date);
    return date ? date.year * 10000 + date.month * 100 + date.day : null;
}

function isDepartureInTimeRange(departure, range, firstDateKey) {
    if (!range || range === "all") return true;

    const time = parseTime(departure?.std);
    if (!time) return false;

    const minutes = time.hour * 60 + time.minute;
    const dateKey = getScheduleDateKey(departure);

    if (range === "before12") {
        return minutes < 12 * 60 && dateKey === firstDateKey;
    }
    if (range === "12to20") {
        return minutes >= 12 * 60 && minutes < 20 * 60;
    }
    if (range === "after20") {
        const afterMidnightCarryover =
            minutes < 12 * 60 && dateKey !== null && firstDateKey !== null && dateKey > firstDateKey;
        return minutes >= 20 * 60 || afterMidnightCarryover;
    }

    return true;
}
function showBaseAircraftPairs() {

    const selectedBases = getSelectedBases();
    const base = selectedBases.join(" + ");

    if (
        !flights ||
        !flights.length
    ) {

        showError(
            "Vui lòng tải file Crew List trước."
        );

        return;

    }


    const selectedTimeRanges = getSelectedTimeRanges();

    const timeLabel = selectedTimeRanges.includes("all")
        ? "ALL"
        : Array.from(scheduleTimeSelect.selectedOptions)
            .filter(option => option.value !== "all")
            .map(option => option.textContent)
            .join(" + ");

    const allResults = selectedBases.flatMap(selectedBase =>
        getBaseAircraftPairs(selectedBase)
    );

    const scheduleDateKeys = allResults
        .map(item => getScheduleDateKey(item.departure))
        .filter(key => key !== null);

    const firstDateKey = scheduleDateKeys.length ? Math.min(...scheduleDateKeys) : null;

    const results = allResults.filter(item =>
        selectedTimeRanges.includes("all") ||
        selectedTimeRanges.some(range =>
            isDepartureInTimeRange(item.departure, range, firstDateKey)
        )
    );


    if (
        !results.length
    ) {

        resultBox.innerHTML = `

            <div
                class="han-pair-empty"
            >

                Không tìm thấy chuyến bay
                xuất phát từ ${escapeHtml(base)} trong khung giờ ${escapeHtml(timeLabel)}.

            </div>

        `;

        return;

    }


    let rowsHtml =
        "";


    let pairCount =
        0;


    let singleCount =
        0;


    results.forEach(
        item => {

            const arrival =
                item.arrival;


            const departure =
                item.departure;


            if (
                item.isPair
            ) {

                pairCount++;

            }
            else {

                singleCount++;

            }


            // -------------------------------------------------
            
            // -------------------------------------------------

            const date =
                formatShortDate(
                    departure
                );


            const departureFlight =
                "VJ" +
                departure.flight;


            // -------------------------------------------------
            
            // -------------------------------------------------

            const crewDisplay =
                getHANCrewResult(arrival, departure, item.isPair, normalizeAirport(departure.dep) === "HAN" ? "HN" : normalizeAirport(departure.dep));


            let flightDisplay =
                departureFlight;


            let routeDisplay =
                departure.dep +
                "-" +
                departure.arr;


            let arrTime =
                "--:--";


            // -------------------------------------------------
            
            // -------------------------------------------------

            if (
                arrival
            ) {

                const arrivalFlight =
                    "VJ" +
                    arrival.flight;


                flightDisplay =
                    arrivalFlight +
                    " / " +
                    departureFlight;


                routeDisplay =
                    arrival.dep +
                    "-" +
                    arrival.arr +
                    " / " +
                    departure.dep +
                    "-" +
                    departure.arr;


                arrTime =
                    formatFlightTime(
                        arrival,
                        "sta"
                    );

            }


            // -------------------------------------------------
            // DEP TIME
            // -------------------------------------------------

            const depTime =
                formatFlightTime(
                    departure,
                    "std"
                );


            // -------------------------------------------------
            // TYPE
            // -------------------------------------------------

            const type =
                String(
                    departure.type ??
                    ""
                ).trim()

                ||

                String(
                    arrival
                        ? arrival.type
                        : ""
                ).trim();


            // -------------------------------------------------
            // REG
            // -------------------------------------------------

            const reg =
                String(
                    departure.reg ??
                    ""
                ).trim();


            // -------------------------------------------------
            // AIRCRAFT TYPE
            // -------------------------------------------------

            const aircraft =
                formatAircraftType(
                    departure.aircraft
                )

                ||

                formatAircraftType(
                    arrival
                        ? arrival.aircraft
                        : ""
                );


            rowsHtml += `

                <tr>

                    <td>
                        ${escapeHtml(
                            date
                        )}
                    </td>


                    <td
                        class="han-pair-crew"
                    >
                        ${escapeHtml(
                            crewDisplay
                        )}
                    </td>


                    <td class="han-pair-flight">
    <span>${escapeHtml(arrival ? "VJ" + arrival.flight + " / " : "")}</span><span
        class="flight-hover-target"
        data-flight="${escapeHtml(String(departure.flight))}"
        data-date="${escapeHtml(String(departure.date ?? ""))}"
        data-dep="${escapeHtml(String(departure.dep ?? ""))}"
        style="cursor:pointer;text-decoration:none;"
    >${escapeHtml("VJ" + String(departure.originalFlight ?? departure.flight).trim())}</span>
</td>


                    <td
                        class="han-pair-route"
                    >

                        ${escapeHtml(
                            routeDisplay
                        )}

                    </td>


                    <td>

                        ${escapeHtml(
                            type
                        )}

                    </td>


                    <td
                        class="han-pair-reg"
                    >

                        ${escapeHtml(
                            reg
                        )}

                    </td>


                    <td>

                        ${escapeHtml(
                            aircraft
                        )}

                    </td>


                    <td
                        class="han-pair-arr"
                    >

                        ${escapeHtml(
                            arrTime
                        )}

                    </td>


                    <td
                        class="han-pair-dep"
                    >

                        ${escapeHtml(
                            depTime
                        )}

                    </td>

                </tr>

            `;

        }
    );


    // =====================================================
    // RESULT TABLE
    // =====================================================

    resultBox.innerHTML = `

        <div
            class="han-pair-result"
        >

            <div
                class="han-pair-summary"
            >

                ✈️ CÁC CHUYẾN BAY
                XUẤT PHÁT TỪ ${escapeHtml(base)}<br><small>KHUNG GIỜ: ${escapeHtml(timeLabel)}</small>

                <br>

                <strong>
                    ${results.length}
                </strong>
                chuyến

                &nbsp; | &nbsp;

                <strong>
                    ${pairCount}
                </strong>
                cặp

                &nbsp; | &nbsp;

                <strong>
                    ${singleCount}
                </strong>
                chuyến không có ARR trước đó

            </div>


            <table
                class="han-pair-table"
            >

                <thead>

                    <tr>

                        <th>
                            Date
                        </th>

                        <th>
                            Crew
                        </th>

                        <th>
                            Flight
                        </th>

                        <th>
                            Route
                        </th>

                        <th>
                            Type
                        </th>

                        <th>
                            A/C Regn
                        </th>

                        <th>
                            A/C Type
                        </th>

                        <th>
                            ARR
                        </th>

                        <th>
                            DEP
                        </th>

                    </tr>

                </thead>


                <tbody>

                    ${rowsHtml}

                </tbody>

            </table>

        </div>

    `;

}


// =========================================================
// FLIGHT ARRIVAL TOOLTIP - FIXED VERSION
// =========================================================

(function initFlightArrivalTooltip() {
    if (window.flightArrivalTooltipInitialized) return;
    window.flightArrivalTooltipInitialized = true;

    const tooltip = document.createElement("div");
    tooltip.id = "flightArrivalTooltip";
    tooltip.style.cssText = `
        display:none;
        position:fixed;
        z-index:2147483647;
        min-width:220px;
        max-width:320px;
        max-height:70vh;
        overflow:auto;
        padding:12px 15px;
        background:#17212b;
        color:white;
        border:1px solid #64748b;
        border-radius:8px;
        box-shadow:0 8px 25px rgba(0,0,0,.4);
        font:13px/1.6 Arial,sans-serif;
        pointer-events:none;
    `;
    document.body.appendChild(tooltip);

    function findTargetFlight(target) {
        const number = normalizeFlightNumber(target.dataset.flight || "");
        const dateValue = (target.dataset.date || "").trim();
        const dep = normalizeAirport(target.dataset.dep || "");
        const matches = flights.filter(flight => normalizeFlightNumber(flight.flight) === number);

        return matches.find(flight =>
            String(flight.date ?? "").trim() === dateValue &&
            (!dep || normalizeAirport(flight.dep) === dep)
        ) || matches.find(flight =>
            String(flight.date ?? "").trim() === dateValue
        ) || (matches.length === 1 ? matches[0] : null);
    }

    function showTooltip(target, event) {
        const row = target.closest("tr");
        const crewText = row?.querySelector(".han-pair-crew")?.textContent || "";
        const dateValue = target.dataset.date || "";
        const numbers = [...crewText.matchAll(/\b(?:VJ)?(\d{2,4})\b/gi)]
            .map(match => normalizeFlightNumber(match[1]))
            .filter((value, index, array) => value && array.indexOf(value) === index);
        const targetFlight = findTargetFlight(target);

        const details = numbers.map(number => {
            const matches = flights.filter(flight => normalizeFlightNumber(flight.flight) === number);
            const flight = matches.find(item =>
                String(item.date ?? "").trim() === dateValue.trim()
            ) || (matches.length === 1 ? matches[0] : null);

            const time = flight
                ? (formatFlightTime(flight, "eta") !== "--:--"
                    ? formatFlightTime(flight, "eta")
                    : formatFlightTime(flight, "sta"))
                : "Không tìm thấy";
            const route = flight ? `${flight.dep || ""} → ${flight.arr || ""}` : "";
            return { number, time, route };
        });

        const showCrewRoster = numbers.length === 0 && targetFlight?.crew?.length;
        const title = showCrewRoster
            ? `TỔ ${normalizeAirport(targetFlight.dep) || (baseSelect?.value || "HAN")}`
            : (details.length ? "FLIGHT ARRIVAL INFORMATION" : "THÔNG TIN TỔ BAY");
        const body = details.length
            ? details.map(item => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:15px;padding:6px 0;border-top:1px solid #475569">
                    <div><strong>VJ${escapeHtml(item.number)}</strong><div style="font-size:11px;color:#cbd5e1">${escapeHtml(item.route)}</div></div>
                    <strong style="color:#86efac">${escapeHtml(item.time)}</strong>
                </div>
            `).join("")
            : showCrewRoster
                ? targetFlight.crew.map(member => `
                    <div style="display:flex;gap:10px;padding:5px 0;border-top:1px solid #475569">
                        <strong style="min-width:34px;color:#7dd3fc">${escapeHtml(member.role || "")}</strong>
                        <span>${escapeHtml(member.name || "")}</span>
                    </div>
                `).join("")
                : `<div>${targetFlight ? "Không có dữ liệu tổ bay cho chuyến này." : "Không tìm thấy thông tin chuyến bay."}</div>`;

        tooltip.innerHTML = `
            <div style="font-weight:bold;font-size:13px;margin-bottom:8px;color:#7dd3fc">${escapeHtml(title)}</div>
            ${body}
            ${details.length ? `<div style="margin-top:8px;font-size:10px;color:#94a3b8">ETA ưu tiên, nếu trống sử dụng STA</div>` : ""}
        `;
        tooltip.style.display = "block";

        const rect = target.getBoundingClientRect();
        const x = (event.clientX || rect.left) + 15;
        const y = (event.clientY || rect.bottom) + 8;
        const tipRect = tooltip.getBoundingClientRect();
        tooltip.style.left = Math.max(5, Math.min(x, window.innerWidth - tipRect.width - 10)) + "px";
        tooltip.style.top = Math.max(5, Math.min(y, window.innerHeight - tipRect.height - 10)) + "px";
    }

    document.addEventListener("click", event => {
        const target = event.target.closest?.(".flight-hover-target");
        if (target && resultBox.contains(target)) {
            event.stopPropagation();
            showTooltip(target, event);
            return;
        }
        tooltip.style.display = "none";
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") tooltip.style.display = "none";
    });
})();
// HAN PAIR BUTTON EVENT
// =========================================================

if (
    hanPairBtn
) {

    hanPairBtn.addEventListener(
        "click",
        showBaseAircraftPairs
    );

}






