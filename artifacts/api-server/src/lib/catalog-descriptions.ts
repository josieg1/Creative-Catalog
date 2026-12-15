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
  { reason: 'restates tags', test: /^(formats?|medi(a|ums?)|periods?|places?|creators?)\s+(such as|including|like)\b/i },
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
  { reason: 'block count', test: /^((a|an|the|this)\s+)?(public\s+)?(?:are\.na\s+)?channel\s+(?:(?:has|contains|includes|with|of|containing|holding)\s+)?(?:(?:about|around|approximately|over|nearly|more than)\s+)?\d[\d,]*(?:\.\d+)?\s*(?:k|m|thousand|million)?\+?\s+blocks?(?:\s+(?:on|from)\s+are\.na)?[.!]?$/i },
  { reason: 'block count', test: /^(?:(?:about|around|approximately|over|nearly|more than)\s+)?\d[\d,]*(?:\.\d+)?\s*(?:k|m|thousand|million)?\+?\s+blocks?[.!]?$/i },
  // Credits that duplicate the contributor field.
  { reason: 'contributor credit', test: /^(curated|contributed|added|submitted|shared|found|saved|suggested)\s+by\b/i },
  // Link labels scraped from the source page.
  { reason: 'link label', test: /^(view|visit|see|explore|read|learn|browse|discover)\s+(the\s+)?(projects?|website|site|more|work|collection|archive|gallery|here)[.!]?$/i },
  { reason: 'link label', test: /^(click|tap)\s+(here|through)\b/i },
];

/** Padding clauses that trail a real sentence: ", making it a useful reference for…". */
const sampleClause = /[,;]\s*(with|including|whose)\s+(its\s+|the\s+)?(opening|early|first)\s+(selections?|blocks?|items?|entries)\b[^.!?]*(?=[.!?]?$)/i;
const fillerClause = /,\s*(making it|which makes it|so it is|so it's)\s+(a\s+|an\s+)?(very\s+)?(useful|helpful|handy|valuable|good|great|rich|solid|excellent)\b[^.!?]*(?=[.!?]?$)/i;
const blockCountClause = /[,;]\s*(?:with|containing|holding)\s+(?:(?:about|around|approximately|over|nearly)\s+)?\d[\d,]*(?:\.\d+)?\s*(?:k|m|thousand|million)?\+?\s+blocks?(?=[.!?]?$)/i;
const contributorClause = /[,;]\s*(?:curated|contributed|added|submitted|shared|found|saved|suggested)\s+by\b[^.!?]*(?=[.!?]?$)/i;
const blockCountAnywhere = /\b\d[\d,]*(?:\.\d+)?\s*(?:k|m|thousand|million)?\+?\s+blocks?\b/i;

export type TrimmedDescription = {
  /** The trimmed text, or null when nothing but filler was left. */
  description: string | null;
  removed: { sentence: string; reason: string }[];
  /** Cases that need a person to review before any cleanup is applied. */
  reviewReasons: string[];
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
  if (!original) return { description: text ? null : (text ?? null), removed: [], reviewReasons: [], changed: Boolean(text && !original) };

  const kept: string[] = [];
  const removed: TrimmedDescription['removed'] = [];
  const reviewReasons: string[] = [];
  for (const part of splitSentences(original)) {
    let sentence = part;
    // Inline block counts can be part of a useful sentence. Keep those sentences
    // untouched and flag them instead of guessing how to rewrite their grammar.
    if (blockCountAnywhere.test(sentence) && !blockCountClause.test(sentence)) {
      const fullCountSentence = fillerRules.some(({ reason, test }) => reason === 'block count' && test.test(sentence));
      const otherFillerSuffix = [fillerClause, sampleClause, contributorClause].some((pattern) => pattern.test(sentence));
      if (!fullCountSentence && !otherFillerSuffix) {
        reviewReasons.push('Ambiguous: a block count appears in a descriptive sentence; left unchanged for manual review.');
        kept.push(sentence);
        continue;
      }
    }

    const clauseRules = [
      { pattern: fillerClause, reason: 'generic praise' },
      { pattern: sampleClause, reason: 'channel sample' },
      { pattern: blockCountClause, reason: 'block count' },
      { pattern: contributorClause, reason: 'contributor credit' },
    ];
    for (let pass = 0; pass < clauseRules.length; pass += 1) {
      const clause = clauseRules
        .map(({ pattern, reason }) => ({ match: sentence.match(pattern), reason }))
        .find(({ match }) => match?.index != null && match.index > 0);
      if (!clause?.match || clause.match.index == null) break;
      const ending = /[.!?]$/.test(sentence) ? sentence.slice(-1) : '.';
      removed.push({ sentence: clause.match[0].replace(/^[,;]\s*/, ''), reason: clause.reason });
      sentence = sentence.slice(0, clause.match.index).trimEnd() + ending;
    }
    if (blockCountAnywhere.test(sentence) && !blockCountClause.test(sentence)) {
      const fullCountSentence = fillerRules.some(({ reason, test }) => reason === 'block count' && test.test(sentence));
      if (!fullCountSentence) {
        reviewReasons.push('Ambiguous: a block count remains in a descriptive sentence; left unchanged for manual review.');
      }
    }
    const rule = fillerRules.find(({ test }) => test.test(sentence));
    if (rule) {
      removed.push({ sentence, reason: rule.reason });
      continue;
    }
    kept.push(sentence);
  }

  const description = kept.length ? kept.join(' ') : null;
  if (!description) reviewReasons.push('No descriptive text remains after removing recognized filler.');
  if (description && /^(?:and|or|with|including|which|that|but|as)\b/i.test(description)) {
    reviewReasons.push('Ambiguous: the remaining text starts mid-thought; left for manual review.');
  }
  if (description && /^(?:a|an|the|this)\s+(?:public\s+)?(?:are\.na\s+)?(?:channel|site|archive|collection|resource|directory|index|blog|project)\.?$/i.test(description)) {
    reviewReasons.push('Ambiguous: only a generic container remains; left for manual review.');
  }
  return { description, removed, reviewReasons: [...new Set(reviewReasons)], changed: removed.length > 0 };
}
