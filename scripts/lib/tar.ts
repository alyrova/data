/**
 * @purpose A small, deterministic tar writer (ustar, gzip) with no dependencies.
 * @why     The release tarball must be byte for byte the same on every machine, so its SHA-256 can be
 *          pinned by alyrova/cloud. Files are sorted, and owner, time and mode are fixed. Node's gzip
 *          is called with a fixed level, and the header carries no name or time.
 */
import { gzipSync } from "node:zlib";

export type Entry = { path: string; data: Uint8Array };

const enc = new TextEncoder();
/** 2026-12-01T00:00:00Z. A fixed time, so the archive does not change from run to run. */
export const fixedTime = 1796083200;

function field(value: string, length: number): Uint8Array {
  const bytes = enc.encode(value);
  if (bytes.length > length) throw new Error(`tar field too long: ${value}`);
  const out = new Uint8Array(length);
  out.set(bytes);
  return out;
}

const octal = (n: number, length: number) => field(n.toString(8).padStart(length - 1, "0"), length);

function splitPath(p: string): { name: string; prefix: string } {
  if (enc.encode(p).length <= 100) return { name: p, prefix: "" };
  const cut = p.lastIndexOf("/", p.length - 1);
  for (let i = cut; i > 0; i = p.lastIndexOf("/", i - 1)) {
    const prefix = p.slice(0, i);
    const name = p.slice(i + 1);
    if (enc.encode(prefix).length <= 155 && enc.encode(name).length <= 100) return { name, prefix };
  }
  throw new Error(`path too long for tar: ${p}`);
}

function header(p: string, size: number): Uint8Array {
  const { name, prefix } = splitPath(p);
  const h = new Uint8Array(512);
  const put = (offset: number, bytes: Uint8Array) => h.set(bytes, offset);
  put(0, field(name, 100));
  put(100, octal(0o644, 8));
  put(108, octal(0, 8));
  put(116, octal(0, 8));
  put(124, octal(size, 12));
  put(136, octal(fixedTime, 12));
  put(148, enc.encode("        "));
  put(156, enc.encode("0"));
  put(257, enc.encode("ustar\0"));
  put(263, enc.encode("00"));
  put(265, field("root", 32));
  put(297, field("root", 32));
  put(345, field(prefix, 155));
  const sum = h.reduce((a, b) => a + b, 0);
  put(148, enc.encode(`${sum.toString(8).padStart(6, "0")}\0 `));
  return h;
}

/** Make the tar bytes, with entries sorted by path. */
export function makeTar(entries: Entry[]): Uint8Array {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const parts: Uint8Array[] = [];
  for (const e of sorted) {
    parts.push(header(e.path, e.data.length), e.data);
    const pad = (512 - (e.data.length % 512)) % 512;
    if (pad) parts.push(new Uint8Array(pad));
  }
  parts.push(new Uint8Array(1024));
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/**
 * Make the gzip bytes. Node writes no file name and a zero time into the header. The operating system byte
 * (offset 9) differs by platform, so it is set to 3 (Unix) here.
 */
export function makeTarGz(entries: Entry[]): Uint8Array {
  const gz = new Uint8Array(gzipSync(makeTar(entries), { level: 9 }));
  gz[9] = 3;
  return gz;
}
