// Shared State & Module Loader for ProcurePredict
window.ProcurePredictState = {
    rawCsvText: "",
    fileName: "dataset_cleaned.csv",
    totalRows: 0,
    validRows: 0,
    anomalyRows: 0,
    completenessPct: 0,
    records: [],
    anomaliesList: [],
    edaCharts: {
        trend: null,
        donut: null,
        xaiImportance: null
    }
};

function parseCurrencyValue(val) {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9.-]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
}

function formatRupiahCompact(num) {
    if (!num || isNaN(num)) return "Rp 0";
    if (Math.abs(num) >= 1e9) {
        return "Rp " + (num / 1e9).toFixed(1).replace('.', ',') + " M";
    }
    if (Math.abs(num) >= 1e6) {
        return "Rp " + (num / 1e6).toFixed(1).replace('.', ',') + " Jt";
    }
    return "Rp " + num.toLocaleString('id-ID');
}

function getField(row, candidates) {
    const keys = Object.keys(row || {});
    for (const cand of candidates) {
        const foundKey = keys.find(k => k.toLowerCase().trim() === cand.toLowerCase());
        if (foundKey !== undefined && row[foundKey] !== null && row[foundKey] !== undefined && String(row[foundKey]).trim() !== "") {
            return row[foundKey];
        }
    }
    return "";
}

async function loadModuleHTML(moduleName) {
    const containerMap = {
        validation: 'tab-validation',
        eda: 'tab-eda',
        ml: 'tab-ml'
    };
    const fileMap = {
        validation: 'modules/modul1.html',
        eda: 'modules/modul2.html',
        ml: 'modules/modul3.html'
    };

    const targetId = containerMap[moduleName];
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;

    if (targetEl.dataset.loaded === "true") {
        onModuleActivated(moduleName);
        return;
    }

    try {
        const res = await fetch(fileMap[moduleName]);
        if (!res.ok) throw new Error(`Gagal memuat ${fileMap[moduleName]}`);
        const html = await res.text();
        targetEl.innerHTML = html;
        targetEl.dataset.loaded = "true";

        // Eksekusi ulang tag <script> di dalam modul yang baru dimuat
        const scripts = targetEl.querySelectorAll('script');
        scripts.forEach(oldScript => {
            const newScript = document.createElement('script');
            if (oldScript.src) {
                newScript.src = oldScript.src;
            } else {
                newScript.textContent = oldScript.textContent;
            }
            document.body.appendChild(newScript);
        });

        onModuleActivated(moduleName);
    } catch (err) {
        targetEl.innerHTML = `
            <div class="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-2xl text-sm space-y-2">
                <p class="font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Tidak dapat memuat <code>${fileMap[moduleName]}</code> via fetch()</p>
                <p class="text-xs">Jika Anda membuka <code>index.html</code> langsung menggunakan protokol <code>file://</code>, jalankan server lokal (misalnya <code>python -m http.server</code> atau Live Server di VS Code) agar modul terpisah dapat dimuat dengan normal.</p>
            </div>
        `;
    }
}

function onModuleActivated(moduleName) {
    if (moduleName === 'eda' && typeof window.updateEDAModule === 'function') {
        window.updateEDAModule();
    } else if (moduleName === 'ml' && typeof window.updateMLModule === 'function') {
        window.updateMLModule();
    }
}

async function switchTab(tabId) {
    const tabs = ['validation', 'eda', 'ml'];
    tabs.forEach(t => {
        const el = document.getElementById('tab-' + t);
        const nav = document.getElementById('nav-' + t);
        if (el) el.classList.add('hidden');
        if (nav && !nav.disabled) {
            nav.className = "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-slate-400 hover:bg-slate-800 hover:text-white";
        }
    });

    const activeEl = document.getElementById('tab-' + tabId);
    const activeNav = document.getElementById('nav-' + tabId);

    if (activeEl) activeEl.classList.remove('hidden');
    if (activeNav && !activeNav.disabled) {
        activeNav.className = "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all bg-blue-600 text-white shadow-lg shadow-blue-900/50";
    }

    const breadcrumb = document.getElementById('breadcrumb-title');
    const topbarTitle = document.getElementById('topbar-title');

    if (tabId === 'validation') {
        if (breadcrumb) breadcrumb.innerText = 'Validasi & Unggah Data';
        if (topbarTitle) topbarTitle.innerText = 'Modul 1: Ingesti & Validasi Pipeline';
    } else if (tabId === 'eda') {
        if (breadcrumb) breadcrumb.innerText = 'Analisis Eksploratif (EDA)';
        if (topbarTitle) topbarTitle.innerText = 'Modul 2: Eksplorasi Data & Sebaran Anggaran';
    } else if (tabId === 'ml') {
        if (breadcrumb) breadcrumb.innerText = 'Prediksi Risiko ML';
        if (topbarTitle) topbarTitle.innerText = 'Modul 3: Prediksi Risiko & Machine Learning';
    }

    await loadModuleHTML(tabId);
}

window.sendDataToMLModule = async function() {
    const state = window.ProcurePredictState;
    if (!state.records || state.records.length === 0) {
        alert('Peringatan: Belum ada file CSV yang diunggah di Modul 1! Silakan unggah file terlebih dahulu.');
        await switchTab('validation');
        return;
    }
    await switchTab('ml');
    if (typeof window.updateMLModule === 'function') {
        window.updateMLModule();
    }
};

document.addEventListener("DOMContentLoaded", async () => {
    await switchTab('validation');
});
