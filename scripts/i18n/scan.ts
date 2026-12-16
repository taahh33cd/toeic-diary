/**
 * Dùng chung cho check-untranslated / export-pairs: tìm file giao diện của một khu
 * (đi theo import từ thư mục route của khu) và chữ tiếng Việt trong đó.
 */
import ts from "typescript";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

export const ROOT = resolve(dirname(new URL(import.meta.url).pathname), "../..");
export const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹĂÂĐÊÔƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ]/;

/** Thư mục route của từng khu. */
export const AREA_ROUTES: Record<string, string[]> = {
  journal: ["app/(student)/journal"],
};

/** File giao diện được bỏ qua hẳn (nội dung giữ tiếng Việt theo spec). */
const SKIP = [/^lib\//, /\.test\.tsx?$/, /^app\/api\//, /\/route\.tsx?$/];

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(from), spec);
  else return null;
  for (const c of [base, base + ".tsx", base + ".ts", join(base, "index.tsx"), join(base, "index.ts")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

/** File .tsx/.ts (ngoài lib) mà các trang của khu dùng tới. */
export function areaFiles(area: string): string[] {
  const seen = new Set<string>();
  const queue = AREA_ROUTES[area].flatMap((d) => walk(join(ROOT, d)));
  while (queue.length) {
    const f = queue.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    const src = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true);
    src.forEachChild((n) => {
      if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
        if (ts.isImportDeclaration(n) && n.importClause?.isTypeOnly) return;
        const r = resolveImport(f, n.moduleSpecifier.text);
        if (r) queue.push(r);
      }
    });
  }
  return [...seen].map((f) => relative(ROOT, f)).filter((f) => !SKIP.some((re) => re.test(f))).sort();
}

export type Hit = { file: string; line: number; text: string };
export type Pair = { file: string; line: number; vi: string; en: string };

const isTCall = (n: ts.Node): n is ts.CallExpression =>
  ts.isCallExpression(n) && (
    (ts.isIdentifier(n.expression) && ["t", "label", "tr"].includes(n.expression.text)) ||
    (ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === "t"));

/** Chữ tiếng Việt nằm ngoài t(vi, en): JSX text, chuỗi, template. Bỏ qua dòng có `i18n-ignore`. */
export function scanFile(file: string): { hits: Hit[]; pairs: Pair[] } {
  const text = readFileSync(join(ROOT, file), "utf8");
  const lines = text.split("\n");
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const hits: Hit[] = [];
  const pairs: Pair[] = [];
  const lineOf = (n: ts.Node) => src.getLineAndCharacterOfPosition(n.getStart(src)).line + 1;
  const ignored = (ln: number) => /i18n-ignore/.test(lines[ln - 1] ?? "") || /i18n-ignore-next-line/.test(lines[ln - 2] ?? "");
  const str = (n: ts.Node) =>
    ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : ts.isTemplateExpression(n) ? n.getText(src).slice(1, -1) : null;

  function visit(n: ts.Node, inT: boolean) {
    if (isTCall(n) && n.arguments.length >= 2) {
      const vi = str(n.arguments[0]);
      const en = str(n.arguments[1]);
      if (vi != null && en != null) pairs.push({ file, line: lineOf(n), vi, en });
      n.arguments.slice(2).forEach((a) => visit(a, false));
      n.arguments.slice(0, 2).forEach((a) => visit(a, true));
      return;
    }
    // Chuỗi dùng làm khoá / so sánh / import không phải chữ hiển thị
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    const s = ts.isJsxText(n) ? n.text : str(n);
    if (s != null && VI.test(s) && !inT) {
      const ln = lineOf(n);
      if (!ignored(ln)) hits.push({ file, line: ln, text: s.trim().replace(/\s+/g, " ").slice(0, 90) });
      if (!ts.isTemplateExpression(n)) return;
    }
    ts.forEachChild(n, (c) => visit(c, inT));
  }
  visit(src, false);
  return { hits, pairs };
}
