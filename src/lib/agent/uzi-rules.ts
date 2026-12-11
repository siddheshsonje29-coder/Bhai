export interface UziRuleEntry {
  id: string;
  university: string;
  topic: string;
  keywords: string[];
  summary: string;
  details: string[];
}

export const UZI_DEMO_SOURCE_LABEL =
  "Seeded Demo University Rules Fixture (Brainheaters POC — verify against official university circular)";

export const UZI_DEMO_RULES: UziRuleEntry[] = [
  {
    id: "mu-atkt-passing",
    university: "Mumbai University",
    topic: "ATKT & Passing Criteria",
    keywords: ["atkt", "kt", "pass", "passing", "40%", "internal", "end semester", "back", "clear"],
    summary:
      "Demo fixture for Mumbai University Engineering (Choice-Based Credit System): minimum 40% in End-Semester Exam (e.g., 32/80) AND 40% in Internal Assessment (e.g., 8/20), passed separately.",
    details: [
      "Theory End-Sem (80 marks) + Internal Assessment (20 marks) require separate 40% passing heads (32/80 and 8/20 in typical CBCS courses).",
      "ATKT eligibility (demo rule): students with up to 5–8 failed heads across consecutive semesters may typically carry forward into the next academic year, subject to current MU ordinance.",
      "Priority for clearing an ATKT: pass the End-Semester theory head first by targeting high-weightage modules and previous year questions.",
    ],
  },
  {
    id: "mu-grace-marks",
    university: "Mumbai University",
    topic: "Grace Marks & Condonation",
    keywords: ["grace", "condonation", "ordinance", "revaluation", "1 mark", "2 marks", "3 marks"],
    summary:
      "Demo fixture for MU Grace Marks: limited grace marks (commonly up to 1% of aggregate or up to 3–5 marks under specific ordinances like O.5042/O.5043) are conditional and never guaranteed.",
    details: [
      "Grace marks apply only if the student passes all other heads or meets strict aggregate conditions.",
      "Do not rely on grace marks when planning ATKT recovery—aim for at least 45–50% buffer above the 32/80 threshold.",
    ],
  },
  {
    id: "gu-exam-passing",
    university: "Gujarat University",
    topic: "Passing & Backlog Rules",
    keywords: ["gujarat", "passing", "backlog", "atkt", "credit", "exam", "internal"],
    summary:
      "Demo fixture for Gujarat University B.E./B.Tech: separate minimum passing in university theory exam and internal/practical evaluation (typically 40% / D grade threshold depending on regulation).",
    details: [
      "Students must clear both continuous internal evaluation and end-semester theory heads.",
      "Remedial / ATKT exam attempts are scheduled per semester cycle—check the official Gujarat University exam portal circular for exact deadlines.",
    ],
  },
  {
    id: "sppu-passing-atkt",
    university: "Pune University",
    topic: "SPPU Passing, In-Sem & End-Sem",
    keywords: ["pune", "sppu", "insem", "endsem", "atkt", "credits", "passing"],
    summary:
      "Demo fixture for SPPU (Pune University) Engineering: In-Sem (30) + End-Sem (70) typically require 40% combined with a minimum End-Sem score threshold (commonly 28/70).",
    details: [
      "Year-down / ATKT progression depends on earned credit percentage across first/second/third year.",
      "Always cross-check SPPU's latest 2019/2024 pattern circular for exact credit carry-forward limits.",
    ],
  },
];

export function queryUziDemoRules(university: string, queryText: string): {
  matched: boolean;
  entry: UziRuleEntry | null;
  guidance: string;
  sourceLabel: string;
  requiresVerification: boolean;
} {
  const normalizedUni = university.toLowerCase();
  const normalizedQuery = queryText.toLowerCase();

  const uniMatches = UZI_DEMO_RULES.filter(
    (rule) =>
      rule.university.toLowerCase().includes(normalizedUni) ||
      normalizedUni.includes(rule.university.toLowerCase()),
  );

  const candidates = uniMatches.length > 0 ? uniMatches : UZI_DEMO_RULES;

  let best: { rule: UziRuleEntry; score: number } | null = null;
  for (const rule of candidates) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (normalizedQuery.includes(kw)) {
        score += 1;
      }
    }
    if (!best || score > best.score) {
      best = { rule, score };
    }
  }

  if (!best || best.score === 0) {
    // If query mentions a university we do have, return its general passing rule with explicit verification note
    if (uniMatches.length > 0) {
      const fallbackEntry = uniMatches[0];
      return {
        matched: false,
        entry: fallbackEntry,
        guidance:
          `${fallbackEntry.summary}\n` +
          `Note: Your specific question goes beyond the seeded demo rules for ${university}. Official university circular verification is required.`,
        sourceLabel: UZI_DEMO_SOURCE_LABEL,
        requiresVerification: true,
      };
    }

    return {
      matched: false,
      entry: null,
      guidance:
        `No matching regulation was found in the seeded demo knowledge source for "${university}". Official verification with your university examination cell / circular is required.`,
      sourceLabel: UZI_DEMO_SOURCE_LABEL,
      requiresVerification: true,
    };
  }

  return {
    matched: true,
    entry: best.rule,
    guidance: [best.rule.summary, ...best.rule.details.map((d) => `- ${d}`)].join("\n"),
    sourceLabel: UZI_DEMO_SOURCE_LABEL,
    requiresVerification: true,
  };
}
