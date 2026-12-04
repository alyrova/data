#!/usr/bin/env node
/**
 * @purpose Merge what the research runs learned (learned-*.json: authorities, documents and
 *          processes) into the open data we already publish: the atlas, the documents catalogue
 *          and the processes set.
 * @why     Every research run adds to our source database (product doc 41, "Learning as we go").
 *          This script does it the same way each time, so the merge can be checked and rerun.
 *          It matches existing ids first and adds only new ones, in each set's own format and
 *          status rules. It never invents a fact: a field the research did not give is left
 *          empty or marked "not researched yet". Prints what it added, matched and left out.
 *
 * Rules it follows:
 * - Authorities. A national or federal body in a country with an atlas file becomes a registry
 *   there; an international or EU body goes to global.json; a state body becomes an agency of
 *   its region, under the atlas role its kind maps to. An address is checked only if the
 *   research opened that same page; otherwise it is found (P-236). A body with no atlas place
 *   (a county, a city, a legislature, a country with no atlas file) goes to the documents
 *   catalogue's own authorities.json. Aggregators are sources, not authorities: left out.
 * - Documents go into the catalogue's country file, with where the original is held, what it
 *   transacts and its entity kinds. Its id becomes `<country>.<slug>`, with the state in the
 *   slug and in `region`. The kind of transaction and the category are classified by a plain
 *   rule from the research's own sentence; the sentence is kept as written.
 * - Processes go into datasets/processes/learned.json, with references resolved.
 *
 * Usage: learned:merge [-- --from=/path/to/places]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const content = path.join(root, "datasets");
const fromArg = process.argv.find((a) => a.startsWith("--from="))?.slice("--from=".length);
const from = fromArg ?? "/home/claude/research/places";
const today = new Date().toISOString().slice(0, 10);

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const write = (p, data) => writeFileSync(p, `${JSON.stringify(data, null, 2)}\n`);
const log = { added: [], matched: [], left: [] };

// ---------------------------------------------------------------- the research
const runs = readdirSync(from)
  .filter((f) => /^learned-.+\.json$/.test(f))
  .sort()
  .map((f) => ({ run: f.replace(/^learned-|\.json$/g, ""), ...read(path.join(from, f)) }));
const firstOf = (key) => {
  const out = new Map();
  for (const r of runs) for (const x of r[key] ?? []) if (!out.has(x.id)) out.set(x.id, { ...x, run: r.run });
  return out;
};
const authorities = firstOf("authorities");
const documents = firstOf("documents");
const processes = firstOf("processes");

// ---------------------------------------------------------------- what we hold
const atlasFiles = ["us", "fr", "es", "it"];
const atlas = Object.fromEntries(atlasFiles.map((c) => [c, read(path.join(content, `atlas/${c}.json`))]));
const globalFile = read(path.join(content, "atlas/global.json"));
const localPath = path.join(content, "documents/authorities.json");
const local = read(localPath);

const norm = (u) => {
  try {
    const x = new URL(u);
    return `${x.hostname.replace(/^www\./, "")}${x.pathname.replace(/\/+$/, "")}`.toLowerCase();
  } catch {
    return "";
  }
};
const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
};
const https = (u) => (typeof u === "string" && u.startsWith("http://") ? `https://${u.slice(7)}` : u);

/** The same body under another id: written down by hand after reading both entries. */
const sameAs = {
  "us-faa-registry": "us-faa-aircraft-registry",
  "us-cms-healthcare-gov": "us-healthcare-gov",
  "us-cms.healthcare-gov": "us-healthcare-gov",
  "it-ade": "it-agenzia-entrate",
  "it-bancaditalia": "it-banca-italia",
  "es-registro-mercantil": "es-registradores",
};

const registryIds = () =>
  new Set([
    ...atlasFiles.flatMap((c) => atlas[c].registries.map((r) => r.id)),
    ...globalFile.registries.map((r) => r.id),
  ]);
const localIds = () => new Set(local.authorities.map((a) => a.id));

