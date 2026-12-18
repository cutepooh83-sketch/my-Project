const STORAGE_KEYS = {
  SETTINGS: "soil_shift_settings_v2",
  MEMOS: "soil_shift_memos_v1",
  CUSTOM_HOLIDAYS: "soil_shift_custom_holidays_v1",
  IMPORTED_HOLIDAYS: "soil_shift_imported_holidays_v1",
  LAST_ALARM: "soil_shift_last_alarm_v1",
  VIEW_MODE: "soil_shift_view_mode_v1"
};

const TEAMS = ["A", "B", "C", "D"];
const DEFAULT_OFFSETS = { A: 0, B: 2, C: 4, D: 6 };
const WEEKDAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];

// 주주휴휴야야휴휴 8일 주기
const SHIFT_CYCLE = [
  { code: "주", shortLabel: "주1", name: "주간 근무", detail: "주간 1일차", category: "day", css: "shift-day" },
  { code: "주", shortLabel: "주2", name: "주간 근무", detail: "주간 2일차", category: "day", css: "shift-day" },
  { code: "휴", shortLabel: "휴", name: "주간오프", detail: "주간오프 1일차 (휴무)", category: "off", css: "shift-off2" },
  { code: "휴", shortLabel: "휴", name: "주간오프", detail: "주간오프 2일차 (휴무)", category: "off", css: "shift-off2" },
  { code: "야", shortLabel: "야1", name: "야간 근무", detail: "야간 1일차", category: "night", css: "shift-night" },
  { code: "야", shortLabel: "야2", name: "야간 근무", detail: "야간 2일차", category: "night", css: "shift-night" },
  { code: "휴", shortLabel: "휴", name: "야간오프", detail: "야간오프 1일차 (휴무)", category: "off", css: "shift-off2" },
  { code: "휴", shortLabel: "휴", name: "야간오프", detail: "야간오프 2일차 (휴무)", category: "off", css: "shift-off2" }
];

const HOLIDAY_TYPE_LABELS = {
  statutory: "법정공휴일",
  substitute: "대체공휴일",
  temporary: "임시공휴일"
};

// 2026-12-17 기준 C조(시차 4)가 주간오프 2일차(index 3)가 되도록 기준일 2026-12-10 설정
const DEFAULT_ALARMS = {
  masterEnabled: true,
  day: [{ id: "day-1", enabled: false, time: "05:30", label: "기상" }],
  night: [{ id: "night-1", enabled: false, time: "17:30", label: "출근 준비" }],
  off: [{ id: "off-1", enabled: false, time: "09:00", label: "기상" }]
};

const DEFAULT_SETTINGS = {
  team: "C",
  baseDate: "2026-12-10",
  offsets: { ...DEFAULT_OFFSETS },
  alarms: structuredClone(DEFAULT_ALARMS)
};

function loadViewMode() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.VIEW_MODE);
    return saved === "all" ? "all" : "my";
  } catch {
    return "my";
  }
}

const state = {
  settings: loadSettings(),
  memos: loadJson(STORAGE_KEYS.MEMOS, {}),
  baseHolidays: [],
  customHolidays: loadJson(STORAGE_KEYS.CUSTOM_HOLIDAYS, []),
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(), // 0-11
  pickerYear: new Date().getFullYear(),
  isMonthPickerOpen: false,
  viewMode: loadViewMode(), // "my" | "all"
  activeFilter: null, // "day" | "night" | "off" | null
  selectedDateStr: formatDateStr(new Date()),
  editingHolidayIndex: -1,
  draftAlarms: null,
  deferredPrompt: null,
  audioCtx: null,
  alarmIntervalId: null
};

