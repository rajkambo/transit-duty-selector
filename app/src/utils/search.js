const SEARCH_TOKEN_RE =
  /(?:^|[\s,]+)((?:(?:line|block)\s+)?\d+(?:\s*[-–]\s*\d+)?(?=$|[\s,])|[^\s,]+)/gi;

const LINE_BLOCK_PAIR_RE = /^(?:(?:line|block)\s+)?(\d+)\s*[-–]\s*(\d+)$/i;
const LINE_NUMBER_RE = /^line\s+(\d+)$/i;
const BLOCK_NUMBER_RE = /^block\s+(\d+)$/i;

export function matchesSearch(duty, search) {
  if (!search.trim()) return true;

  const tokens = Array.from(search.matchAll(SEARCH_TOKEN_RE), (match) => match[1]);
  if (!tokens.length) return true;
  const profiles = duty.profiles ?? [];
  const pieces = profiles.flatMap((profile) => profile.pieces ?? []);
  const profileBits = profiles.flatMap((profile) => [
    profile.daily_duty_number,
    profile.start_location,
    profile.end_location,
  ]);
  const haystack = [
    duty.roster_number,
    duty.daily_duty_number,
    duty.duty_type,
    duty.start_location,
    duty.end_location,
    ...profileBits,
    ...(duty.routes ?? []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return tokens.some((token) => {
    const pair = token.match(LINE_BLOCK_PAIR_RE);
    if (pair) {
      return pieces.some(
        (piece) =>
          String(piece.line_group) === pair[1] &&
          String(piece.block_number) === pair[2],
      );
    }

    const line = token.match(LINE_NUMBER_RE);
    if (line) {
      return pieces.some((piece) => String(piece.line_group) === line[1]);
    }

    const block = token.match(BLOCK_NUMBER_RE);
    if (block) {
      return pieces.some((piece) => String(piece.block_number) === block[1]);
    }

    return haystack.includes(token.toLowerCase());
  });
}
