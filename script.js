// --- VÁLTOZÓK ÉS BETÖLTÉS ---
let totalMinutes = parseInt(localStorage.getItem('totalMinutes')) || 0;
let dailyGoal = parseInt(localStorage.getItem('dailyGoal')) || 120;
let seconds = 0;
let timerInterval = null;

window.onload = () => {
    // Adatok betöltése
    const savedTable = localStorage.getItem('historyTable');
    if (savedTable) document.getElementById('history-table').innerHTML = savedTable;
    document.getElementById('daily-goal-input').value = dailyGoal;

    // Téma betöltése
    const savedTheme = localStorage.getItem('selectedTheme') || 'dark';
    document.getElementById('theme-select').value = savedTheme;
    changeTheme(savedTheme);

    refreshUI();
};

// --- TÉMA VÁLTÁSA ---
function changeTheme(themeName) {
    document.body.classList.remove('light', 'hacker', 'purple', 'forest');
    if (themeName !== 'dark') document.body.classList.add(themeName);
    localStorage.setItem('selectedTheme', themeName);
}

// --- STOPPER ---
const timerDisplay = document.getElementById('stopwatch-display');
const startBtn = document.getElementById('start-btn');

startBtn.addEventListener('click', () => {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        startBtn.innerText = "Folytat";
    } else {
        startBtn.innerText = "Megállít";
        timerInterval = setInterval(() => {
            seconds++;
            let hrs = Math.floor(seconds / 3600);
            let mins = Math.floor((seconds % 3600) / 60);
            let secs = seconds % 60;
            timerDisplay.innerText = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }, 1000);
    }
});

document.getElementById('reset-btn').addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    seconds = 0;
    timerDisplay.innerText = "00:00:00";
    startBtn.innerText = "Rajt";
});

document.getElementById('transfer-btn').addEventListener('click', () => {
    document.getElementById('duration-input').value = Math.floor(seconds / 60);
});

// --- ADATKEZELÉS ---
function saveData() {
    localStorage.setItem('totalMinutes', totalMinutes);
    localStorage.setItem('dailyGoal', dailyGoal);
    localStorage.setItem('historyTable', document.getElementById('history-table').innerHTML);
}

function updateGoal() {
    const val = document.getElementById('daily-goal-input').value;
    if (val > 0) {
        dailyGoal = parseInt(val);
        refreshUI();
        saveData();
    }
}

function addEntry() {
    const subject = document.getElementById('subject-input').value;
    const duration = parseInt(document.getElementById('duration-input').value);

    if (!subject || isNaN(duration) || duration <= 0) return alert("Helytelen adatok!");

    const table = document.getElementById('history-table');
    const date = new Date().toLocaleDateString('hu-HU');
    
    const row = `<tr>
        <td>${date}</td>
        <td>${subject}</td>
        <td>${duration} perc</td>
        <td><button onclick="deleteRow(this, ${duration})" style="background:none; color:red; cursor:pointer; border:none;">❌</button></td>
    </tr>`;

    table.innerHTML = row + table.innerHTML;
    totalMinutes += duration;
    
    refreshUI();
    saveData();
    document.getElementById('subject-input').value = "";
    document.getElementById('duration-input').value = "";
}

function deleteRow(btn, mins) {
    btn.closest('tr').remove();
    totalMinutes -= mins;
    refreshUI();
    saveData();
}

function refreshUI() {
    document.getElementById('total-display').innerText = totalMinutes + " p";
    document.getElementById('goal-info-text').innerText = `${totalMinutes}/${dailyGoal} perc`;
    let percent = Math.min((totalMinutes / dailyGoal) * 100, 100);
    document.getElementById('goal-percent-text').innerText = Math.round(percent) + "%";
    document.getElementById('progress-bar').style.width = percent + "%";
}