/** A learned kind of body as an atlas registry kind, or null when none fits. */
function registryKind(kind) {
  const k = kind.toLowerCase();
  const rules = [
    [/tax/, "tax"],
    [/health|exchange/, "health"],
    [/election|voting/, "vote"],
    [/aircraft|aviation|transport regulator/, "aviation"],
    [/vessel|boat|coast/, "maritime"],
    [/motor vehicle|driver/, "drive"],
    [/postal/, "post"],
    [/company|business regist|register operator|beneficial|lei/, "company"],
    [/central bank|financial regulator|bank/, "money"],
    [/court/, "courts"],
    [/gazette|statute|treaty|apostille/, "law"],
    [/statistic/, "civil"],
    [/emergency/, "public-safety"],
    [/employment/, "work"],
    [/visa|passport/, "identity"],
  ];
  return rules.find(([re]) => re.test(k))?.[1] ?? null;
}

/** A learned kind of state body as an atlas agency role, or null when none fits. */
function agencyRole(kind) {
  const k = kind.toLowerCase();
  const rules = [
    [/health insurance exchange/, "health"],
    [/election/, "elections"],
    [/business regist|company register|business register|business licen|franchise/, "companies"],
    [/driver|motor vehicle/, "driving"],
    [/boat|vessel/, "boating"],
    [/trust company|financial regulator/, "banking"],
    [/court/, "courts"],
    [/local government/, "local"],
    [/tax/, "tax"],
  ];
  return rules.find(([re]) => re.test(k))?.[1] ?? null;
}

const evidence = (a) => {
  const checked = a.source?.checked ?? today;
  const opened = a.source?.status === "read" && norm(a.source.url) === norm(a.url);
  return {
    verified: Boolean(a.url) && opened,
    found: Boolean(a.url) && !opened,
    checked,
    source: opened
      ? `Checked: the research run "${a.run}" opened this page on the checked date.`
      : `Found: named by the research run "${a.run}" on ${checked}, from ${a.source?.url ?? "its notes"}. The page itself was not opened for this entry.`,
  };
};

/** Where each learned authority id now lives: an atlas id, an agency (`US-FL/tax`) or a local id. */
const ref = new Map();

for (const a of authorities.values()) {
  const id = a.id;
  if (id.startsWith("agg.") || a.level === "private") {
    log.left.push(`authority ${id}: an aggregator or private source, not an authority`);
    continue;
  }
  if (sameAs[id]) {
    ref.set(id, sameAs[id]);
    log.matched.push(`authority ${id} = ${sameAs[id]}`);
    continue;
  }
  if (registryIds().has(id) || localIds().has(id)) {
    ref.set(id, id);
    log.matched.push(`authority ${id}`);
    continue;
  }
  const url = https(a.url ?? null);
  const j = a.jurisdiction;
  const country = j.slice(0, 2).toLowerCase();
  const national = ["federal", "national"].includes(a.level) && /^[A-Z]{2}$/.test(j);
  const cross = ["international", "supranational"].includes(a.level) || j === "INT" || j === "EU";
  const sameUrl = [...atlasFiles.flatMap((c) => atlas[c].registries), ...globalFile.registries].find(
    (r) => r.url && url && norm(r.url) === norm(url),
  );
  if ((national || cross) && sameUrl) {
    ref.set(id, sameUrl.id);
    log.matched.push(`authority ${id} = ${sameUrl.id} (same address)`);
    continue;
  }
  const kind = registryKind(a.kind);
  if (national && atlasFiles.includes(country) && kind) {
    atlas[country].registries.push({
      id,
      name: a.name,
      localName: a.name,
      kind,
      holds: `${a.kind[0].toUpperCase()}${a.kind.slice(1)}.`,
      url,
      ...evidence({ ...a, url }),
    });
    ref.set(id, id);
    log.added.push(`atlas ${country}: ${id} (${kind})`);
    continue;
  }
  if (cross && kind) {
    globalFile.registries.push({
      id,
      name: a.name,
      localName: a.name,
      kind,
      scope: j === "EU" ? "europe" : "global",
      holds: `${a.kind[0].toUpperCase()}${a.kind.slice(1)}.`,
      url,
      ...evidence({ ...a, url }),
    });
    ref.set(id, id);
    log.added.push(`atlas global: ${id} (${kind})`);
    continue;
  }
  const role = agencyRole(a.kind);
  const region = a.level === "state" ? atlas.us.regions.find((r) => r.code === j) : undefined;
  if (region && role) {
    // Role first: a state site can hold several offices, such as a Secretary of State that
    // runs both elections and companies, so a shared site alone does not make them the same.
    const sameRole = region.agencies.find((g) => g.role === role);
    if (sameRole) {
      const site = sameRole.url && url && host(sameRole.url) === host(url);
      ref.set(id, `${j}/${role}`);
      log.matched.push(
        `authority ${id} = ${j}/${role}${site ? " (same site)" : `: the atlas already names ${sameRole.name}; check if they differ`}`,
      );
    } else {
      const e = evidence({ ...a, url });
      region.agencies.push({
        role,
        name: a.name,
        url,
        verified: e.verified,
        found: e.found,
        checked: e.checked,
        source: e.source,
      });
      ref.set(id, `${j}/${role}`);
      log.added.push(`atlas us: ${j} agency ${role}, ${a.name}`);
    }
    continue;
  }
  // No atlas place yet: the catalogue's own list, as it does for countries the atlas lacks.
  const e = evidence({ ...a, url });
  local.authorities.push({
    id,
    country: cross ? "global" : country,
    name: a.name,
    holds: `${a.kind[0].toUpperCase()}${a.kind.slice(1)}${j.includes("-") ? `, ${j}` : ""}.`,
    url,
    verified: e.verified,
    found: e.found,
    checked: e.checked,
  });
  ref.set(id, id);
  log.added.push(`documents/authorities.json: ${id} (${a.level}, ${j})`);
}

