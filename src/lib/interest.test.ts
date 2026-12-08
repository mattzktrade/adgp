import { describe, expect, it } from "vitest";

import {
  grandstandChoiceForPackage,
  interestIdForPackage,
  parseInterestIds,
} from "@/lib/interest";

describe("interest mapping", () => {
  it("maps package slugs onto the six 2027 options", () => {
    expect(interestIdForPackage("skybridge-terrace")).toBe("skybridge-terrace");
    expect(interestIdForPackage("club-58")).toBe("other-hospitality");
    expect(interestIdForPackage("west-grandstand")).toBe("grandstand");
    expect(grandstandChoiceForPackage("north-grandstand")).toBe("north");
  });

  it("parses interest query values", () => {
    expect(parseInterestIds("skybridge-terrace,grandstand,nope")).toEqual(["skybridge-terrace", "grandstand"]);
    expect(parseInterestIds(["paddock-club", "paddock-club"])).toEqual(["paddock-club"]);
  });
});
