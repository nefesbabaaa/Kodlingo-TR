import type { CheckCriterionResult, CheckResult, LessonUnit } from '../types/curriculum';

function stripComments(code: string, language: LessonUnit['language']): string {
  if (language === 'Python' || language === 'GDScript') {
    return code
      .split('\n')
      .map((line) => {
        const hashIdx = line.indexOf('#');
        if (hashIdx === -1) return line;
        const before = line.slice(0, hashIdx);
        const quoteCount = (before.match(/["']/g) || []).length;
        return quoteCount % 2 === 0 ? before : line;
      })
      .join('\n');
  }
  if (language === 'Lua' || language === 'Luau') {
    return code.replace(/--.*$/gm, '');
  }
  if (language === 'HTML/CSS') {
    return code
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
  }
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => {
      const idx = line.indexOf('//');
      if (idx === -1) return line;
      const before = line.slice(0, idx);
      const quoteCount = (before.match(/["'`]/g) || []).length;
      return quoteCount % 2 === 0 ? before : line;
    })
    .join('\n');
}

function unquote(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('`') && trimmed.endsWith('`'))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseNumberLiteral(raw: string): number | null {
  const t = raw.trim().replace(/f$/i, '');
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return null;
}

function safeEvalArithmetic(expr: string, vars: Record<string, string | number>): string | number | null {
  const cleaned = expr.trim();
  if (cleaned in vars) return vars[cleaned];
  if (cleaned === 'true') return 'true';
  if (cleaned === 'false') return 'false';
  const num = parseNumberLiteral(cleaned);
  if (num !== null) return num;
  if (/^["'`][\s\S]*["'`]$/.test(cleaned)) return unquote(cleaned);

  const m = cleaned.match(/^([a-zA-Z_]\w*|\d+(?:\.\d+)?f?)\s*([+\-*/])\s*([a-zA-Z_]\w*|\d+(?:\.\d+)?f?)$/);
  if (m) {
    const leftRaw = m[1] in vars ? vars[m[1]] : parseNumberLiteral(m[1]);
    const rightRaw = m[3] in vars ? vars[m[3]] : parseNumberLiteral(m[3]);
    const l = Number(leftRaw);
    const r = Number(rightRaw);
    if (leftRaw !== null && rightRaw !== null && !Number.isNaN(l) && !Number.isNaN(r)) {
      if (m[2] === '+') return l + r;
      if (m[2] === '-') return l - r;
      if (m[2] === '*') return l * r;
      if (m[2] === '/' && r !== 0) return l / r;
    }
  }
  return null;
}

function evaluateCondition(cond: string, vars: Record<string, string | number>): boolean {
  const trimmed = cond.trim();
  if (trimmed in vars) {
    const v = vars[trimmed];
    return v === 'true' || v === 1 || (typeof v === 'string' && v.length > 0 && v !== 'false');
  }
  if (trimmed.startsWith('!')) {
    return !evaluateCondition(trimmed.slice(1), vars);
  }
  const m = trimmed.match(/^([a-zA-Z_]\w*|\d+(?:\.\d+)?)\s*(>=|<=|==|!=|>|<)\s*([a-zA-Z_]\w*|\d+(?:\.\d+)?)$/);
  if (!m) return false;
  const l = Number(m[1] in vars ? vars[m[1]] : m[1]);
  const r = Number(m[3] in vars ? vars[m[3]] : m[3]);
  switch (m[2]) {
    case '>=': return l >= r;
    case '<=': return l <= r;
    case '>': return l > r;
    case '<': return l < r;
    case '==': return l === r;
    case '!=': return l !== r;
    default: return false;
  }
}

function stripSimpleTsTypes(code: string): string {
  return code
    .replace(/interface\s+\w+\s*\{[\s\S]*?\}/g, '')
    .replace(/type\s+\w+\s*=[^;]+;/g, '')
    .replace(/function\s+(\w+)\s*<[^>]+>\s*\(([^)]*)\)\s*:\s*[\w<>\[\]|&\s]+/g, 'function $1($2)')
    .replace(/function\s+(\w+)\s*\(([^)]*)\)\s*:\s*[\w<>\[\]|&\s]+/g, 'function $1($2)')
    .replace(/\b(const|let|var)\s+(\w+)\s*:\s*[\w<>\[\]|&\s]+(?==)/g, '$1 $2 ')
    .replace(/(\w+)\s*\??\s*:\s*(?:string|number|boolean|any|void|unknown|T)(?:\[\])?/g, '$1');
}

function runJavaScript(code: string): { output: string; error?: string } {
  const logs: string[] = [];
  const mockConsole = {
    log: (...args: unknown[]) => {
      logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
    },
  };
  try {
    const fn = new Function('console', `"use strict";\n${code}`);
    fn(mockConsole);
    return { output: logs.join('\n') };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { output: logs.join('\n'), error: `Çalışma hatası: ${msg}` };
  }
}

function simulatePython(code: string): { output: string; error?: string } {
  const lines = stripComments(code, 'Python').split('\n');
  const vars: Record<string, string | number> = {};
  const lists: Record<string, string[]> = {};
  const dicts: Record<string, Record<string, string>> = {};
  const fns: Record<string, { params: string[]; returnExpr: string }> = {};
  const out: string[] = [];

  let inBranchGroup = false;
  let branchMatched = false;
  let currentBranchActive = true;
  let currentDef: { name: string; params: string[] } | null = null;
  let currentFor: { varName: string; items: string[] } | null = null;

  const evalExpr = (rawArg: string, scope: Record<string, string | number> = vars): string => {
    const arg = rawArg.trim();
    // f-string
    if (/^f["']/.test(arg) && arg.length >= 3) {
      const inner = arg.slice(2, -1);
      return inner.replace(/\{([^{}]+)\}/g, (_, key: string) => {
        const k = key.trim();
        return k in scope ? String(scope[k]) : `{${k}}`;
      });
    }
    // dict lookup: kullanici["rol"]
    const dictMatch = arg.match(/^(\w+)\s*\[\s*["']([^"']+)["']\s*\]$/);
    if (dictMatch && dicts[dictMatch[1]]) {
      return dicts[dictMatch[1]][dictMatch[2]] ?? '';
    }
    // list lookup: diller[0]
    const listMatch = arg.match(/^(\w+)\s*\[\s*(\d+)\s*\]$/);
    if (listMatch && lists[listMatch[1]]) {
      return lists[listMatch[1]][Number(listMatch[2])] ?? '';
    }
    // function call: kare(6)
    const callMatch = arg.match(/^(\w+)\s*\(([^)]*)\)$/);
    if (callMatch && fns[callMatch[1]]) {
      const fn = fns[callMatch[1]];
      const args = callMatch[2].split(',').map((a) => safeEvalArithmetic(a, scope) ?? unquote(a));
      const localScope: Record<string, string | number> = { ...scope };
      fn.params.forEach((p, idx) => {
        if (args[idx] !== undefined) localScope[p] = args[idx];
      });
      const res = safeEvalArithmetic(fn.returnExpr, localScope);
      return res !== null ? String(res) : fn.returnExpr;
    }
    const evaluated = safeEvalArithmetic(arg, scope);
    return evaluated !== null ? String(evaluated) : unquote(arg);
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const indent = rawLine.search(/\S/);

    if (indent === 0) {
      currentDef = null;
      currentFor = null;
      if (!trimmed.startsWith('elif ') && !trimmed.startsWith('else:')) {
        inBranchGroup = false;
        branchMatched = false;
        currentBranchActive = true;
      }
    }

    if (currentDef && indent > 0) {
      const retMatch = trimmed.match(/^return\s+(.+)$/);
      if (retMatch) {
        fns[currentDef.name] = { params: currentDef.params, returnExpr: retMatch[1].trim() };
      }
      continue;
    }

    if (currentFor && indent > 0) {
      const pm = trimmed.match(/^print\s*\(((?:[^()]|\([^()]*\))+)\)$/);
      if (pm) {
        for (const item of currentFor.items) {
          out.push(evalExpr(pm[1], { ...vars, [currentFor.varName]: item }));
        }
      }
      continue;
    }

    // def
    const defMatch = trimmed.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*:$/);
    if (defMatch) {
      currentDef = {
        name: defMatch[1],
        params: defMatch[2].split(',').map((p) => p.trim()).filter(Boolean),
      };
      continue;
    }

    // for i in range(a, b):
    const rangeMatch = trimmed.match(/^for\s+(\w+)\s+in\s+range\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*:$/);
    if (rangeMatch) {
      const items: string[] = [];
      for (let i = Number(rangeMatch[2]); i < Number(rangeMatch[3]); i++) {
        items.push(String(i));
      }
      currentFor = { varName: rangeMatch[1], items };
      continue;
    }

    // for item in list:
    const iterMatch = trimmed.match(/^for\s+(\w+)\s+in\s+(\w+)\s*:$/);
    if (iterMatch && lists[iterMatch[2]]) {
      currentFor = { varName: iterMatch[1], items: lists[iterMatch[2]] };
      continue;
    }

    // if / elif / else
    const ifMatch = trimmed.match(/^if\s+(.+):$/);
    if (ifMatch) {
      inBranchGroup = true;
      const cond = evaluateCondition(ifMatch[1], vars);
      branchMatched = cond;
      currentBranchActive = cond;
      continue;
    }
    const elifMatch = trimmed.match(/^elif\s+(.+):$/);
    if (elifMatch && inBranchGroup) {
      if (!branchMatched && evaluateCondition(elifMatch[1], vars)) {
        branchMatched = true;
        currentBranchActive = true;
      } else {
        currentBranchActive = false;
      }
      continue;
    }
    if (trimmed === 'else:' && inBranchGroup) {
      currentBranchActive = !branchMatched;
      branchMatched = true;
      continue;
    }

    if (inBranchGroup && indent > 0 && !currentBranchActive) continue;

    // dict assignment
    const dictAssign = trimmed.match(/^(\w+)\s*=\s*\{([^}]*)\}$/);
    if (dictAssign) {
      const obj: Record<string, string> = {};
      dictAssign[2].split(',').forEach((pair) => {
        const kv = pair.split(':');
        if (kv.length >= 2) {
          obj[unquote(kv[0])] = unquote(kv.slice(1).join(':'));
        }
      });
      dicts[dictAssign[1]] = obj;
      continue;
    }

    // list assignment
    const listAssign = trimmed.match(/^(\w+)\s*=\s*\[([^\]]*)\]$/);
    if (listAssign) {
      lists[listAssign[1]] = listAssign[2].split(',').map((s) => unquote(s)).filter(Boolean);
      continue;
    }

    // scalar assignment
    const assignMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && !trimmed.startsWith('print(')) {
      const val = safeEvalArithmetic(assignMatch[2], vars);
      vars[assignMatch[1]] = val !== null ? val : unquote(assignMatch[2]);
      continue;
    }

    // print(...)
    const printMatch = trimmed.match(/^print\s*\(((?:[^()]|\([^()]*\))+)\)$/);
    if (printMatch) {
      out.push(evalExpr(printMatch[1]));
    }
  }

  return { output: out.join('\n') };
}

function simulateLuau(code: string): { output: string; error?: string } {
  const clean = stripComments(code, 'Luau');
  const vars: Record<string, string | number> = {};
  const tables: Record<string, string[]> = {};
  const dicts: Record<string, Record<string, string | number>> = {};
  const fns: Record<string, { params: string[]; returnExpr: string }> = {};
  const out: string[] = [];

  // local functions
  const fnRegex = /local\s+function\s+(\w+)\s*\(([^)]*)\)\s*([\s\S]*?)\bend\b/g;
  let match: RegExpExecArray | null;
  while ((match = fnRegex.exec(clean)) !== null) {
    const params = match[2].split(',').map((p) => p.trim()).filter(Boolean);
    const ret = match[3].match(/return\s+([^\n]+)/);
    if (ret) {
      fns[match[1]] = { params, returnExpr: ret[1].trim() };
    }
  }

  // tables (array or dict)
  const tblRegex = /local\s+(\w+)\s*=\s*\{([^}]*)\}/g;
  while ((match = tblRegex.exec(clean)) !== null) {
    const body = match[2].trim();
    if (body.includes('=')) {
      const d: Record<string, string | number> = {};
      body.split(',').forEach((entry) => {
        const parts = entry.split('=');
        if (parts.length === 2) {
          const k = parts[0].trim();
          const v = safeEvalArithmetic(parts[1], vars);
          d[k] = v !== null ? v : unquote(parts[1]);
        }
      });
      dicts[match[1]] = d;
    } else {
      tables[match[1]] = body.split(',').map((item) => unquote(item)).filter(Boolean);
    }
  }

  // scalar locals (supports optional Luau type annotation e.g. local enerji: number = 80)
  const varRegex = /local\s+(\w+)(?:\s*:\s*\w+)?\s*=\s*([^\n{]+)$/gm;
  while ((match = varRegex.exec(clean)) !== null) {
    const name = match[1];
    const rhs = match[2].trim();
    if (!rhs.startsWith('function')) {
      const val = safeEvalArithmetic(rhs, vars);
      vars[name] = val !== null ? val : unquote(rhs);
    }
  }

  // if ... then ... (else ...) end
  const ifBlockRegex = /if\s+(.+?)\s+then([\s\S]*?)(?:\belse\b([\s\S]*?))?\bend\b/g;
  const ifOutputs: string[] = [];
  const withoutIfs = clean.replace(ifBlockRegex, (_, cond: string, tBody: string, fBody?: string) => {
    const chosen = evaluateCondition(cond, vars) ? tBody : (fBody || '');
    const pRe = /print\s*\(((?:[^()]|\([^()]*\))+)\)/g;
    let pm: RegExpExecArray | null;
    while ((pm = pRe.exec(chosen)) !== null) {
      ifOutputs.push(unquote(pm[1]));
    }
    return '';
  });

  // ipairs loop
  const loopRegex = /for\s+[\w_]+\s*,\s*(\w+)\s+in\s+ipairs\s*\(\s*(\w+)\s*\)\s+do([\s\S]*?)\bend\b/g;
  const loopOutputs: string[] = [];
  const withoutLoops = withoutIfs.replace(loopRegex, (_, itemVar: string, tblName: string, body: string) => {
    const items = tables[tblName] || [];
    if (new RegExp(`print\\s*\\(\\s*${itemVar}\\s*\\)`).test(body)) {
      items.forEach((it) => loopOutputs.push(it));
    }
    return '';
  });

  // numeric for loop: for i = 1, 3 do ... end
  const numForRegex = /for\s+(\w+)\s*=\s*(\d+)\s*,\s*(\d+)\s+do([\s\S]*?)\bend\b/g;
  const numForOutputs: string[] = [];
  const remaining = withoutLoops.replace(numForRegex, (_, vName: string, s: string, e: string, body: string) => {
    if (new RegExp(`print\\s*\\(\\s*${vName}\\s*\\)`).test(body)) {
      for (let i = Number(s); i <= Math.min(Number(e), Number(s) + 20); i++) {
        numForOutputs.push(String(i));
      }
    }
    return '';
  });

  out.push(...ifOutputs, ...loopOutputs, ...numForOutputs);

  // standalone print()
  const printRegex = /print\s*\(((?:[^()]|\([^()]*\))+)\)/g;
  while ((match = printRegex.exec(remaining)) !== null) {
    const arg = match[1].trim();
    // #tablo length operator (Lua / Luau)
    const lenMatch = arg.match(/^#(\w+)$/);
    if (lenMatch && tables[lenMatch[1]]) {
      out.push(String(tables[lenMatch[1]].length));
      continue;
    }
    // string.upper(arg)
    const upperMatch = arg.match(/^string\.upper\s*\(([^)]+)\)$/);
    if (upperMatch) {
      const inner = upperMatch[1].trim();
      const val = inner in vars ? String(vars[inner]) : unquote(inner);
      out.push(val.toUpperCase());
      continue;
    }
    const fieldMatch = arg.match(/^(\w+)\.(\w+)$/);
    if (fieldMatch && dicts[fieldMatch[1]] && fieldMatch[2] in dicts[fieldMatch[1]]) {
      out.push(String(dicts[fieldMatch[1]][fieldMatch[2]]));
      continue;
    }
    const callMatch = arg.match(/^(\w+)\s*\(([^)]*)\)$/);
    if (callMatch && fns[callMatch[1]]) {
      const fn = fns[callMatch[1]];
      const args = callMatch[2].split(',').map((a) => safeEvalArithmetic(a, vars) ?? unquote(a));
      const scope: Record<string, string | number> = { ...vars };
      fn.params.forEach((p, idx) => {
        if (args[idx] !== undefined) scope[p] = args[idx];
      });
      const res = safeEvalArithmetic(fn.returnExpr, scope);
      out.push(res !== null ? String(res) : fn.returnExpr);
      continue;
    }
    if (arg.includes('..')) {
      const parts = arg.split('..').map((part) => {
        const p = part.trim();
        return p in vars ? String(vars[p]) : unquote(p);
      });
      out.push(parts.join(''));
      continue;
    }
    const evaluated = safeEvalArithmetic(arg, vars);
    out.push(evaluated !== null ? String(evaluated) : unquote(arg));
  }

  return { output: out.join('\n') };
}