// --- PDF EXPORT (Ékezetbarát) ---
function exportToPDF() {
    console.log("PDF generálás indítása...");

    // 1. Megkeressük a táblázat sorait
    const historyTable = document.getElementById('history-table');
    const rows = historyTable ? historyTable.querySelectorAll("tr") : [];

    if (rows.length === 0) {
        alert("Nincs adat a táblázatban, amit exportálhatnék!");
        return;
    }

    // 2. Létrehozunk egy virtuális elemet a PDF-nek (fehér háttérrel)
    const element = document.createElement('div');
    element.style.padding = '20px';
    element.style.backgroundColor = 'white';
    element.style.color = 'black';
    element.style.fontFamily = 'Arial, sans-serif';

    // 3. Összeállítjuk a táblázat tartalmát (csak a szöveget, gombok nélkül)
    let tableRowsHTML = "";
    rows.forEach(tr => {
        const cells = tr.querySelectorAll("td");
        if (cells.length >= 3) {
            tableRowsHTML += `
                <tr>
                    <td style="border: 1px solid #ccc; padding: 8px;">${cells[0].innerText}</td>
                    <td style="border: 1px solid #ccc; padding: 8px;">${cells[1].innerText}</td>
                    <td style="border: 1px solid #ccc; padding: 8px;">${cells[2].innerText}</td>
                </tr>`;
        }
    });

    // 4. A PDF végső HTML szerkezete
    element.innerHTML = `
        <h1 style="text-align: center; color: #4B0082;">Tanulási Napló Jelentés</h1>
        <p style="text-align: center;">Készült: ${new Date().toLocaleString('hu-HU')}</p>
        <hr>
        <p><strong>Összes tanulási idő:</strong> ${totalMinutes} perc</p>
        <p><strong>Napi cél:</strong> ${dailyGoal} perc</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <thead>
                <tr style="background-color: #f2f2f2;">
                    <th style="border: 1px solid #ccc; padding: 10px; text-align: left;">DÁTUM</th>
                    <th style="border: 1px solid #ccc; padding: 10px; text-align: left;">TANTÁRGY</th>
                    <th style="border: 1px solid #ccc; padding: 10px; text-align: left;">IDŐ</th>
                </tr>
            </thead>
            <tbody>
                ${tableRowsHTML}
            </tbody>
        </table>
    `;

    // 5. PDF beállítások és mentés
    const opt = {
        margin:       10,
        filename:     'tanulasi_naplo.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // FONTOS: Megvárjuk, amíg a könyvtár tényleg lefut
    html2pdf().from(element).set(opt).save()
        .then(() => console.log("PDF sikeresen elmentve!"))
        .catch(err => console.error("PDF hiba:", err));
}
function updateClock() {
    const now = new Date();
    
    // Idő formázása (ÓÓ:PP:MM)
    const timeString = now.toLocaleTimeString('hu-HU', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
    });
    
    // Dátum formázása (ÉÉÉÉ. HH. NN.)
    const dateString = now.toLocaleDateString('hu-HU', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit' 
    });

    document.getElementById('clock-time').textContent = timeString;
    document.getElementById('clock-date').textContent = dateString;
}

// Indítás és frissítés másodpercenként
setInterval(updateClock, 1000);
updateClock();


// 1. Üzenetek listája
const motivations = {
    0: "Induljon a mai menet! 🚀",
    10: "Szép kezdés, csak így tovább! ✨",
    25: "Már a negyede megvan, ne állj meg! 💪",
    40: "Majdnem a felénél vagy, remek tempó! 🔥",
    50: "Féltávnál vagy! Most jön a neheze, de bírod! 🏆",
    60: "Már többet tettél meg, mint ami hátravan! ⚡",
    75: "A célvonal már látszik! Koncentrálj! 🎯",
    90: "Már csak egy karnyújtásnyira a siker! 🌟",
    100: "Gratulálok! Ma is bajnok voltál! 👑"
};

function refreshUI() {
    // Kijelzők frissítése
    document.getElementById('total-display').innerText = totalMinutes + " p";
    document.getElementById('goal-info-text').innerText = `${totalMinutes}/${dailyGoal} perc`;
    
    // Százalék kiszámítása (biztosítjuk, hogy szám legyen)
    let curMins = parseInt(totalMinutes);
    let goalMins = parseInt(dailyGoal);
    let percent = goalMins > 0 ? Math.min((curMins / goalMins) * 100, 100) : 0;
    
    // Csík és százalék szöveg frissítése
    document.getElementById('goal-percent-text').innerText = Math.round(percent) + "%";
    document.getElementById('progress-bar').style.width = percent + "%";

    // --- MOTIVÁCIÓ FRISSÍTÉSE ---
    const display = document.getElementById('motivation-display');
    if (display) {
        let activeText = motivations[0];
        
        // Végigmegyünk a szinteken és megkeressük a legnagyobbat, amit elértünk
        const levels = Object.keys(motivations).map(Number).sort((a, b) => a - b);
        
        levels.forEach(level => {
            if (percent >= level) {
                activeText = motivations[level];
            }
        });

        display.innerText = `"${activeText}"`;
        console.log("Aktuális motiváció:", activeText); // Ez segít látni a konzolban, ha változik
    }
}
function clearAllHistory() {
    // Biztonsági kérdés, hogy ne legyen véletlen törlés
    if (confirm("Biztosan törölni szeretnéd az összes eddigi bejegyzést? Ezt nem lehet visszavonni!")) {
        
        // 1. Táblázat kiürítése
        document.getElementById('history-table').innerHTML = "";
        
        // 2. Számláló nullázása
        totalMinutes = 0;
        
        // 3. UI frissítése (hogy a progress bar és a motiváció is nullázódjon)
        refreshUI();
        
        // 4. Mentés a localStorage-ba
        saveData();
        
        alert("Előzmények sikeresen törölve!");
    }
}