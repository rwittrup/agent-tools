// Tracks which local JSX names were imported from @prepared/ui-core, and under what exported name,
// so rules ignore a same-named local component and still catch `import { Button as B }`.
export const uiCoreImports = () => {
  const localToImported = new Map();
  return {
    collect(node) {
      if (node.source.value !== "@prepared/ui-core") return;
      for (const spec of node.specifiers) {
        if (spec.type === "ImportSpecifier") localToImported.set(spec.local.name, spec.imported.name);
      }
    },
    importedName(jsxName) {
      return jsxName.type === "JSXIdentifier" ? localToImported.get(jsxName.name) : undefined;
    },
  };
};
