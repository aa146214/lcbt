import { describe, expect, it } from "vitest";
import { crmFields } from "./crm";

describe("crmFields", () => {
  it("sends the first matched course's title and the age range", () => {
    const out = crmFields({
      email: "a@b.co",
      matchedCourseIds: ["l2-beauty", "l3-hair"],
      answers: { age: "19+" },
    });
    expect(out).toEqual({
      email: "a@b.co",
      bestmatch: "Level 2 Diploma in Beauty Therapy",
      agerange: "19+",
    });
  });
  it("ignores an unknown course id rather than echoing it", () => {
    expect(crmFields({ email: "a@b.co", matchedCourseIds: ["nope"], answers: {} }).bestmatch).toBe("");
  });
  it("is empty rather than invented when there is no match or age", () => {
    expect(crmFields({ email: "a@b.co", matchedCourseIds: [], answers: {} })).toEqual({
      email: "a@b.co",
      bestmatch: "",
      agerange: "",
    });
  });
});