const els = {
  teamTabs: document.querySelectorAll(".team-tab"),
  todayDateLabel: document.getElementById("todayDateLabel"),
  todayShiftBadge: document.getElementById("todayShiftBadge"),
  todayShiftTitle: document.getElementById("todayShiftTitle"),
  todaySubInfo: document.getElementById("todaySubInfo"),
  upcomingStrip: document.getElementById("upcomingStrip"),
  jumpTodayBtn: document.getElementById("jumpTodayBtn"),
  prevMonthBtn: document.getElementById("prevMonthBtn"),
  nextMonthBtn: document.getElementById("nextMonthBtn"),
  monthTitle: document.getElementById("monthTitle"),
  monthPickerTrigger: document.getElementById("monthPickerTrigger"),
  monthPickerPanel: document.getElementById("monthPickerPanel"),
  pickerPrevYearBtn: document.getElementById("pickerPrevYearBtn"),
  pickerNextYearBtn: document.getElementById("pickerNextYearBtn"),
  pickerYearLabel: document.getElementById("pickerYearLabel"),
  pickerMonthGrid: document.getElementById("pickerMonthGrid"),
  monthSummary: document.getElementById("monthSummary"),
  viewModeBtns: document.querySelectorAll(".view-mode-btn"),
  legendFilterBtns: document.querySelectorAll(".legend-filter"),
  calendarGrid: document.getElementById("calendarGrid"),
  mainMemoCount: document.getElementById("mainMemoCount"),
  mainMemoList: document.getElementById("mainMemoList"),
  quickAddMemoBtn: document.getElementById("quickAddMemoBtn"),
  alarmStatusDot: document.getElementById("alarmStatusDot"),
  alarmStatusFooter: document.getElementById("alarmStatusFooter"),
  quickMasterAlarmBtn: document.getElementById("quickMasterAlarmBtn"),
  installBtn: document.getElementById("installBtn"),
  pwaGuideBtn: document.getElementById("pwaGuideBtn"),

  dayModal: document.getElementById("dayModal"),
  dayModalTitle: document.getElementById("dayModalTitle"),
  dayModalHoliday: document.getElementById("dayModalHoliday"),
  modalShiftBadge: document.getElementById("modalShiftBadge"),
  modalShiftName: document.getElementById("modalShiftName"),
  modalAlarmInfo: document.getElementById("modalAlarmInfo"),
  allTeamsGrid: document.getElementById("allTeamsGrid"),
  memoInput: document.getElementById("memoInput"),
  memoSavedHint: document.getElementById("memoSavedHint"),
  quickTags: document.getElementById("quickTags"),
  saveMemoBtn: document.getElementById("saveMemoBtn"),
  deleteMemoBtn: document.getElementById("deleteMemoBtn"),

  settingsModal: document.getElementById("settingsModal"),
  openSettingsBtn: document.getElementById("openSettingsBtn"),
  settingTeam: document.getElementById("settingTeam"),
  settingBaseDate: document.getElementById("settingBaseDate"),
  quickTodayStage: document.getElementById("quickTodayStage"),
  applyQuickSyncBtn: document.getElementById("applyQuickSyncBtn"),
  offsetA: document.getElementById("offsetA"),
  offsetB: document.getElementById("offsetB"),
  offsetC: document.getElementById("offsetC"),
  offsetD: document.getElementById("offsetD"),
  resetOffsetsBtn: document.getElementById("resetOffsetsBtn"),
  notifPermStatus: document.getElementById("notifPermStatus"),
  requestNotifBtn: document.getElementById("requestNotifBtn"),
  alarmMasterEnabled: document.getElementById("alarmMasterEnabled"),
  alarmMasterBadge: document.getElementById("alarmMasterBadge"),
  alarmCategoriesWrap: document.getElementById("alarmCategoriesWrap"),
  alarmListDay: document.getElementById("alarmListDay"),
  alarmListNight: document.getElementById("alarmListNight"),
  alarmListOff: document.getElementById("alarmListOff"),
  testAlarmBtn: document.getElementById("testAlarmBtn"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),

  holidayModal: document.getElementById("holidayModal"),
  openHolidayBtn: document.getElementById("openHolidayBtn"),
  customHolidayDate: document.getElementById("customHolidayDate"),
  customHolidayName: document.getElementById("customHolidayName"),
  customHolidayType: document.getElementById("customHolidayType"),
  addCustomHolidayBtn: document.getElementById("addCustomHolidayBtn"),
  importHolidayFile: document.getElementById("importHolidayFile"),
  exportHolidayBtn: document.getElementById("exportHolidayBtn"),
  reloadHolidayBtn: document.getElementById("reloadHolidayBtn"),
  holidayUrlInput: document.getElementById("holidayUrlInput"),
  fetchHolidayUrlBtn: document.getElementById("fetchHolidayUrlBtn"),
  customHolidayList: document.getElementById("customHolidayList"),
  loadedHolidayYearTitle: document.getElementById("loadedHolidayYearTitle"),
  baseHolidayList: document.getElementById("baseHolidayList"),

  alarmRingModal: document.getElementById("alarmRingModal"),
  alarmRingTitle: document.getElementById("alarmRingTitle"),
  alarmRingMessage: document.getElementById("alarmRingMessage"),
  dismissAlarmBtn: document.getElementById("dismissAlarmBtn"),

  toast: document.getElementById("toast")
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeAlarmArray(raw, fallbackArr, prefix) {
  if (Array.isArray(raw)) {
    return raw
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => ({
        id: typeof item.id === "string" && item.id ? item.id : `${prefix}-${Date.now()}-${idx}`,
        enabled: Boolean(item.enabled),
        time: /^\d{2}:\d{2}$/.test(item.time || "") ? item.time : fallbackArr[0].time,
        label: typeof item.label === "string" ? item.label : ""
      }));
  }
  if (raw && typeof raw === "object") {
    return [{
      id: `${prefix}-1`,
      enabled: Boolean(raw.enabled),
      time: /^\d{2}:\d{2}$/.test(raw.time || "") ? raw.time : fallbackArr[0].time,
      label: fallbackArr[0].label
    }];
  }
  return structuredClone(fallbackArr);
}

function normalizeAlarms(rawAlarms) {
  if (!rawAlarms || typeof rawAlarms !== "object") {
    return structuredClone(DEFAULT_ALARMS);
  }
  return {
    masterEnabled: rawAlarms.masterEnabled !== undefined ? Boolean(rawAlarms.masterEnabled) : true,
    day: normalizeAlarmArray(rawAlarms.day, DEFAULT_ALARMS.day, "day"),
    night: normalizeAlarmArray(rawAlarms.night, DEFAULT_ALARMS.night, "night"),
    off: normalizeAlarmArray(rawAlarms.off, DEFAULT_ALARMS.off, "off")
  };
}

function loadSettings() {
  const saved = loadJson(STORAGE_KEYS.SETTINGS, null);
  if (!saved) return structuredClone(DEFAULT_SETTINGS);
  return {
    team: TEAMS.includes(saved.team) ? saved.team : "C",
    baseDate: /^\d{4}-\d{2}-\d{2}$/.test(saved.baseDate || "") ? saved.baseDate : DEFAULT_SETTINGS.baseDate,
    offsets: { ...DEFAULT_OFFSETS, ...(saved.offsets || {}) },
    alarms: normalizeAlarms(saved.alarms)
  };
}

function formatDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateParts(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return { y, m, d };
}

