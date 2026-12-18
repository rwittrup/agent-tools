import commentWordLimit from "./rules/comment-word-limit.mjs";
import noDeprecatedTextType from "./rules/no-deprecated-text-type.mjs";
import noImplementationAssertionsInTests from "./rules/no-implementation-assertions-in-tests.mjs";
import noJiraKeyInComment from "./rules/no-jira-key-in-comment.mjs";
import noTodoComment from "./rules/no-todo-comment.mjs";

export default {
  rules: {
    "comment-word-limit": commentWordLimit,
    "no-deprecated-text-type": noDeprecatedTextType,
    "no-implementation-assertions-in-tests": noImplementationAssertionsInTests,
    "no-jira-key-in-comment": noJiraKeyInComment,
    "no-todo-comment": noTodoComment,
  },
};
