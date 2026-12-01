import { beforeEach, describe, expect, it } from "vitest";
import {
  ORIENTATION_STORAGE_KEY,
  clearOrientationProgress,
  loadOrientationProgress,
  saveOrientationProgress,
  type OrientationProgress,
} from "../src/lib/orientationStorage";

const progress: OrientationProgress = {
  testId: "school-test",
  answers: { "s1-1": 4, "s1-2": null },
  taskAnswers: { "t1-1": 2 },
  blockIndex: 0,
  statementIndex: 1,
  taskIndex: 0,
  tasksDone: false,
  updatedAt: "2026-10-15T12:00:00.000Z",
};

beforeEach(() => {
  localStorage.clear();
});

describe("saveOrientationProgress/loadOrientationProgress", () => {
  it("round-trips saved progress", () => {
    saveOrientationProgress(progress);
    expect(loadOrientationProgress("school-test")).toEqual(progress);
  });

  it("returns null when nothing saved", () => {
    expect(loadOrientationProgress("school-test")).toBeNull();
  });

  it("returns null for corrupted JSON without throwing", () => {
    localStorage.setItem(ORIENTATION_STORAGE_KEY, "{not valid json");
    expect(loadOrientationProgress("school-test")).toBeNull();
  });

  it("returns null when answers contain out-of-scale values", () => {
    localStorage.setItem(
      ORIENTATION_STORAGE_KEY,
      JSON.stringify({ ...progress, answers: { "s1-1": 8 } }),
    );
    expect(loadOrientationProgress("school-test")).toBeNull();
  });

  it("returns null when saved record belongs to another test", () => {
    saveOrientationProgress(progress);
    expect(loadOrientationProgress("adult-test")).toBeNull();
  });
});

describe("clearOrientationProgress", () => {
  it("removes saved progress", () => {
    saveOrientationProgress(progress);
    clearOrientationProgress("school-test");
    expect(loadOrientationProgress("school-test")).toBeNull();
  });
});