// ---------------------------------------------------------------- documents
const docCountries = new Set(["us", "it", "es", "fr", "ca", "mx", "nl", "pt", "ch", "sg", "hk", "au", "de"]);
const countryNames = { de: "Germany" };
const docFiles = {};
/** The country files a document was added to or enriched in. Only these are written. */
const changed = new Set();
const docFile = (c) => {
  if (docFiles[c]) return docFiles[c];
  const p = path.join(content, `documents/countries/${c}.json`);
  docFiles[c] = existsSync(p)
    ? read(p)
    : { country: c, name: countryNames[c] ?? c.toUpperCase(), checked: today, documents: [] };
  return docFiles[c];
};
const allDocIds = () =>
  new Set(
    [...docCountries].flatMap((c) =>
      existsSync(path.join(content, `documents/countries/${c}.json`)) || docFiles[c]
        ? docFile(c).documents.map((d) => d.id)
        : [],
    ),
  );

/** The same document under another id, written down by hand after reading both entries. */
const sameDoc = {
  "us.ssn-card": "us.social-security-card",
  "us.passport": "us.passport-book",
  "us.faa-aircraft-registration": "us.faa-certificate-of-aircraft-registration",
};

/** A learned id as a catalogue id and region: us-fl.declaration becomes us.fl-declaration in US-FL. */
function catalogueId(id) {
  const [head, ...rest] = id.split(".");
  const slug = rest
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const parts = head.split("-");
  const country = parts[0];
  const state = parts[1] && /^[a-z]{2}$/.test(parts[1]) && country === "us" ? parts[1] : null;
  const prefix = parts.slice(1).join("-");
  return {
    country,
    id: `${country}.${prefix ? `${prefix}-` : ""}${slug}`,
    region: state ? `US-${state.toUpperCase()}` : null,
  };
}

