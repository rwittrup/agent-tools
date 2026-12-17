import { reportMatchingLines } from "./comments.mjs";

export default {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    return {
      "Program:exit"() {
        reportMatchingLines(context, /\bTODO\b/, () => "Do not leave TODO comments. Do the work now, or raise it with the user.");
      },
    };
  },
};
