import { jiraKeyPattern, reportMatchingLines } from "./comments.mjs";

export default {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    const pattern = jiraKeyPattern();
    return {
      "Program:exit"() {
        reportMatchingLines(
          context,
          pattern,
          (ref) => `Do not reference Jira ticket \`${ref}\` in a comment. Put it in the commit or PR title and keep the comment about why.`,
        );
      },
    };
  },
};
