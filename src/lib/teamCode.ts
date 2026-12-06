export const MAX_MENTOR_TEAMS = 5;

const CANONICAL_TEAM_SEQUENCE: Record<string, number> = {
  "team-601": 1,
  "innovatex team": 1,
  "team-602": 2,
  "neural vision squad": 2,
  "team-603": 3,
  "edgerobotics lab": 3,
  "team-604": 4,
  "cybervanguard": 4,
  "team-701": 5,
  "ev-powerpulse": 5,
  "team-702": 6,
  "solarledger microgrid": 6,
  "team-703": 7,
  "team-704": 8,
  "team-801": 9,
  "aerodefect ai": 9,
  "team-802": 10,
  "cybertrust protocols": 10,
  "team-803": 11,
  "quantum shield": 11,
  "team-804": 12,
  "gridpulse ai": 12,
  "team-501": 13,
  "codecrafters alpha": 13,
};

/**
 * Extracts a clean 3-letter uppercase identifier from a mentor or reviewer name
 * (e.g. "Prof. Kalyani" -> "KAL", "Dr. Nalini Patil" -> "NAL").
 */
export function getFaculty3LetterCode(name?: string | null): string {
  if (!name) return "";
  const stripped = name
    .replace(/^(dr\.?|prof\.?|mr\.?|mrs\.?|ms\.?)\s+/i, "")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase();
  if (!stripped) return "";
  return stripped.slice(0, 3).padEnd(3, "X");
}

/**
 * Resolves a stable 3-digit team sequence string (e.g. "001", "002").
 */
export function getTeamSequenceNumber(team: any, fallbackIndex = 0, allTeams?: any[]): string {
  if (team?.sequenceNumber) {
    return String(team.sequenceNumber).padStart(3, "0");
  }

  const candidates = [
    team?.id,
    team?.teamId,
    team?.teamName,
    team?.name,
    team?.alias,
  ]
    .filter(Boolean)
    .map((v: any) => String(v).trim().toLowerCase());

  for (const key of candidates) {
    if (CANONICAL_TEAM_SEQUENCE[key]) {
      return String(CANONICAL_TEAM_SEQUENCE[key]).padStart(3, "0");
    }
  }

  if (Array.isArray(allTeams) && allTeams.length > 0) {
    const idx = allTeams.findIndex(
      (t) =>
        (team?.id && (t.id === team.id || t.teamId === team.id)) ||
        (team?.teamId && (t.teamId === team.teamId || t.id === team.teamId)) ||
        (team?.teamName && (t.teamName === team.teamName || t.name === team.teamName)) ||
        (team?.name && (t.name === team.name || t.teamName === team.name))
    );
    if (idx !== -1) {
      return String(idx + 1).padStart(3, "0");
    }
  }

  if (team?.teamNumber) {
    const parsed = parseInt(String(team.teamNumber).replace(/\D/g, ""), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      const normalized = parsed > 99 ? parsed % 100 || 1 : parsed;
      return String(normalized).padStart(3, "0");
    }
  }

  return String(fallbackIndex + 1).padStart(3, "0");
}

/**
 * Formats a Team ID in the standard format: 2026/001/<MEN>-<REV>
 */
export function formatAssignedTeamId(
  team: any,
  options?: {
    fallbackIndex?: number;
    allTeams?: any[];
    mentorName?: string | null;
    reviewerName?: string | null;
    year?: number;
  }
): string {
  const year = options?.year ?? 2026;
  const seq = getTeamSequenceNumber(team, options?.fallbackIndex ?? 0, options?.allTeams);

  const mentor =
    options?.mentorName !== undefined
      ? options.mentorName
      : team?.mentor?.name || (team?.mentorName && team.mentorName !== "Unassigned" ? team.mentorName : "");

  const reviewer =
    options?.reviewerName !== undefined
      ? options.reviewerName
      : team?.assignment?.reviewerName ||
        team?.reviewer?.name ||
        (team?.reviewerName && team.reviewerName !== "Unassigned" ? team.reviewerName : "");

  const mCode = getFaculty3LetterCode(mentor);
  const rCode = getFaculty3LetterCode(reviewer);

  if (mCode && rCode) return `${year}/${seq}/${mCode}-${rCode}`;
  if (mCode) return `${year}/${seq}/${mCode}`;
  if (rCode) return `${year}/${seq}/${rCode}`;
  return `${year}/${seq}`;
}

const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Normalizes user-entered or stored team join codes for comparison.
 */
export function normalizeTeamJoinCode(code?: string | null): string {
  return String(code || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

/**
 * Generates a unique, human-readable team join code (e.g. PH-7K9M2Q).
 */
export function generateTeamJoinCode(
  existingCodes?: Iterable<string | null | undefined> | Array<string | null | undefined>,
  length = 6
): string {
  const taken = new Set<string>();
  if (existingCodes) {
    for (const c of Array.from(existingCodes)) {
      const normalized = normalizeTeamJoinCode(c);
      if (normalized) taken.add(normalized);
    }
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    let suffix = "";
    for (let i = 0; i < length; i++) {
      suffix += JOIN_CODE_ALPHABET[Math.floor(Math.random() * JOIN_CODE_ALPHABET.length)];
    }
    const candidate = `PH-${suffix}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }

  return `PH-${Date.now().toString(36).toUpperCase().slice(-length)}`;
}
