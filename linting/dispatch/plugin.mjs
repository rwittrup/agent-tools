import commentWordLimit from "./rules/comment-word-limit.mjs";
import noAbsenceAssertionsInTests from "./rules/no-absence-assertions-in-tests.mjs";
import noDeprecatedUiCore from "./rules/no-deprecated-ui-core.mjs";
import noImplementationAssertionsInTests from "./rules/no-implementation-assertions-in-tests.mjs";
import noInlineStyle from "./rules/no-inline-style.mjs";
import noJiraKeyInComment from "./rules/no-jira-key-in-comment.mjs";
import noPillForStaticStatus from "./rules/no-pill-for-static-status.mjs";
import noSleepInTests from "./rules/no-sleep-in-tests.mjs";
import noTodoComment from "./rules/no-todo-comment.mjs";
import preferUiCoreElements from "./rules/prefer-ui-core-elements.mjs";

export default {
  rules: {
    "no-absence-assertions-in-tests": noAbsenceAssertionsInTests,
    "comment-word-limit": commentWordLimit,
    "no-deprecated-ui-core": noDeprecatedUiCore,
    "no-implementation-assertions-in-tests": noImplementationAssertionsInTests,
    "no-inline-style": noInlineStyle,
    "no-jira-key-in-comment": noJiraKeyInComment,
    "no-pill-for-static-status": noPillForStaticStatus,
    "no-sleep-in-tests": noSleepInTests,
    "no-todo-comment": noTodoComment,
    "prefer-ui-core-elements": preferUiCoreElements,
  },
};
