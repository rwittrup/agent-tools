import commentWordLimit from "./rules/comment-word-limit.mjs";
import noJiraKeyInComment from "./rules/no-jira-key-in-comment.mjs";
import noTodoComment from "./rules/no-todo-comment.mjs";

export default {
  rules: {
    "comment-word-limit": commentWordLimit,
    "no-jira-key-in-comment": noJiraKeyInComment,
    "no-todo-comment": noTodoComment,
  },
};