/** What a document does in law, from the research's sentence: its leading verb first, then its words. */
const transactKind = (text) => {
  const t = text.trim().toLowerCase();
  const lead = [
    [
      /^(forms|creates|makes|transfers|conveys|converts|domesticates|grants|assigns|titles|establishes|incorporates)\b/,
      "creates-or-changes-a-right",
    ],
    [/^(lets|authori[sz]es|appoints|empowers|allows)\b/, "authorises"],
    [/^(shows|confirms|proves|evidences|names|lists|certifies|states|identifies|gives)\b/, "proves-a-fact"],
    [
      /^(records|reports|files|applies|declares|sworn|returns?|registers|requests|asks|claims|notifies)\b/,
      "records-an-event",
    ],
  ];
  const hit = lead.find(([re]) => re.test(t));
  if (hit) return hit[1];
  if (/power of attorney|\bauthori[sz](e|es|ation)\b|\bconsent|permit to|certificate of authority/.test(t))
    return "authorises";
  if (
    /\b(creat|transfer|convey|deed|incorporat|organi[sz]|establish|assign|conver(t|sion)|domesticat)/.test(t)
  )
    return "creates-or-changes-a-right";
  if (
    /\b(return|report|filing|files|record|declar|notice|minutes|resolution|receipt|affidavit|appl(y|ies|ication)|register)/.test(
      t,
    )
  )
    return "records-an-event";
  return "proves-a-fact";
};
const category = (d) => {
  const t = `${d.name} ${d.transacts}`.toLowerCase();
  // A court is named in many sentences in passing; only the document's own name counts for it.
  if (/\bcourts?\b|bankruptcy/i.test(d.name)) return "court";
  const rules = [
    [/visa|i-20|sevis|work permit|work authori[sz]ation|green card|permanent resident/, "immigration"],
    [/passport|social security|\bssn\b|identity|id card|i-9/, "identity"],
    [/\btrust\b|trustee|estate\b|probate|\bwill\b/, "trust-and-estate"],
    [/vehicle|driver|licence plate|boat|vessel|aircraft|8050/, "vehicle"],
    [/deed|homestead|property|mortgage|lien|land/, "property"],
    [/health|marketplace|insurance/, "health-cover"],
    [
      /llc|corporation|company|articles|incorporation|formation|organi[sz]ation|annual report|operating agreement|bylaws|minutes|resolution|registered agent|beneficial|boi\b|business licen|good standing|conversion|domestication|register extract|handelsregister|partnership/,
      "company",
    ],
    [
      /tax|return|1099|w-9|w-7|w-2|transcript|8821|2848|ein\b|itin|ss-4|withholding|fbar|8938|2555|franchise|earnings/,
      "tax",
    ],
    [/domicile|residen|voter|vote/, "civil-record"],
  ];
  return rules.find(([re]) => re.test(t))?.[1] ?? "licence-and-certificate";
};
const holderKinds = new Set(["llc", "corporation", "partnership", "nonprofit"]);
const appliesTo = (entities) => {
  const out = [];
  if (entities.some((e) => !holderKinds.has(e))) out.push("person");
  if (entities.some((e) => holderKinds.has(e))) out.push("company");
  return out.length ? out : ["person"];
};

/** Who issues a learned document: an id we know, a regional agency, or the research's words. */
function issuerOf(raw) {
  const token = /^[a-z0-9][a-z0-9.-]*/i.exec(raw ?? "")?.[0] ?? "";
  const r = ref.get(token) ?? (registryIds().has(token) || localIds().has(token) ? token : null);
  if (r && !r.includes("/")) return { issuer: r, issuedBy: raw };
  if (r) {
    const [code, role] = r.split("/");
    const agency = atlas.us.regions.find((x) => x.code === code)?.agencies.find((g) => g.role === role);
    return { issuer: null, issuerRole: role, issuedBy: agency ? `${agency.name} (${code})` : raw };
  }
  return { issuer: null, issuedBy: raw ?? "Not researched yet" };
}

const docRef = new Map();
for (const d of documents.values()) {
  const target = catalogueId(d.id);
  if (!docCountries.has(target.country)) {
    log.left.push(`document ${d.id}: no catalogue country for ${target.country}`);
    continue;
  }
  const fields = {
    originalAt: d.originalAt ?? null,
    transacts: d.transacts ? { kind: transactKind(d.transacts), text: d.transacts } : null,
    entities: d.entities ?? [],
  };
  const alias = sameDoc[d.id];
  if (alias && documents.has(alias)) {
    // Another learned entry for the same document: keep one, point here to it.
    docRef.set(d.id, catalogueId(alias).id);
    log.matched.push(`document ${d.id} = ${alias}`);
    continue;
  }
  const existing = alias ?? (allDocIds().has(target.id) ? target.id : null);
  const entry0 = existing ? docFile(existing.split(".")[0]).documents.find((x) => x.id === existing) : null;
  if (entry0) {
    // Already in the catalogue: add only the new fields, never change what is there.
    entry0.originalAt ??= fields.originalAt ?? undefined;
    entry0.transacts ??= fields.transacts ?? undefined;
    if (!entry0.entities?.length) entry0.entities = fields.entities;
    changed.add(existing.split(".")[0]);
    docRef.set(d.id, existing);
    log.matched.push(`document ${d.id} = ${existing}`);
    continue;
  }
  const src = d.source ?? null;
  const cat = category(d);
  const entry = {
    id: target.id,
    region: target.region,
    name: d.name,
    category: cat,
    ...issuerOf(d.issuer),
    appliesTo: appliesTo(d.entities ?? []),
    identifiers: [],
    fields: [],
    fieldsVerified: false,
    validity: { expires: null, terms: [], statement: "Not researched yet.", verified: false },
    related: [],
    howToGet: { url: src?.url ? https(src.url) : null, verified: false, found: Boolean(src?.url) },
    checked: src?.checked ?? today,
    sources: src?.url
      ? [
          {
            label: `Research run "${d.run}", ${src.status === "read" ? "read" : "found"}`,
            url: https(src.url),
            checked: src.checked ?? today,
          },
        ]
      : [],
    ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== null)),
    learnedFrom: `research:${d.run}`,
    ...(cat === "immigration"
      ? { note: "Immigration is a category only. The catalogue holds no rule about anyone's status." }
      : {}),
  };
  if (!entry.sources.length) {
    log.left.push(`document ${d.id}: no source`);
    continue;
  }
  docFile(target.country).documents.push(entry);
  changed.add(target.country);
  docRef.set(d.id, target.id);
  log.added.push(
    `documents ${target.country}: ${target.id} (${cat}, ${entry.transacts?.kind ?? "no transaction"})`,
  );
}