function simulateCSharp(code: string): { output: string; error?: string } {
  const clean = stripComments(code, 'C#');
  const vars: Record<string, string | number> = {};
  const fns: Record<string, { param: string; returnExpr: string }> = {};
  const out: string[] = [];

  // Extract declarations
  const declRegex = /\b(?:public\s+)?(?:string|int|float|double|bool)\s+(\w+)\s*=\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = declRegex.exec(clean)) !== null) {
    const val = safeEvalArithmetic(m[2], vars);
    vars[m[1]] = val !== null ? val : unquote(m[2]);
  }

  // Extract return methods like KritikHasar(int taban)
  const methodRegex = /\b(?:public\s+)?int\s+(\w+)\s*\(\s*int\s+(\w+)\s*\)\s*\{([^}]*)\}/g;
  while ((m = methodRegex.exec(clean)) !== null) {
    const ret = m[3].match(/return\s+([^;]+);/);
    if (ret) fns[m[1]] = { param: m[2], returnExpr: ret[1].trim() };
  }

  // Special Iyilestir(int miktar) harness with miktar = 25
  if (/Iyilestir\s*\(\s*int\s+miktar\s*\)/.test(clean)) {
    const testVars: Record<string, string | number> = { ...vars, miktar: 25 };
    if (/can\s*\+=\s*miktar/.test(clean) || /can\s*=\s*can\s*\+\s*miktar/.test(clean)) {
      testVars.can = Number(testVars.can ?? 65) + 25;
    }
    if (/Debug\.Log\s*\(\s*can\s*\)/.test(clean)) {
      return { output: String(testVars.can) };
    }
  }

  // for loop with Debug.Log
  const forMatch = clean.match(
    /for\s*\(\s*int\s+(\w+)\s*=\s*(\d+)\s*;\s*\1\s*(<=|<)\s*(\d+)\s*;\s*(?:\1\+\+|\+\+\1)\s*\)\s*\{([^}]*)\}/,
  );
  if (forMatch) {
    const vName = forMatch[1];
    const start = Number(forMatch[2]);
    const end = forMatch[3] === '<=' ? Number(forMatch[4]) : Number(forMatch[4]) - 1;
    const lm = forMatch[5].match(/Debug\.Log\s*\(([^)]+)\)/);
    if (lm) {
      for (let i = start; i <= Math.min(end, start + 20); i++) {
        const line = lm[1]
          .split('+')
          .map((p) => {
            const t = p.trim();
            return t === vName ? String(i) : unquote(t);
          })
          .join('');
        out.push(line);
      }
      return { output: out.join('\n') };
    }
  }

  // if / else block
  const ifElse = clean.match(/if\s*\(([^)]+)\)\s*\{([^}]*)\}(?:\s*else\s*\{([^}]*)\})?/);
  if (ifElse) {
    const chosen = evaluateCondition(ifElse[1], vars) ? ifElse[2] : (ifElse[3] || '');
    const logMatch = chosen.match(/Debug\.Log\s*\(([^)]+)\)/);
    if (logMatch) {
      return { output: unquote(logMatch[1]) };
    }
    return { output: '' };
  }

  // General Debug.Log calls
  const logRegex = /Debug\.Log\s*\(((?:[^()]|\([^()]*\))+)\)/g;
  while ((m = logRegex.exec(clean)) !== null) {
    const arg = m[1].trim();
    const callMatch = arg.match(/^(\w+)\s*\(([^)]*)\)$/);
    if (callMatch && fns[callMatch[1]]) {
      const fn = fns[callMatch[1]];
      const argVal = safeEvalArithmetic(callMatch[2], vars) ?? unquote(callMatch[2]);
      const res = safeEvalArithmetic(fn.returnExpr, { ...vars, [fn.param]: argVal });
      out.push(res !== null ? String(res) : fn.returnExpr);
      continue;
    }
    if (arg.includes('+')) {
      const joined = arg
        .split('+')
        .map((part) => {
          const p = part.trim();
          return p in vars ? String(vars[p]) : unquote(p);
        })
        .join('');
      out.push(joined);
    } else {
      const evaluated = safeEvalArithmetic(arg, vars);
      out.push(evaluated !== null ? String(evaluated) : unquote(arg));
    }
  }

  return { output: out.join('\n') };
}

