/**
 * Trims filler from catalog descriptions: sentences that only restate the item's
 * own metadata ("The record includes subject tags for…"), generic praise ("A useful
 * reference for designers."), contributor credits, and scraped link labels
 * ("View Projects"), and Are.na channel samples ("Opening selections include…"). Sentences that describe the thing itself are kept as written.
 */

type FillerRule = { reason: string; test: RegExp };

const fillerRules: FillerRule[] = [
  // Talks about the catalog record rather than the thing.
  { reason: 'describes the record', test: /^(the|this)\s+(catalog(ue)?\s+)?(record|entry|listing|item)\b/i },
  // Restates tags, formats, media, era, places or category.
  { reason: 'restates tags', test: /\b(subject|topic|format|medium|media|period|era|place|creator)\s+tags?\b/i },
  { reason: 'restates tags', test: /\btags?\s+(for|such as|including|include|like|covering)\b/i },
  { reason: 'restates tags', test: /\b(formats?|medi(a|ums?)|periods?|places?|creators?)\s+(such as|including|like)\b/i },
  { reason: 'restates tags', test: /\b(is|are|was|were|been|being)\s+(tagged|filed|categori[sz]ed|catalogu?ed|shelved|classified|listed|grouped|sorted)\s+(under|as|in|with|into)\b/i },
  { reason: 'restates tags', test: /\b(source|collection)\s+type\b/i },
  { reason: 'restates tags', test: /\b(belongs|sits|falls)\s+(in|under|within)\s+(the\s+)?[\w &/-]+\s+(category|shelf|group)\b/i },
  // Generic praise with no information.
  { reason: 'generic praise', test: /^(it|this|they|these|the (site|archive|collection|resource))\s+(is|are|makes for|serves as|works as|offers|provides|remains)\s+(a\s+|an\s+)?(very\s+|really\s+|particularly\s+)?(useful|helpful|handy|valuable|good|great|rich|solid|excellent|wonderful|fantastic|nice)\s+(reference|resource|source|starting point|place|destination|tool|archive|collection)\b/i },
  { reason: 'generic praise', test: /^(a|an)\s+(very\s+|really\s+)?(useful|helpful|handy|valuable|good|great|rich|solid|excellent|wonderful)\s+(reference|resource|source|starting point|place|destination)\b[^.!?]*[.!?]?$/i },
  { reason: 'generic praise', test: /^(useful|helpful|handy|ideal|great|perfect)\s+(for|as)\b[^.!?]*[.!?]?$/i },
  { reason: 'generic praise', test: /^(well\s+)?worth\s+(a\s+(look|visit|browse)|exploring|browsing|bookmarking|visiting)\b/i },
  // Are.na import samples: lists of whatever the channel happened to open with.
  { reason: 'channel sample', test: /^((its|the|this channel's|the channel's)\s+)?(opening|early|earliest|first|latest|recent|initial|sampled?)\s+(selections?|blocks?|items?|entries|posts?|picks|images|contents?|connections)\b/i },
  { reason: 'channel sample', test: /^(selections?|samples?|sampled blocks?|highlights?|picks)\s+(include|includes|including|range|span|feature)\b/i },
  { reason: 'channel sample', test: /^(the|this)\s+(are\.na\s+)?channel\s+(opens|starts|begins|leads)\s+with\b/i },
  { reason: 'channel sample', test: /\b(opening|early|first)\s+(selections?|blocks?)\s+(include|includes|including|range|span|feature|such as)\b/i },
  { reason: 'channel sample', test: /^((a|an|the|this)\s+)?(public\s+)?are\.na\s+channel\s+(with|of|containing|holding)\s+[\d,]+\s+(blocks?|items?|connections)\b[^.!?]*[.!?]?$/i },
  // Credits that duplicate the contributor field.
  { reason: 'contributor credit', test: /^(contributed|added|submitted|shared|found|saved|suggested)\s+by\b/i },
  // Link labels scraped from the source page.
  { reason: 'link label', test: /^(view|visit|see|explore|read|learn|browse|discover)\s+(the\s+)?(projects?|website|site|more|work|collection|archive|gallery|here)[.!]?$/i },
  { reason: 'link label', test: /^(click|tap)\s+(here|through)\b/i },
];

/** Padding clauses that trail a real sentence: ", making it a useful reference for…". */
const sampleClause = /[,;]\s*(with|including|whose)\s+(its\s+|the\s+)?(opening|early|first)\s+(selections?|blocks?|items?|entries)\b[^.!?]*(?=[.!?]?$)/i;
const fillerClause = /,\s*(making it|which makes it|so it is|so it's)\s+(a\s+|an\s+)?(very\s+)?(useful|helpful|handy|valuable|good|great|rich|solid|excellent)\b[^.!?]*(?=[.!?]?$)/i;

export type TrimmedDescription = {
  /** The trimmed text, or null when nothing but filler was left. */
  description: string | null;
  removed: { sentence: string; reason: string }[];
  changed: boolean;
};

function splitSentences(text: string): string[] {
  // Split after . ! ? when the next sentence starts with a capital, digit or quote,
  // so "e.g. posters" and "approx. 300" stay together.
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+(?=["“‘(]?[A-Z0-9])/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function trimDescriptionFiller(text: string | null | undefined): TrimmedDescription {
  const original = (text ?? '').trim();
  if (!original) return { description: text ? null : (text ?? null), removed: [], changed: Boolean(text && !original) };

  const kept: string[] = [];
  const removed: TrimmedDescription['removed'] = [];
  for (const part of splitSentences(original)) {
    let sentence = part;
    const clause = sentence.match(fillerClause) ?? sentence.match(sampleClause);
    if (clause && clause.index != null && clause.index > 0) {
      const ending = /[.!?]$/.test(sentence) ? sentence.slice(-1) : '.';
      removed.push({ sentence: clause[0].replace(/^[,;]\s*/, ''), reason: sentence.match(fillerClause) ? 'generic praise' : 'channel sample' });
      sentence = sentence.slice(0, clause.index).trimEnd() + ending;
    }
    const rule = fillerRules.find(({ test }) => test.test(sentence));
    if (rule) {
      removed.push({ sentence, reason: rule.reason });
      continue;
    }
    kept.push(sentence);
  }

  const description = kept.length ? kept.join(' ') : null;
  return { description, removed, changed: removed.length > 0 };
}