// ---------------------------------------------------------------- processes
const stepKinds = [
  ["prove-identity", /^(show|prove) (your )?identity|^prove who/i],
  ["notarise", /^(notari[sz]e|sign before a notary|have .* notari[sz]ed)/i],
  ["legalise", /^(legali[sz]e|get an apostille|apostille)/i],
  ["certify", /^certify/i],
  ["sign", /^sign/i],
  ["apply", /^apply/i],
  ["file", /^(file|submit|register)/i],
  ["pay", /^pay/i],
  ["deliver", /^(send|deliver|mail|serve)/i],
  ["wait", /^wait/i],
  ["receive", /^(receive|get|collect)/i],
  ["record", /^(record|keep)/i],
];
const kindOf = (text) => stepKinds.find(([, re]) => re.test(text.trim()))?.[0] ?? null;

const out = [...processes.values()].map((p) => {
  const head = p.id.split(".")[0];
  const parts = head.split("-");
  const country = parts[0] === "us" || parts[0].length === 2 ? parts[0] : head.slice(0, 2);
  const state =
    country === "us" && parts[1] && /^[a-z]{2}$/.test(parts[1]) ? `US-${parts[1].toUpperCase()}` : null;
  const authorityRaw = p.authority ?? null;
  const authorityToken = /^[a-z0-9][a-z0-9.-]*/i.exec(authorityRaw ?? "")?.[0] ?? "";
  const authority = ref.get(authorityToken) ?? null;
  return {
    id: p.id,
    name: p.name,
    country,
    jurisdiction: state ?? country.toUpperCase(),
    authority,
    authorityText: authority ? null : authorityRaw,
    entities: p.entities ?? [],
    steps: (p.steps ?? []).map((text) => ({ text, kind: kindOf(text) })),
    documents: (p.documents ?? []).map((x) => docRef.get(x) ?? x),
    produces: (p.produces ?? []).map((x) => docRef.get(x) ?? x),
    source: p.source ? { ...p.source, url: https(p.source.url) } : null,
    learnedFrom: `research:${p.run}`,
  };
});

// ---------------------------------------------------------------- write
const bump = (v) => {
  const stamp = today.replaceAll("-", ".");
  return v?.startsWith(stamp) ? `${stamp}-${Number(v.split("-")[1]) + 1}` : `${stamp}-1`;
};
for (const c of atlasFiles) {
  atlas[c].version = bump(atlas[c].version);
  write(path.join(content, `atlas/${c}.json`), atlas[c]);
}
globalFile.version = bump(globalFile.version);
write(path.join(content, "atlas/global.json"), globalFile);
write(localPath, local);
for (const c of changed) write(path.join(content, `documents/countries/${c}.json`), docFiles[c]);
write(path.join(content, "processes/learned.json"), {
  about:
    "Processes the research runs learned, each with its source. Steps are in the research's words; a step's kind is classified from its first words, or null. Authorities and documents are resolved to the atlas and the documents catalogue where we hold them.",
  runs: runs.map((r) => `research:${r.run}`),
  merged: today,
  processes: out,
});

console.log(
  `learned:merge: ${runs.length} runs, ${authorities.size} authorities, ${documents.size} documents, ${processes.size} processes.`,
);
for (const k of ["added", "matched", "left"]) {
  console.log(`\n${k} (${log[k].length})`);
  for (const line of log[k]) console.log(`  ${line}`);
}