function simulateGDScript(code: string): { output: string; error?: string } {
  const lines = stripComments(code, 'GDScript').split('\n');
  const vars: Record<string, string | number> = {};
  const out: string[] = [];
  let inIf = false;
  let ifTrue = false;
  let currentIfIndent = -1;
  let inRange: { vName: string; start: number; end: number } | null = null;
  let rangeIndent = -1;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed === 'pass' || trimmed.startsWith('extends ') || trimmed.startsWith('signal ')) continue;
    const indent = rawLine.search(/\S/);

    if (inRange && indent <= rangeIndent) {
      inRange = null;
    }
    if (inIf && indent <= currentIfIndent && !trimmed.startsWith('else:')) {
      inIf = false;
    }

    if (inRange && indent > rangeIndent) {
      const pm = trimmed.match(/^print\s*\(([^)]+)\)$/);
      if (pm && pm[1].trim() === inRange.vName) {
        for (let i = inRange.start; i < inRange.end; i++) out.push(String(i));
      }
      continue;
    }

    const varMatch = trimmed.match(/^(?:@export\s+)?var\s+(\w+)(?:\s*:\s*\w+)?\s*=\s*(.+)$/);
    if (varMatch) {
      const val = safeEvalArithmetic(varMatch[2], vars);
      vars[varMatch[1]] = val !== null ? val : unquote(varMatch[2]);
      continue;
    }

    const rangeMatch = trimmed.match(/^for\s+(\w+)\s+in\s+range\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*:$/);
    if (rangeMatch) {
      inRange = { vName: rangeMatch[1], start: Number(rangeMatch[2]), end: Number(rangeMatch[3]) };
      rangeIndent = indent;
      continue;
    }

    const ifMatch = trimmed.match(/^if\s+(.+):$/);
    if (ifMatch) {
      inIf = true;
      currentIfIndent = indent;
      ifTrue = evaluateCondition(ifMatch[1], vars);
      continue;
    }

    if (trimmed === 'else:' && inIf) {
      ifTrue = !ifTrue;
      continue;
    }

    if (inIf && indent > currentIfIndent && !ifTrue) continue;

    const pm = trimmed.match(/^print\s*\(([^)]+)\)$/);
    if (pm) {
      const evaluated = safeEvalArithmetic(pm[1], vars);
      out.push(evaluated !== null ? String(evaluated) : unquote(pm[1]));
    }
  }

  return { output: out.join('\n') };
}

