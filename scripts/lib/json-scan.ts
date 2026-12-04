/**
 * @purpose Find repeated property names inside one JSON object, which JSON.parse hides by keeping the last.
 * @why     A repeated key is almost always a merge mistake, and the first value is lost without a sound.
 *          The scan reads the raw text, so it sees what the parser throws away.
 */

/** Return the path of every object that names the same property twice, e.g. `$.places[3].name`. */
export function findDuplicateKeys(text: string): string[] {
  const found: string[] = [];
  type Frame =
    | { kind: "object"; seen: Set<string>; path: string; key: string | null }
    | { kind: "array"; path: string; index: number };
  const stack: Frame[] = [];
  const pathOf = () => {
    const top = stack[stack.length - 1];
    return top ? top.path : "$";
  };
  const childPath = (): string => {
    const top = stack[stack.length - 1];
    if (!top) return "$";
    if (top.kind === "array") return `${top.path}[${top.index}]`;
    return `${top.path}.${top.key ?? "?"}`;
  };
  let i = 0;
  const n = text.length;
  const readString = (): string => {
    // text[i] is the opening quote
    let j = i + 1;
    let out = "";
    while (j < n) {
      const c = text[j] as string;
      if (c === "\\") {
        out += text.slice(j, j + 2);
        j += 2;
        continue;
      }
      if (c === '"') break;
      out += c;
      j++;
    }
    i = j + 1;
    return out;
  };
  let expectKey = false;
  while (i < n) {
    const c = text[i] as string;
    if (c === "{") {
      stack.push({ kind: "object", seen: new Set(), path: childPath(), key: null });
      expectKey = true;
      i++;
    } else if (c === "[") {
      stack.push({ kind: "array", path: childPath(), index: 0 });
      expectKey = false;
      i++;
    } else if (c === "}" || c === "]") {
      stack.pop();
      expectKey = false;
      i++;
    } else if (c === ",") {
      const top = stack[stack.length - 1];
      if (top?.kind === "array") top.index++;
      expectKey = top?.kind === "object";
      i++;
    } else if (c === '"') {
      const s = readString();
      const top = stack[stack.length - 1];
      if (expectKey && top?.kind === "object") {
        if (top.seen.has(s)) found.push(`${pathOf()}.${s}`);
        top.seen.add(s);
        top.key = s;
        expectKey = false;
      }
    } else {
      i++;
    }
  }
  return found;
}