function toUtcDayNumber(dateStr) {
  const { y, m, d } = parseDateParts(dateStr);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

function addDaysToDateStr(dateStr, deltaDays) {
  const { y, m, d } = parseDateParts(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function getKoreanDateLabel(dateStr) {
  const { y, m, d } = parseDateParts(dateStr);
  const dt = new Date(y, m - 1, d);
  const weekday = WEEKDAY_NAMES[dt.getDay()];
  return `${y}년 ${m}월 ${d}일 (${weekday})`;
}

function getShiftInfo(dateStr, team = state.settings.team) {
  const diff = toUtcDayNumber(dateStr) - toUtcDayNumber(state.settings.baseDate);
  const offset = Number(state.settings.offsets[team] ?? 0);
  const index = (((diff + offset) % 8) + 8) % 8;
  return { index, ...SHIFT_CYCLE[index] };
}

function normalizeHolidayItems(rawData) {
  const list = Array.isArray(rawData) ? rawData : rawData?.holidays;
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && typeof item.name === "string" && item.name.trim())
    .map((item) => ({
      date: item.date,
      name: item.name.trim(),
      type: HOLIDAY_TYPE_LABELS[item.type] ? item.type : "statutory"
    }));
}

async function loadHolidays() {
  const imported = loadJson(STORAGE_KEYS.IMPORTED_HOLIDAYS, null);
  if (Array.isArray(imported) && imported.length > 0) {
    state.baseHolidays = normalizeHolidayItems(imported);
    renderAll();
    return;
  }

  try {
    const res = await fetch("./holidays.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("Failed to fetch holidays.json");
    const data = await res.json();
    state.baseHolidays = normalizeHolidayItems(data);
  } catch {
    state.baseHolidays = [];
  }
  renderAll();
}

function getHolidayMap() {
  const map = new Map();
  for (const h of state.baseHolidays) {
    map.set(h.date, h);
  }
  for (const h of state.customHolidays) {
    map.set(h.date, h);
  }
  return map;
}

function renderTeamTabs() {
  const todayStr = formatDateStr(new Date());
  els.teamTabs.forEach((btn) => {
    const team = btn.dataset.team;
    const isActive = team === state.settings.team;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));

    const miniEl = btn.querySelector("[data-team-mini]");
    if (miniEl) {
      const shift = getShiftInfo(todayStr, team);
      miniEl.textContent = shift.shortLabel;
      miniEl.className = `tab-shift-mini ${shift.css}`;
    }
  });
}

function renderTodayCard() {
  const todayStr = formatDateStr(new Date());
  const tomorrowStr = addDaysToDateStr(todayStr, 1);
  const dayAfterStr = addDaysToDateStr(todayStr, 2);
  const todayShift = getShiftInfo(todayStr);
  const tomorrowShift = getShiftInfo(tomorrowStr);
  const dayAfterShift = getShiftInfo(dayAfterStr);
  const holidayMap = getHolidayMap();
  const todayHoliday = holidayMap.get(todayStr);

  els.todayDateLabel.textContent = todayHoliday
    ? `${getKoreanDateLabel(todayStr)} · ${todayHoliday.name}`
    : getKoreanDateLabel(todayStr);

  els.todayShiftBadge.textContent = todayShift.shortLabel;
  els.todayShiftBadge.className = `shift-pill medium ${todayShift.css}`;
  els.todayShiftTitle.textContent = `${state.settings.team}조 · ${todayShift.detail}`;
  els.todaySubInfo.textContent = `내일: ${tomorrowShift.detail} · 모레: ${dayAfterShift.shortLabel}`;

  // 향후 5일 미리보기 스트립
  if (els.upcomingStrip) {
    els.upcomingStrip.innerHTML = "";
    const relativeLabels = ["오늘", "내일", "모레"];

    for (let offset = 0; offset < 5; offset++) {
      const targetStr = addDaysToDateStr(todayStr, offset);
      const { m, d } = parseDateParts(targetStr);
      const dt = new Date(parseDateParts(targetStr).y, m - 1, d);
      const weekdayIdx = dt.getDay();
      const weekdayName = WEEKDAY_NAMES[weekdayIdx];
      const shift = getShiftInfo(targetStr);
      const holiday = holidayMap.get(targetStr);

      const itemBtn = document.createElement("button");
      itemBtn.type = "button";
      itemBtn.className = "upcoming-item";
      if (offset === 0) itemBtn.classList.add("is-today");

      const dayLabel = document.createElement("span");
      dayLabel.className = "upcoming-day";
      if (weekdayIdx === 0 || holiday) dayLabel.classList.add("is-sun");
      else if (weekdayIdx === 6) dayLabel.classList.add("is-sat");
      dayLabel.textContent = offset < relativeLabels.length
        ? `${relativeLabels[offset]}(${weekdayName})`
        : `${m}/${d}(${weekdayName})`;

      const badge = document.createElement("span");
      badge.className = `shift-pill ${shift.css}`;
      badge.textContent = shift.shortLabel;

      itemBtn.appendChild(dayLabel);
      itemBtn.appendChild(badge);
      itemBtn.setAttribute(
        "aria-label",
        `${getKoreanDateLabel(targetStr)} ${state.settings.team}조 ${shift.detail}`
      );
      itemBtn.addEventListener("click", () => {
        const parts = parseDateParts(targetStr);
        state.viewYear = parts.y;
        state.viewMonth = parts.m - 1;
        openDayModal(targetStr);
      });
      els.upcomingStrip.appendChild(itemBtn);
    }
  }
}

function renderMonthPicker() {
  if (!els.monthPickerPanel) return;
  els.monthPickerTrigger.setAttribute("aria-expanded", String(state.isMonthPickerOpen));
  els.monthPickerPanel.classList.toggle("hidden", !state.isMonthPickerOpen);
  if (!state.isMonthPickerOpen) return;

  els.pickerYearLabel.textContent = `${state.pickerYear}년`;
  els.pickerMonthGrid.innerHTML = "";

  const now = new Date();
  const realYear = now.getFullYear();
  const realMonth = now.getMonth();

  for (let m = 0; m < 12; m++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "picker-month-btn";
    btn.textContent = `${m + 1}월`;
    if (state.pickerYear === state.viewYear && m === state.viewMonth) {
      btn.classList.add("active");
    }
    if (state.pickerYear === realYear && m === realMonth) {
      btn.classList.add("is-current-month");
    }
    btn.addEventListener("click", () => {
      state.viewYear = state.pickerYear;
      state.viewMonth = m;
      state.isMonthPickerOpen = false;
      renderMonthPicker();
      renderCalendar();
    });
    els.pickerMonthGrid.appendChild(btn);
  }
}

function renderViewModeAndFilters() {
  els.viewModeBtns.forEach((btn) => {
    const active = btn.dataset.viewMode === state.viewMode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  els.legendFilterBtns.forEach((btn) => {
    const active = btn.dataset.filter === state.activeFilter;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function renderMonthSummaryPills(dayCount, nightCount, offCount, holidayCount) {
  els.monthSummary.innerHTML = "";

  const items = [
    { text: `${state.settings.team}조`, cls: "" },
    { text: `주간 ${dayCount}일`, cls: "day" },
    { text: `야간 ${nightCount}일`, cls: "night" },
    { text: `휴무 ${offCount}일`, cls: "off" }
  ];
  if (holidayCount > 0) {
    items.push({ text: `공휴일 ${holidayCount}일`, cls: "" });
  }

  items.forEach(({ text, cls }) => {
    const chip = document.createElement("span");
    chip.className = cls ? `summary-chip ${cls}` : "summary-chip";
    chip.textContent = text;
    els.monthSummary.appendChild(chip);
  });
}

function buildAllTeamsCellContent(dateStr) {
  const stack = document.createElement("div");
  stack.className = "all-teams-cell-stack";

  const dayTeams = [];
  const nightTeams = [];
  TEAMS.forEach((t) => {
    const tShift = getShiftInfo(dateStr, t);
    if (tShift.category === "day") dayTeams.push(t);
    else if (tShift.category === "night") nightTeams.push(t);
  });

  const dayRow = document.createElement("span");
  dayRow.className = "team-coverage-row shift-day";
  if (dayTeams.includes(state.settings.team)) dayRow.classList.add("is-my-team");
  dayRow.textContent = `주 ${dayTeams.join(",") || "-"}`;

  const nightRow = document.createElement("span");
  nightRow.className = "team-coverage-row shift-night";
  if (nightTeams.includes(state.settings.team)) nightRow.classList.add("is-my-team");
  nightRow.textContent = `야 ${nightTeams.join(",") || "-"}`;

  stack.appendChild(dayRow);
  stack.appendChild(nightRow);
  return stack;
}

function renderCalendar() {
  const year = state.viewYear;
  const month = state.viewMonth;
  const firstDayOfMonth = new Date(year, month, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
  const todayStr = formatDateStr(new Date());
  const holidayMap = getHolidayMap();

  els.monthTitle.textContent = `${year}년 ${month + 1}월`;
  els.calendarGrid.innerHTML = "";

  let dayCount = 0;
  let nightCount = 0;
  let offCount = 0;
  let holidayCount = 0;

  for (let i = 0; i < totalCells; i++) {
    let cellYear = year;
    let cellMonth = month;
    let dayNum;
    let isOtherMonth = false;

    if (i < startWeekday) {
      dayNum = prevMonthDays - startWeekday + i + 1;
      cellMonth = month - 1;
      if (cellMonth < 0) {
        cellMonth = 11;
        cellYear -= 1;
      }
      isOtherMonth = true;
    } else if (i >= startWeekday + daysInMonth) {
      dayNum = i - (startWeekday + daysInMonth) + 1;
      cellMonth = month + 1;
      if (cellMonth > 11) {
        cellMonth = 0;
        cellYear += 1;
      }
      isOtherMonth = true;
    } else {
      dayNum = i - startWeekday + 1;
    }

    const dateStr = `${cellYear}-${String(cellMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const shift = getShiftInfo(dateStr);
    const holiday = holidayMap.get(dateStr);
    const hasMemo = Boolean(state.memos[dateStr]?.trim());
    const weekday = i % 7;

    if (!isOtherMonth) {
      if (shift.category === "day") dayCount += 1;
      else if (shift.category === "night") nightCount += 1;
      else offCount += 1;
      if (holiday) holidayCount += 1;
    }

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day-cell";
    if (isOtherMonth) cell.classList.add("other-month");
    if (dateStr === todayStr) cell.classList.add("is-today");
    if (dateStr === state.selectedDateStr) cell.classList.add("is-selected");
    if (weekday === 0) cell.classList.add("is-sun");
    if (weekday === 6) cell.classList.add("is-sat");
    if (holiday) cell.classList.add("is-holiday");

    if (state.activeFilter && !isOtherMonth) {
      if (shift.category === state.activeFilter) {
        cell.classList.add("is-filtered-match");
      } else {
        cell.classList.add("is-filtered-dim");
      }
    }

    const topRow = document.createElement("div");
    topRow.className = "day-top";

    const numEl = document.createElement("span");
    numEl.className = "day-num";
    numEl.textContent = String(dayNum);
    topRow.appendChild(numEl);

    if (hasMemo) {
      const memoDot = document.createElement("span");
      memoDot.className = "cell-memo-dot";
      memoDot.setAttribute("aria-label", "메모 있음");
      topRow.appendChild(memoDot);
    }

    cell.appendChild(topRow);

    if (state.viewMode === "all") {
      cell.appendChild(buildAllTeamsCellContent(dateStr));
    } else {
      const badge = document.createElement("span");
      badge.className = `shift-pill ${shift.css}`;
      badge.textContent = shift.shortLabel;
      cell.appendChild(badge);
    }

    if (holiday) {
      const holidayEl = document.createElement("span");
      holidayEl.className = "cell-holiday";
      holidayEl.textContent = holiday.name;
      holidayEl.title = holiday.name;
      cell.appendChild(holidayEl);
    }

    if (hasMemo && state.viewMode !== "all") {
      const memoText = state.memos[dateStr].trim().replace(/\s+/g, " ");
      const memoPreviewEl = document.createElement("span");
      memoPreviewEl.className = "cell-memo-preview";
      memoPreviewEl.textContent = memoText;
      memoPreviewEl.title = memoText;
      cell.appendChild(memoPreviewEl);
    }

    cell.setAttribute(
      "aria-label",
      `${getKoreanDateLabel(dateStr)} ${state.settings.team}조 ${shift.detail}${holiday ? `, ${holiday.name}` : ""}${hasMemo ? ", 메모 있음" : ""}`
    );

    cell.addEventListener("click", () => {
      if (isOtherMonth) {
        state.viewYear = cellYear;
        state.viewMonth = cellMonth;
      }
      openDayModal(dateStr);
    });
    els.calendarGrid.appendChild(cell);
  }

  renderMonthSummaryPills(dayCount, nightCount, offCount, holidayCount);
  renderMainMemoSummary();
}

function renderMainMemoSummary() {
  const monthPrefix = `${state.viewYear}-${String(state.viewMonth + 1).padStart(2, "0")}-`;
  const entries = Object.entries(state.memos)
    .filter(([dateStr, text]) => dateStr.startsWith(monthPrefix) && text && text.trim())
    .sort(([a], [b]) => a.localeCompare(b));

  els.mainMemoCount.textContent = `${entries.length}건`;
  els.mainMemoList.innerHTML = "";

  if (entries.length === 0) {
    const empty = document.createElement("li");
    empty.className = "main-memo-empty";
    empty.textContent = "이번 달 작성된 메모가 없습니다. 달력 날짜를 눌러 메모를 남겨보세요.";
    els.mainMemoList.appendChild(empty);
    return;
  }

  entries.forEach(([dateStr, text]) => {
    const shift = getShiftInfo(dateStr);
    const { m, d } = parseDateParts(dateStr);
    const dt = new Date(state.viewYear, m - 1, d);
    const weekday = WEEKDAY_NAMES[dt.getDay()];

    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "main-memo-item";

    const left = document.createElement("div");
    left.className = "main-memo-left";

    const pill = document.createElement("span");
    pill.className = `shift-pill ${shift.css}`;
    pill.textContent = shift.shortLabel;

    const dateEl = document.createElement("span");
    dateEl.className = "main-memo-date";
    dateEl.textContent = `${m}/${d}(${weekday})`;

    const textEl = document.createElement("span");
    textEl.className = "main-memo-text";
    textEl.textContent = text.trim().replace(/\s+/g, " ");

    left.appendChild(pill);
    left.appendChild(dateEl);
    left.appendChild(textEl);
    btn.appendChild(left);
    btn.addEventListener("click", () => openDayModal(dateStr));
    li.appendChild(btn);
    els.mainMemoList.appendChild(li);
  });
}

function renderAlarmFooter() {
  const { alarms } = state.settings;
  const dayActive = alarms.day.filter((a) => a.enabled);
  const nightActive = alarms.night.filter((a) => a.enabled);
  const offActive = alarms.off.filter((a) => a.enabled);

  if (!alarms.masterEnabled) {
    els.alarmStatusFooter.textContent = "내 근무 알람: 꺼짐";
    els.quickMasterAlarmBtn.textContent = "알람 켜기";
    if (els.alarmStatusDot) els.alarmStatusDot.classList.add("off");
    return;
  }

  if (els.alarmStatusDot) els.alarmStatusDot.classList.remove("off");
  els.quickMasterAlarmBtn.textContent = "알람 끄기";
  const parts = [];
  if (dayActive.length) parts.push(`주간 ${dayActive.length}개`);
  if (nightActive.length) parts.push(`야간 ${nightActive.length}개`);
  if (offActive.length) parts.push(`휴무 ${offActive.length}개`);
  els.alarmStatusFooter.textContent = parts.length ? `알람 켜짐 · ${parts.join(" · ")}` : "알람 켜짐 · 활성 시간 없음";
}

function renderAll() {
  renderTeamTabs();
  renderTodayCard();
  renderViewModeAndFilters();
  renderMonthPicker();
  renderCalendar();
  renderAlarmFooter();
}

function openModal(modalEl) {
  modalEl.classList.remove("hidden");
}

function closeModal(modalEl) {
  modalEl.classList.add("hidden");
}

function openDayModal(dateStr) {
  state.selectedDateStr = dateStr;
  renderCalendar();

  const shift = getShiftInfo(dateStr);
  const holiday = getHolidayMap().get(dateStr);

  els.dayModalTitle.textContent = getKoreanDateLabel(dateStr);
  if (holiday) {
    els.dayModalHoliday.textContent = `${HOLIDAY_TYPE_LABELS[holiday.type] || "공휴일"} · ${holiday.name}`;
    els.dayModalHoliday.classList.remove("hidden");
  } else {
    els.dayModalHoliday.classList.add("hidden");
  }

  els.modalShiftBadge.textContent = shift.shortLabel;
  els.modalShiftBadge.className = `shift-pill large ${shift.css}`;
  els.modalShiftName.textContent = `${state.settings.team}조 · ${shift.detail}`;

  const { alarms } = state.settings;
  if (!alarms.masterEnabled) {
    els.modalAlarmInfo.textContent = "내 근무 알람이 꺼져 있습니다.";
  } else {
    const activeTimes = alarms[shift.category]
      .filter((a) => a.enabled)
      .map((a) => (a.label ? `${a.time}(${a.label})` : a.time));
    els.modalAlarmInfo.textContent = activeTimes.length
      ? `설정된 알람: ${activeTimes.join(", ")}`
      : "이 근무 유형에 켜진 알람이 없습니다.";
  }

  els.allTeamsGrid.innerHTML = "";
  TEAMS.forEach((t) => {
    const tShift = getShiftInfo(dateStr, t);
    const box = document.createElement("div");
    box.className = "team-mini";
    if (t === state.settings.team) box.classList.add("is-selected-team");

    const title = document.createElement("strong");
    title.textContent = `${t}조`;

    const badge = document.createElement("span");
    badge.className = `shift-pill ${tShift.css}`;
    badge.textContent = tShift.shortLabel;

    box.appendChild(title);
    box.appendChild(badge);
    els.allTeamsGrid.appendChild(box);
  });

  els.memoInput.value = state.memos[dateStr] || "";
  els.memoSavedHint.textContent = state.memos[dateStr] ? "저장됨" : "";
  openModal(els.dayModal);
}

function persistMemo(dateStr, text) {
  const trimmed = text.trim();
  if (trimmed) {
    state.memos[dateStr] = text;
    els.memoSavedHint.textContent = "자동 저장됨";
  } else {
    delete state.memos[dateStr];
    els.memoSavedHint.textContent = "";
  }
  saveJson(STORAGE_KEYS.MEMOS, state.memos);
  renderCalendar();
}

function renderAlarmMasterUI() {
  const enabled = Boolean(state.draftAlarms?.masterEnabled);
  els.alarmMasterEnabled.checked = enabled;
  els.alarmMasterBadge.textContent = enabled ? "켜짐" : "꺼짐";
  els.alarmMasterBadge.classList.toggle("off", !enabled);
  els.alarmCategoriesWrap.classList.toggle("is-muted", !enabled);
}

function renderAlarmCategoryList(category, containerEl) {
  const list = state.draftAlarms[category];
  containerEl.innerHTML = "";

  if (list.length === 0) {
    const empty = document.createElement("p");
    empty.className = "alarm-empty-hint";
    empty.textContent = "등록된 알람이 없습니다. + 알람 추가로 등록하세요.";
    containerEl.appendChild(empty);
    return;
  }

  list.forEach((alarm, index) => {
    const row = document.createElement("div");
    row.className = "alarm-item-row";

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = alarm.enabled;
    toggle.setAttribute("aria-label", `${category} 알람 ${index + 1} 사용 여부`);
    toggle.addEventListener("change", () => {
      alarm.enabled = toggle.checked;
    });

    const timeInput = document.createElement("input");
    timeInput.type = "time";
    timeInput.value = alarm.time;
    timeInput.setAttribute("aria-label", `${category} 알람 ${index + 1} 시간`);
    timeInput.addEventListener("change", () => {
      alarm.time = timeInput.value || "07:00";
    });

    const labelInput = document.createElement("input");
    labelInput.type = "text";
    labelInput.className = "alarm-label-input";
    labelInput.placeholder = "메모(예: 기상)";
    labelInput.value = alarm.label || "";
    labelInput.setAttribute("aria-label", `${category} 알람 ${index + 1} 이름`);
    labelInput.addEventListener("input", () => {
      alarm.label = labelInput.value;
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "mini-btn danger";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => {
      list.splice(index, 1);
      renderAlarmCategoryList(category, containerEl);
    });

    row.appendChild(toggle);
    row.appendChild(timeInput);
    row.appendChild(labelInput);
    row.appendChild(delBtn);
    containerEl.appendChild(row);
  });
}

function renderAllDraftAlarms() {
  renderAlarmMasterUI();
  renderAlarmCategoryList("day", els.alarmListDay);
  renderAlarmCategoryList("night", els.alarmListNight);
  renderAlarmCategoryList("off", els.alarmListOff);
}

function populateSettingsModal() {
  const { team, baseDate, offsets, alarms } = state.settings;
  els.settingTeam.value = team;
  els.settingBaseDate.value = baseDate;
  els.offsetA.value = offsets.A;
  els.offsetB.value = offsets.B;
  els.offsetC.value = offsets.C;
  els.offsetD.value = offsets.D;

  state.draftAlarms = structuredClone(alarms);
  renderAllDraftAlarms();

  const todayShift = getShiftInfo(formatDateStr(new Date()), team);
  els.quickTodayStage.value = String(todayShift.index);

  updateNotifPermissionUI();
}

function updateNotifPermissionUI() {
  if (!("Notification" in window)) {
    els.notifPermStatus.textContent = "알림 권한: 이 브라우저에서 미지원";
    els.requestNotifBtn.disabled = true;
    return;
  }

  const perm = Notification.permission;
  if (perm === "granted") {
    els.notifPermStatus.textContent = "알림 권한: 허용됨";
  } else if (perm === "denied") {
    els.notifPermStatus.textContent = "알림 권한: 차단됨 (브라우저 설정에서 허용 필요)";
  } else {
    els.notifPermStatus.textContent = "알림 권한: 미설정";
  }
}

function createHolidayMetaEl(name, date, typeLabel) {
  const meta = document.createElement("div");
  meta.className = "holiday-item-meta";

  const strong = document.createElement("strong");
  strong.textContent = name;

  const small = document.createElement("small");
  small.textContent = `${date} · ${typeLabel}`;

  meta.appendChild(strong);
  meta.appendChild(small);
  return meta;
}

function renderHolidayManagerLists() {
  els.customHolidayList.innerHTML = "";
  const sortedCustom = [...state.customHolidays]
    .map((item, idx) => ({ ...item, idx }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (sortedCustom.length === 0) {
    const empty = document.createElement("li");
    empty.className = "holiday-item";
    empty.textContent = "직접 추가한 임시공휴일/사내 휴일이 없습니다.";
    els.customHolidayList.appendChild(empty);
  } else {
    sortedCustom.forEach((item) => {
      const li = document.createElement("li");
      li.className = "holiday-item";

      const meta = createHolidayMetaEl(
        item.name,
        item.date,
        HOLIDAY_TYPE_LABELS[item.type] || "임시공휴일"
      );

      const btns = document.createElement("div");
      btns.className = "mini-btn-group";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "mini-btn";
      editBtn.textContent = "수정";
      editBtn.addEventListener("click", () => {
        state.editingHolidayIndex = item.idx;
        els.customHolidayDate.value = item.date;
        els.customHolidayName.value = item.name;
        els.customHolidayType.value = item.type;
        els.addCustomHolidayBtn.textContent = "수정 저장";
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-btn danger";
      delBtn.textContent = "삭제";
      delBtn.addEventListener("click", () => {
        state.customHolidays.splice(item.idx, 1);
        saveJson(STORAGE_KEYS.CUSTOM_HOLIDAYS, state.customHolidays);
        resetHolidayForm();
        renderHolidayManagerLists();
        renderAll();
        showToast("사용자 공휴일을 삭제했습니다.");
      });

      btns.appendChild(editBtn);
      btns.appendChild(delBtn);
      li.appendChild(meta);
      li.appendChild(btns);
      els.customHolidayList.appendChild(li);
    });
  }

  const targetYear = String(state.viewYear);
  els.loadedHolidayYearTitle.textContent = `${targetYear}년 기본/불러온 공휴일 목록`;
  els.baseHolidayList.innerHTML = "";
  const yearHolidays = state.baseHolidays
    .filter((h) => h.date.startsWith(targetYear))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (yearHolidays.length === 0) {
    const empty = document.createElement("li");
    empty.className = "holiday-item";
    empty.textContent = `${targetYear}년 기본 공휴일 데이터가 없습니다.`;
    els.baseHolidayList.appendChild(empty);
  } else {
    yearHolidays.forEach((h) => {
      const li = document.createElement("li");
      li.className = "holiday-item";
      li.appendChild(createHolidayMetaEl(h.name, h.date, HOLIDAY_TYPE_LABELS[h.type] || "공휴일"));
      els.baseHolidayList.appendChild(li);
    });
  }
}

function resetHolidayForm() {
  state.editingHolidayIndex = -1;
  els.customHolidayName.value = "";
  els.customHolidayType.value = "temporary";
  els.addCustomHolidayBtn.textContent = "추가";
}

function playAlarmTone() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!state.audioCtx) {
      state.audioCtx = new AudioContextClass();
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }

    const playChimeOnce = () => {
      const ctx = state.audioCtx;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.3);
      });
    };

    stopAlarmTone();
    playChimeOnce();
    state.alarmIntervalId = setInterval(playChimeOnce, 1800);
  } catch {
    // Ignore audio errors if blocked by autoplay policy
  }
}

function stopAlarmTone() {
  if (state.alarmIntervalId !== null) {
    clearInterval(state.alarmIntervalId);
    state.alarmIntervalId = null;
  }
}

function triggerAlarmNotification(title, body, isTest = false) {
  playAlarmTone();
  els.alarmRingTitle.textContent = title;
  els.alarmRingMessage.textContent = body;
  openModal(els.alarmRingModal);

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        icon: "./icons/icon-192.png",
        badge: "./icons/icon-192.png",
        tag: isTest ? "soil-shift-test" : "soil-shift-alarm"
      });
    } catch {
      // Fallback to in-app modal only
    }
  }
}

function checkScheduledAlarm() {
  const { alarms } = state.settings;
  if (!alarms.masterEnabled) return;

  const now = new Date();
  const dateStr = formatDateStr(now);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const currentTime = `${hh}:${mm}`;

  const shift = getShiftInfo(dateStr);
  const matchedAlarms = (alarms[shift.category] || []).filter(
    (alarm) => alarm.enabled && alarm.time === currentTime
  );
  if (matchedAlarms.length === 0) return;

  const labels = matchedAlarms.map((a) => a.label).filter(Boolean);
  const triggerKey = `${dateStr}_${currentTime}_${shift.category}_${matchedAlarms.map((a) => a.id).join(",")}`;
  if (localStorage.getItem(STORAGE_KEYS.LAST_ALARM) === triggerKey) return;

  localStorage.setItem(STORAGE_KEYS.LAST_ALARM, triggerKey);
  const labelSuffix = labels.length ? ` · ${labels.join(", ")}` : "";
  triggerAlarmNotification(
    `S-OIL ${state.settings.team}조 근무 알람`,
    `오늘은 ${shift.detail}입니다. (${currentTime}${labelSuffix})`
  );
}

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 2600);
}

function navigateMonth(delta) {
  state.viewMonth += delta;
  if (state.viewMonth < 0) {
    state.viewMonth = 11;
    state.viewYear -= 1;
  } else if (state.viewMonth > 11) {
    state.viewMonth = 0;
    state.viewYear += 1;
  }
  state.pickerYear = state.viewYear;
  renderMonthPicker();
  renderCalendar();
}

function isAnyModalOpen() {
  return [els.dayModal, els.settingsModal, els.holidayModal, els.alarmRingModal].some(
    (m) => !m.classList.contains("hidden")
  );
}

function bindEvents() {
  // 근무조 빠른 전환
  els.teamTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.settings.team = btn.dataset.team;
      saveJson(STORAGE_KEYS.SETTINGS, state.settings);
      renderAll();
    });
  });

  // 월 이동 및 오늘로 이동
  els.prevMonthBtn.addEventListener("click", () => navigateMonth(-1));
  els.nextMonthBtn.addEventListener("click", () => navigateMonth(1));

  els.jumpTodayBtn.addEventListener("click", () => {
    const now = new Date();
    state.viewYear = now.getFullYear();
    state.viewMonth = now.getMonth();
    state.pickerYear = now.getFullYear();
    state.selectedDateStr = formatDateStr(now);
    state.isMonthPickerOpen = false;
    renderMonthPicker();
    renderCalendar();
  });

  // 연/월 빠른 선택 패널
  els.monthPickerTrigger.addEventListener("click", () => {
    state.isMonthPickerOpen = !state.isMonthPickerOpen;
    if (state.isMonthPickerOpen) {
      state.pickerYear = state.viewYear;
    }
    renderMonthPicker();
  });

  els.pickerPrevYearBtn.addEventListener("click", () => {
    state.pickerYear -= 1;
    renderMonthPicker();
  });

  els.pickerNextYearBtn.addEventListener("click", () => {
    state.pickerYear += 1;
    renderMonthPicker();
  });

  // 내 조 / 전체 조 보기 전환
  els.viewModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.viewMode === "all" ? "all" : "my";
      if (state.viewMode === nextMode) return;
      state.viewMode = nextMode;
      try {
        localStorage.setItem(STORAGE_KEYS.VIEW_MODE, nextMode);
      } catch {
        // Ignore storage errors
      }
      renderViewModeAndFilters();
      renderCalendar();
    });
  });

  // 범례 근무 필터 토글
  els.legendFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter;
      state.activeFilter = state.activeFilter === target ? null : target;
      renderViewModeAndFilters();
      renderCalendar();
    });
  });

  // 모바일 달력 좌우 스와이프 월 이동
  let touchStartX = 0;
  let touchStartY = 0;
  els.calendarGrid.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    },
    { passive: true }
  );

  els.calendarGrid.addEventListener(
    "touchend",
    (event) => {
      if (event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        navigateMonth(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // 키보드 단축키 (ESC 모달/패널 닫기, 좌우 화살표 월 이동)
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!els.alarmRingModal.classList.contains("hidden")) {
        stopAlarmTone();
        closeModal(els.alarmRingModal);
        return;
      }
      [els.dayModal, els.settingsModal, els.holidayModal].forEach((m) => {
        if (!m.classList.contains("hidden")) closeModal(m);
      });
      if (state.isMonthPickerOpen) {
        state.isMonthPickerOpen = false;
        renderMonthPicker();
      }
      return;
    }

    const activeTag = document.activeElement?.tagName;
    if (
      isAnyModalOpen() ||
      activeTag === "INPUT" ||
      activeTag === "TEXTAREA" ||
      activeTag === "SELECT"
    ) {
      return;
    }

    if (event.key === "ArrowLeft") {
      navigateMonth(-1);
    } else if (event.key === "ArrowRight") {
      navigateMonth(1);
    }
  });

  // 모달 닫기
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [els.dayModal, els.settingsModal, els.holidayModal].forEach((backdrop) => {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) closeModal(backdrop);
    });
  });

  // 날짜 메모
  els.memoInput.addEventListener("input", () => {
    persistMemo(state.selectedDateStr, els.memoInput.value);
  });

  els.quickTags.addEventListener("click", (event) => {
    const chip = event.target.closest(".tag-chip");
    if (!chip) return;
    const tag = chip.dataset.tag;
    const current = els.memoInput.value.trim();
    els.memoInput.value = current ? `${current} #${tag}` : `#${tag}`;
    persistMemo(state.selectedDateStr, els.memoInput.value);
  });

  els.saveMemoBtn.addEventListener("click", () => {
    persistMemo(state.selectedDateStr, els.memoInput.value);
    closeModal(els.dayModal);
    showToast("메모가 저장되었습니다.");
  });

  els.deleteMemoBtn.addEventListener("click", () => {
    els.memoInput.value = "";
    persistMemo(state.selectedDateStr, "");
    closeModal(els.dayModal);
    showToast("메모가 삭제되었습니다.");
  });

  els.quickAddMemoBtn.addEventListener("click", () => {
    openDayModal(state.selectedDateStr || formatDateStr(new Date()));
  });

  els.quickMasterAlarmBtn.addEventListener("click", () => {
    state.settings.alarms.masterEnabled = !state.settings.alarms.masterEnabled;
    saveJson(STORAGE_KEYS.SETTINGS, state.settings);
    renderAlarmFooter();
    showToast(state.settings.alarms.masterEnabled ? "내 근무 알람을 켰습니다." : "내 근무 알람을 껐습니다.");
  });

  // 설정 모달
  els.openSettingsBtn.addEventListener("click", () => {
    populateSettingsModal();
    openModal(els.settingsModal);
  });

  els.alarmMasterEnabled.addEventListener("change", () => {
    if (!state.draftAlarms) return;
    state.draftAlarms.masterEnabled = els.alarmMasterEnabled.checked;
    renderAlarmMasterUI();
  });

  document.querySelectorAll(".add-alarm-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.draftAlarms) return;
      const category = btn.dataset.addAlarm;
      const defaultTimes = { day: "06:00", night: "18:00", off: "10:00" };
      const containerMap = { day: els.alarmListDay, night: els.alarmListNight, off: els.alarmListOff };
      state.draftAlarms[category].push({
        id: `${category}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        enabled: true,
        time: defaultTimes[category] || "08:00",
        label: ""
      });
      renderAlarmCategoryList(category, containerMap[category]);
    });
  });

  els.applyQuickSyncBtn.addEventListener("click", () => {
    const team = els.settingTeam.value;
    const offsetInputMap = { A: els.offsetA, B: els.offsetB, C: els.offsetC, D: els.offsetD };
    const teamOffset = Number(offsetInputMap[team].value || 0);
    const todayStage = Number(els.quickTodayStage.value || 0);
    const shiftBack = (((todayStage - teamOffset) % 8) + 8) % 8;
    const newBaseDate = addDaysToDateStr(formatDateStr(new Date()), -shiftBack);
    els.settingBaseDate.value = newBaseDate;
    showToast(`${team}조 오늘 근무 기준으로 기준일을 맞췄습니다.`);
  });

  els.resetOffsetsBtn.addEventListener("click", () => {
    els.offsetA.value = DEFAULT_OFFSETS.A;
    els.offsetB.value = DEFAULT_OFFSETS.B;
    els.offsetC.value = DEFAULT_OFFSETS.C;
    els.offsetD.value = DEFAULT_OFFSETS.D;
  });

  els.requestNotifBtn.addEventListener("click", async () => {
    if (!("Notification" in window)) {
      showToast("이 브라우저는 알림 API를 지원하지 않습니다.");
      return;
    }
    const result = await Notification.requestPermission();
    updateNotifPermissionUI();
    showToast(result === "granted" ? "브라우저 알림이 허용되었습니다." : "알림 권한이 허용되지 않았습니다.");
  });

  els.testAlarmBtn.addEventListener("click", () => {
    triggerAlarmNotification(
      "S-OIL 교대달력 알람 테스트",
      `${state.settings.team}조 알람 소리 및 브라우저 알림 테스트입니다.`,
      true
    );
  });

  els.saveSettingsBtn.addEventListener("click", () => {
    const baseDate = els.settingBaseDate.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(baseDate)) {
      showToast("올바른 기준일을 선택해 주세요.");
      return;
    }

    state.settings = {
      team: els.settingTeam.value,
      baseDate,
      offsets: {
        A: ((Number(els.offsetA.value) || 0) % 8 + 8) % 8,
        B: ((Number(els.offsetB.value) || 0) % 8 + 8) % 8,
        C: ((Number(els.offsetC.value) || 0) % 8 + 8) % 8,
        D: ((Number(els.offsetD.value) || 0) % 8 + 8) % 8
      },
      alarms: state.draftAlarms ? structuredClone(state.draftAlarms) : state.settings.alarms
    };

    saveJson(STORAGE_KEYS.SETTINGS, state.settings);
    renderAll();
    closeModal(els.settingsModal);
    showToast("근무표 및 알람 설정을 저장했습니다.");
  });

  // 공휴일 관리 모달
  els.openHolidayBtn.addEventListener("click", () => {
    els.customHolidayDate.value = state.selectedDateStr || formatDateStr(new Date());
    resetHolidayForm();
    renderHolidayManagerLists();
    openModal(els.holidayModal);
  });

  els.addCustomHolidayBtn.addEventListener("click", () => {
    const date = els.customHolidayDate.value;
    const name = els.customHolidayName.value.trim();
    const type = els.customHolidayType.value;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !name) {
      showToast("날짜와 공휴일 이름을 모두 입력해 주세요.");
      return;
    }

    if (state.editingHolidayIndex >= 0) {
      state.customHolidays[state.editingHolidayIndex] = { date, name, type };
      showToast("공휴일을 수정했습니다.");
    } else {
      state.customHolidays.push({ date, name, type });
      showToast("공휴일을 추가했습니다.");
    }

    saveJson(STORAGE_KEYS.CUSTOM_HOLIDAYS, state.customHolidays);
    resetHolidayForm();
    renderHolidayManagerLists();
    renderAll();
  });

  els.importHolidayFile.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const items = normalizeHolidayItems(parsed);
        if (items.length === 0) {
          showToast("유효한 공휴일 JSON 데이터가 없습니다.");
          return;
        }
        state.baseHolidays = items;
        saveJson(STORAGE_KEYS.IMPORTED_HOLIDAYS, items);
        renderHolidayManagerLists();
        renderAll();
        showToast(`${items.length}건의 공휴일 JSON을 불러왔습니다.`);
      } catch {
        showToast("JSON 파일 형식이 올바르지 않습니다.");
      }
      els.importHolidayFile.value = "";
    };
    reader.readAsText(file, "utf-8");
  });

  els.fetchHolidayUrlBtn.addEventListener("click", async () => {
    const url = els.holidayUrlInput.value.trim();
    if (!url) {
      showToast("불러올 JSON URL을 입력해 주세요.");
      return;
    }
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP error");
      const parsed = await res.json();
      const items = normalizeHolidayItems(parsed);
      if (items.length === 0) {
        showToast("URL 응답에 유효한 공휴일 데이터가 없습니다.");
        return;
      }
      state.baseHolidays = items;
      saveJson(STORAGE_KEYS.IMPORTED_HOLIDAYS, items);
      renderHolidayManagerLists();
      renderAll();
      showToast(`외부 URL에서 ${items.length}건의 공휴일을 불러왔습니다.`);
    } catch {
      showToast("외부 URL에서 JSON을 불러오지 못했습니다.");
    }
  });

  els.exportHolidayBtn.addEventListener("click", () => {
    const merged = Array.from(getHolidayMap().values()).sort((a, b) => a.date.localeCompare(b.date));
    const payload = {
      version: new Date().toISOString().slice(0, 10),
      description: "S-OIL 온산공장 교대달력 공휴일 내보내기",
      holidays: merged
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "holidays.json";
    link.click();
    URL.revokeObjectURL(url);
    showToast("holidays.json 파일을 내보냈습니다.");
  });

  els.reloadHolidayBtn.addEventListener("click", async () => {
    localStorage.removeItem(STORAGE_KEYS.IMPORTED_HOLIDAYS);
    await loadHolidays();
    renderHolidayManagerLists();
    showToast("기본 holidays.json을 다시 불러왔습니다.");
  });

  // 알람 끄기
  els.dismissAlarmBtn.addEventListener("click", () => {
    stopAlarmTone();
    closeModal(els.alarmRingModal);
  });

  // PWA 설치
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    els.installBtn.classList.remove("hidden");
  });

  els.installBtn.addEventListener("click", async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    els.installBtn.classList.add("hidden");
  });

  els.pwaGuideBtn.addEventListener("click", () => {
    showToast("안드로이드(Chrome): 메뉴 ⋮ → 앱 설치 / 아이폰(Safari): 공유 → 홈 화면에 추가");
  });
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
    return;
  }
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // Ignore SW registration failure in unsupported contexts
  });
}

function init() {
  bindEvents();
  renderAll();
  loadHolidays();
  registerServiceWorker();
  setInterval(checkScheduledAlarm, 5000);
}

init();