function simulateCpp(code: string): { output: string; error?: string } {
  const clean = stripComments(code, 'C++');
  const vars: Record<string, string | number> = {};
  const structs: Record<string, Record<string, string | number>> = {};
  const out: string[] = [];

  // Extract struct instance like: Vektor2 v = {10, 20};
  const structDef = clean.match(/struct\s+(\w+)\s*\{([^}]*)\}/);
  if (structDef) {
    const fields = [...structDef[2].matchAll(/\b(?:int|float|double)\s+(\w+)\s*;/g)].map((x) => x[1]);
    const instRe = new RegExp(`${structDef[1]}\\s+(\\w+)\\s*=\\s*\\{([^}]*)\\}\\s*;`);
    const instMatch = clean.match(instRe);
    if (instMatch) {
      const vals = instMatch[2].split(',').map((v) => parseNumberLiteral(v) ?? unquote(v));
      const obj: Record<string, string | number> = {};
      fields.forEach((f, idx) => {
        if (vals[idx] !== undefined) obj[f] = vals[idx];
      });
      structs[instMatch[1]] = obj;
    }
  }

  // Extract variables
  const declRe = /\b(?:const\s+)?(?:int|float|double|std::string)\s+(\w+)\s*=\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(clean)) !== null) {
    const val = safeEvalArithmetic(m[2], vars);
    vars[m[1]] = val !== null ? val : unquote(m[2]);
  }

  const evalCoutExpr = (expr: string): string =>
    expr
      .split('<<')
      .map((p) => p.trim())
      .filter((p) => p !== 'std::endl' && p !== 'endl' && p !== '"\\n"')
      .map((p) => {
        const dot = p.match(/^(\w+)\.(\w+)$/);
        if (dot && structs[dot[1]] && dot[2] in structs[dot[1]]) {
          return String(structs[dot[1]][dot[2]]);
        }
        return p in vars ? String(vars[p]) : unquote(p);
      })
      .join('');

  // for loop
  const forMatch = clean.match(
    /for\s*\(\s*int\s+(\w+)\s*=\s*(\d+)\s*;\s*\1\s*(<=|<)\s*(\d+)\s*;\s*(?:\1\+\+|\+\+\1|\1\s*\+=\s*1)\s*\)\s*\{([^}]*)\}/,
  );
  if (forMatch) {
    const loopVar = forMatch[1];
    const start = Number(forMatch[2]);
    const limit = forMatch[3] === '<=' ? Number(forMatch[4]) : Number(forMatch[4]) - 1;
    const coutStmt = forMatch[5].match(/(?:std::)?cout\s*<<([^;]+);/);
    if (coutStmt) {
      for (let i = start; i <= Math.min(limit, start + 20); i++) {
        vars[loopVar] = i;
        out.push(evalCoutExpr(coutStmt[1]));
      }
      return { output: out.join('\n') };
    }
  }

  // if / else block
  const ifElse = clean.match(/if\s*\(([^)]+)\)\s*\{([^}]*)\}(?:\s*else\s*\{([^}]*)\})?/);
  if (ifElse) {
    const chosen = evaluateCondition(ifElse[1], vars) ? ifElse[2] : (ifElse[3] || '');
    const coutStmt = chosen.match(/(?:std::)?cout\s*<<([^;]+);/);
    if (coutStmt) return { output: evalCoutExpr(coutStmt[1]) };
    return { output: '' };
  }

  // Standalone cout
  const coutRegex = /(?:std::)?cout\s*<<([^;]+);/g;
  while ((m = coutRegex.exec(clean)) !== null) {
    out.push(evalCoutExpr(m[1]));
  }

  return { output: out.join('\n') };
}

