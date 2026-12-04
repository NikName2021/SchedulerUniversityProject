export type CalendarEditMode = "specific" | "recurring" | "time";

export interface TeacherRestrictionSummary {
  mode: "blacklist" | "whitelist";
  specific: readonly string[];
  recurring: readonly string[];
  intervals: readonly unknown[];
}

export interface FilterableTeacher {
  id: string;
  name: string;
  dept: string;
  restrictions: TeacherRestrictionSummary;
}

export function hasTeacherRestrictions(
  restrictions: TeacherRestrictionSummary,
): boolean {
  return (
    restrictions.mode === "whitelist" ||
    restrictions.specific.length > 0 ||
    restrictions.recurring.length > 0 ||
    restrictions.intervals.length > 0
  );
}

export function filterCalendarTeachers<T extends FilterableTeacher>(
  teachers: readonly T[],
  query: string,
  onlyWithRestrictions: boolean,
): T[] {
  const normalized = query.trim().toLowerCase();
  return teachers.filter((teacher) => {
    if (onlyWithRestrictions && !hasTeacherRestrictions(teacher.restrictions)) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return `${teacher.name} ${teacher.dept}`.toLowerCase().includes(normalized);
  });
}

export function getNextEditModeAfterAction(
  mode: CalendarEditMode,
  isSpecificPinned: boolean,
): CalendarEditMode {
  if (mode === "specific" && !isSpecificPinned) {
    return "recurring";
  }
  return mode;
}
