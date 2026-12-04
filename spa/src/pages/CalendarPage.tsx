import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Pin,
  PinOff,
  Repeat,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAppStore, type TeacherRestrictions } from "../store/useAppStore";
import {
  filterCalendarTeachers,
  getNextEditModeAfterAction,
  hasTeacherRestrictions,
} from "../utils/teacherRestrictions";
import { AvailabilityGrid, type EditMode } from "./calendar/AvailabilityGrid";
import { IntervalEditor } from "./calendar/IntervalEditor";
import { addDays, getStudyWeek } from "./calendar/dates";
import "./CalendarPage.css";

const monthFormatter = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
});
const editModes = [
  { value: "recurring", label: "Повтор (еженедельно)", icon: Repeat },
  { value: "specific", label: "Конкретный день", icon: CalendarDays },
  { value: "time", label: "По времени", icon: Clock },
] as const;
const restrictionModes = [
  { value: "blacklist", label: "Черный список", icon: ShieldAlert },
  { value: "whitelist", label: "Белый список", icon: ShieldCheck },
] as const;

export function CalendarPage() {
  const {
    teachers,
    selectedTeacherId,
    setSelectedTeacherId,
    toggleRestriction,
    toggleDayRestriction,
    setRestrictionMode,
    saveTeacherRestrictions,
    addInterval,
    removeInterval,
    fetchInitialData,
    isLoading,
    error,
  } = useAppStore();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [query, setQuery] = useState("");
  const [onlyWithRestrictions, setOnlyWithRestrictions] = useState(false);
  const [mode, setMode] = useState<EditMode>("recurring");
  const [pinSpecificMode, setPinSpecificMode] = useState(false);
  const teacher = teachers.find((item) => item.id === selectedTeacherId);
  const week = getStudyWeek(currentDate);
  const restrictedCount = teachers.filter((item) =>
    hasTeacherRestrictions(item.restrictions),
  ).length;
  const filteredTeachers = filterCalendarTeachers(
    teachers,
    query,
    onlyWithRestrictions,
  );

  useEffect(() => {
    void fetchInitialData();
  }, [fetchInitialData]);

  const save = useCallback(() => {
    if (selectedTeacherId !== null)
      void saveTeacherRestrictions(selectedTeacherId);
  }, [saveTeacherRestrictions, selectedTeacherId]);

  const completeGridEdit = useCallback(() => {
    save();
    setMode((current) => getNextEditModeAfterAction(current, pinSpecificMode));
  }, [pinSpecificMode, save]);

  const selectEditMode = (nextMode: EditMode) => {
    setMode(nextMode);
    if (nextMode !== "specific") setPinSpecificMode(false);
  };

  const togglePinSpecificMode = () => {
    if (pinSpecificMode) {
      setPinSpecificMode(false);
      return;
    }
    setMode("specific");
    setPinSpecificMode(true);
  };

  const changeMode = (value: TeacherRestrictions["mode"]) => {
    if (!teacher || teacher.restrictions.mode === value) return;
    setRestrictionMode(teacher.id, value);
    save();
  };

  return (
    <div className="calendar-page space-y-5">
      <header className="workspace-header">
        <div>
          <h1>Доступность преподавателей</h1>
          <p>
            Отмечайте пары или весь день. Изменения сохраняются автоматически.
          </p>
        </div>
      </header>
      {error && (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      )}
      {isLoading ? (
        <p className="loading-state" role="status">
          Загрузка данных преподавателей…
        </p>
      ) : (
        <div className="calendar-layout">
          <aside
            className="app-panel calendar-teachers"
            aria-label="Преподаватели"
          >
            <label className="app-search">
              <Search size={16} aria-hidden="true" />
              <input
                className="app-field"
                aria-label="Поиск преподавателя"
                placeholder="Поиск преподавателя"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <div
              className="calendar-teacher-filters"
              role="group"
              aria-label="Фильтр преподавателей"
            >
              <button
                type="button"
                className="app-toggle"
                aria-pressed={!onlyWithRestrictions}
                onClick={() => setOnlyWithRestrictions(false)}
              >
                Все ({teachers.length})
              </button>
              <button
                type="button"
                className="app-toggle"
                aria-pressed={onlyWithRestrictions}
                onClick={() => setOnlyWithRestrictions(true)}
              >
                С ограничениями ({restrictedCount})
              </button>
            </div>
            <div className="calendar-teacher-list">
              {filteredTeachers.length === 0 ? (
                <p className="calendar-teacher-empty">
                  {onlyWithRestrictions && !query.trim()
                    ? "Нет преподавателей с ограничениями"
                    : "Преподаватели не найдены"}
                </p>
              ) : (
                filteredTeachers.map((item) => {
                  const restricted = hasTeacherRestrictions(item.restrictions);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      aria-pressed={teacher?.id === item.id}
                      onClick={() => setSelectedTeacherId(item.id)}
                    >
                      <span className="calendar-teacher-item__title">
                        <strong>{item.name}</strong>
                        {restricted && (
                          <span
                            className="calendar-teacher-badge"
                            title="Есть ограничения"
                            aria-label="Есть ограничения"
                          >
                            <Lock size={12} aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      {item.dept && <small>{item.dept}</small>}
                    </button>
                  );
                })
              )}
            </div>
          </aside>
          <section
            className="app-panel calendar-card"
            aria-label="Календарь преподавателя"
          >
            {teacher ? (
              <>
                <div className="calendar-toolbar">
                  <div className="calendar-teacher-toolbar">
                    <div>
                      <h2>{teacher.name}</h2>
                      <p>{teacher.dept}</p>
                    </div>
                    <div
                      className="calendar-toolbar__controls"
                      aria-label="Навигация по неделям"
                    >
                      <button
                        type="button"
                        className="button-icon"
                        aria-label="Предыдущая неделя"
                        onClick={() => setCurrentDate(addDays(currentDate, -7))}
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setCurrentDate(new Date())}
                      >
                        Сегодня
                      </button>
                      <button
                        type="button"
                        className="button-icon"
                        aria-label="Следующая неделя"
                        onClick={() => setCurrentDate(addDays(currentDate, 7))}
                      >
                        <ChevronRight size={18} />
                      </button>
                      <strong className="calendar-month" aria-live="polite">
                        {monthFormatter.format(week[0])}
                      </strong>
                    </div>
                  </div>
                  <div
                    className="calendar-toolbar__controls"
                    role="group"
                    aria-label="Способ выбора"
                  >
                    {editModes.map(({ value, label, icon: Icon }) => (
                      <button
                        className="app-toggle"
                        type="button"
                        key={value}
                        aria-pressed={mode === value}
                        onClick={() => selectEditMode(value)}
                      >
                        <Icon size={14} aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                    <button
                      className="app-toggle"
                      type="button"
                      aria-pressed={pinSpecificMode}
                      title="Зафиксировать режим «Конкретный день», чтобы отмечать несколько дней подряд"
                      onClick={togglePinSpecificMode}
                    >
                      {pinSpecificMode ? (
                        <Pin size={14} aria-hidden="true" />
                      ) : (
                        <PinOff size={14} aria-hidden="true" />
                      )}
                      {pinSpecificMode
                        ? "День зафиксирован"
                        : "Зафиксировать день"}
                    </button>
                    <small>
                      {mode === "specific"
                        ? pinSpecificMode
                          ? "Режим зафиксирован — отметки применяются к конкретным датам"
                          : "Одно ограничение на дату, далее снова еженедельно"
                        : mode === "recurring"
                          ? "Отметки применяются еженедельно"
                          : "Добавьте временные интервалы ниже"}
                    </small>
                  </div>
                  <div
                    className="calendar-toolbar__controls"
                    role="group"
                    aria-label="Режим доступности"
                  >
                    {restrictionModes.map(({ value, label, icon: Icon }) => (
                      <button
                        className="app-toggle"
                        type="button"
                        key={value}
                        aria-pressed={teacher.restrictions.mode === value}
                        onClick={() => changeMode(value)}
                      >
                        <Icon size={14} aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                    <small>
                      {teacher.restrictions.mode === "blacklist"
                        ? "Отмеченные пары недоступны"
                        : "Доступны только отмеченные пары"}
                    </small>
                  </div>
                </div>
                <AvailabilityGrid
                  teacher={teacher}
                  week={week}
                  mode={mode}
                  onToggle={(type, key) =>
                    toggleRestriction(teacher.id, type, key)
                  }
                  onToggleDay={(type, date) => {
                    toggleDayRestriction(teacher.id, type, date);
                    completeGridEdit();
                  }}
                  onSave={completeGridEdit}
                />
                {mode === "time" && (
                  <IntervalEditor
                    intervals={teacher.restrictions.intervals}
                    onAdd={(interval) => {
                      addInterval(teacher.id, interval);
                      save();
                    }}
                    onRemove={(id) => {
                      removeInterval(teacher.id, id);
                      save();
                    }}
                  />
                )}
              </>
            ) : (
              <div className="calendar-empty">
                <Users size={36} aria-hidden="true" />
                Выберите преподавателя
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