export function checkUnitCode(unit: LessonUnit, code: string): CheckResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      passed: false,
      output: '',
      outputError: 'Editör boş görünüyor. Önce görev kodunu yazmalısın.',
      criteria: unit.checks.map((c) => ({
        id: c.id,
        label: c.label,
        passed: false,
        errorMessage: c.errorMessage,
      })),
      summaryMessage: 'Kod boş bırakılamaz. İpucu butonuna tıklayarak yardım alabilirsin.',
    };
  }

  const stripped = stripComments(code, unit.language);
  let sim: { output: string; error?: string } = { output: '' };

  switch (unit.language) {
    case 'JavaScript':
      sim = runJavaScript(stripped);
      break;
    case 'TypeScript':
      sim = runJavaScript(stripSimpleTsTypes(stripped));
      break;
    case 'Python':
      sim = simulatePython(code);
      break;
    case 'Lua':
    case 'Luau':
      sim = simulateLuau(code);
      break;
    case 'C#':
      sim = simulateCSharp(code);
      break;
    case 'GDScript':
      sim = simulateGDScript(code);
      break;
    case 'C++':
      sim = simulateCpp(code);
      break;
    case 'HTML/CSS':
      sim = { output: 'Canlı önizleme güncellendi.' };
      break;
  }

  const criteria: CheckCriterionResult[] = unit.checks.map((rule) => {
    let ok = true;
    if (rule.pattern) {
      const re = new RegExp(rule.pattern, rule.flags || '');
      if (!re.test(stripped)) ok = false;
    }
    if (rule.forbidPattern) {
      const re = new RegExp(rule.forbidPattern, rule.flags || '');
      if (re.test(stripped)) ok = false;
    }
    if (rule.outputIncludes !== undefined) {
      if (!sim.output.includes(rule.outputIncludes)) ok = false;
    }
    return {
      id: rule.id,
      label: rule.label,
      passed: ok,
      errorMessage: ok ? undefined : rule.errorMessage,
    };
  });

  const passed = !sim.error && criteria.every((c) => c.passed);
  const failedCount = criteria.filter((c) => !c.passed).length;

  let summaryMessage = '';
  if (passed) {
    summaryMessage = `Tebrikler! Tüm kontroller geçti. (+${unit.xp} XP)`;
  } else if (sim.error) {
    summaryMessage = sim.error;
  } else {
    summaryMessage = `${failedCount} kontrol henüz geçmedi. İpucu açabilir veya sınırsız kez tekrar deneyebilirsin.`;
  }

  return {
    passed,
    output: sim.output,
    outputError: sim.error,
    criteria,
    summaryMessage,
  };
}
