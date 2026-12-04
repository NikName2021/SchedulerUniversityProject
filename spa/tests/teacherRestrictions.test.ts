import assert from "node:assert/strict";
import test from "node:test";

import {
  filterCalendarTeachers,
  getNextEditModeAfterAction,
  hasTeacherRestrictions,
  type FilterableTeacher,
} from "../src/utils/teacherRestrictions.js";

const makeTeacher = (
  id: string,
  name: string,
  dept: string,
  overrides: Partial<FilterableTeacher["restrictions"]> = {},
): FilterableTeacher => ({
  id,
  name,
  dept,
  restrictions: {
    mode: "blacklist",
    specific: [],
    recurring: [],
    intervals: [],
    ...overrides,
  },
});

test("hasTeacherRestrictions detects specific, recurring, intervals, and whitelist mode", () => {
  assert.equal(
    hasTeacherRestrictions(makeTeacher("1", "Иванов", "ИТ").restrictions),
    false,
  );
  assert.equal(
    hasTeacherRestrictions(
      makeTeacher("2", "Петров", "ИТ", { specific: ["2026-12-04-1"] })
        .restrictions,
    ),
    true,
  );
  assert.equal(
    hasTeacherRestrictions(
      makeTeacher("3", "Сидоров", "ИТ", { recurring: ["1-2"] }).restrictions,
    ),
    true,
  );
  assert.equal(
    hasTeacherRestrictions(
      makeTeacher("4", "Кузнецов", "ИТ", { intervals: [{ id: "a" }] })
        .restrictions,
    ),
    true,
  );
  assert.equal(
    hasTeacherRestrictions(
      makeTeacher("5", "Смирнов", "ИТ", { mode: "whitelist" }).restrictions,
    ),
    true,
  );
});

test("filterCalendarTeachers combines restriction filter and search query", () => {
  const teachers = [
    makeTeacher("1", "Иванов И.И.", "Математика"),
    makeTeacher("2", "Петров П.П.", "Физика", { recurring: ["2-3"] }),
    makeTeacher("3", "Иванова А.А.", "Математика", {
      specific: ["2026-12-04-4"],
    }),
  ];

  assert.deepEqual(
    filterCalendarTeachers(teachers, "", false).map((t) => t.id),
    ["1", "2", "3"],
  );
  assert.deepEqual(
    filterCalendarTeachers(teachers, "", true).map((t) => t.id),
    ["2", "3"],
  );
  assert.deepEqual(
    filterCalendarTeachers(teachers, "иван", true).map((t) => t.id),
    ["3"],
  );
  assert.deepEqual(
    filterCalendarTeachers(teachers, "физ", true).map((t) => t.id),
    ["2"],
  );
});

test("getNextEditModeAfterAction returns to recurring unless specific mode is pinned", () => {
  assert.equal(getNextEditModeAfterAction("specific", false), "recurring");
  assert.equal(getNextEditModeAfterAction("specific", true), "specific");
  assert.equal(getNextEditModeAfterAction("recurring", false), "recurring");
  assert.equal(getNextEditModeAfterAction("recurring", true), "recurring");
  assert.equal(getNextEditModeAfterAction("time", false), "time");
});
