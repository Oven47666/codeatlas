import type { IPracticeReview, IProgressSnapshot, IsoDateTime, LessonId } from '../../types';

export type ReviewAction = 'pass' | 'miss' | 'star';

export function applyReview(snapshot: IProgressSnapshot, id: LessonId, action: ReviewAction, now: IsoDateTime): IProgressSnapshot {
  const before = snapshot.reviews[id];
  const next: IPracticeReview = before ? { ...before, updatedAt: now } :
    { stage: 0, mistakes: 0, due: null, starred: false, updatedAt: now };
  if (action === 'star') {
    next.starred = !next.starred;
  } else if (action === 'miss') {
    next.stage = 0;
    next.mistakes += 1;
    next.due = now;
  } else {
    // Repeating the answer immediately must not skip a scheduled review.
    if (next.stage === 4 || (next.due && Date.parse(next.due) > Date.parse(now))) return snapshot;
    const days = [1, 3, 7][next.stage];
    next.stage += 1;
    next.due = days ? new Date(Date.parse(now) + days * 86_400_000).toISOString() : null;
  }
  return { ...snapshot, updatedAt: now, reviews: { ...snapshot.reviews, [id]: next } };
}
