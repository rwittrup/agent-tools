// A fixed sleep in a unit test waits a guessed amount of real time: slow when too long, flaky when too short.
// Flagged: `await new Promise((r) => setTimeout(r, n))`, `sleep(n)` / `delay(n)` / `wait(n)` helpers, `waitForTimeout(n)`.
// Not flagged: setTimeout used by the code under test, or vi.advanceTimersByTime with fake timers.
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

const WHY =
  "A fixed sleep guesses how long to wait: it slows the suite when too long and goes flaky when too short. Waiting to prove something never appears can't tell a correct absence from a bug.";
const INSTEAD =
  "Wait on a condition: `await screen.findBy*` or `waitFor` for something that should appear. " +
  "If a delay is the behavior (a hover tooltip's delayDuration), use `vi.useFakeTimers({ shouldAdvanceTime: true })`, " +
  "`userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` and `act(() => vi.advanceTimersByTime(ms))`, then `vi.useRealTimers()`. " +
  "Better still, assert what the user does see instead of proving something is absent.";

const SLEEP_HELPERS = new Set(["sleep", "delay", "wait", "pause", "waitForTimeout"]);

const isSetTimeoutCall = (node) =>
  node.type === "CallExpression" &&
  ((node.callee.type === "Identifier" && node.callee.name === "setTimeout") ||
    (node.callee.type === "MemberExpression" &&
      !node.callee.computed &&
      node.callee.property.name === "setTimeout" &&
      ["window", "globalThis", "global"].includes(node.callee.object.name)));

const calleeName = (callee) => {
  if (callee.type === "Identifier") return callee.name;
  if (callee.type === "MemberExpression" && !callee.computed) return callee.property.name;
  return null;
};

const isPromiseExecutor = (fn) =>
  fn?.parent?.type === "NewExpression" && fn.parent.callee.name === "Promise" && fn.parent.arguments[0] === fn;

export default {
  meta: { type: "problem", schema: [] },
  create(context) {
    if (!TEST_FILE.test(context.filename)) return {};
    const report = (node, what) =>
      context.report({ node, message: `${what}. ${WHY} ${INSTEAD}` });

    return {
      CallExpression(node) {
        if (isSetTimeoutCall(node)) {
          for (let current = node.parent; current; current = current.parent) {
            if (/Function/.test(current.type)) {
              if (isPromiseExecutor(current)) report(node, "setTimeout inside a Promise used as a sleep");
              return;
            }
          }
          return;
        }
        const name = calleeName(node.callee);
        if (name && SLEEP_HELPERS.has(name) && node.arguments.length === 1 && node.arguments[0].type === "Literal" && typeof node.arguments[0].value === "number") {
          report(node, `${name}(${node.arguments[0].value}) is a fixed sleep`);
        }
      },
    };
  },
};
