import { Bookmark, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { checks } from '@content/quick-checks';
import { useAdapters, useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { LESSON_SECTIONS } from '@/features/lesson/lesson-outline';
import { challenges } from '@/features/lesson/challenges';
import { lessonPath } from '@/lib/routes';
import { SectionHeading } from './LessonParts';
import { PracticeLab } from './PracticeLab';

function speak(text: string, fail: () => void) {
  try {
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'en-US';
    voice.rate = 0.86;
    voice.onerror = e => { if (!['canceled', 'interrupted'].includes(e.error)) fail(); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
  } catch { fail(); }
}

export function Practice({ lessonId }: { lessonId: string }) {
  const { progress } = useAdapters();
  const review = useProgressSnapshot().reviews[lessonId];
  const [chosen, setChosen] = useState<number>();
  const [warning, setWarning] = useState('');
  const [lang, setLang] = useState('both');
  const entry = checks[lessonId];
  if (!entry) return null;
  const [term, meaning, example, prompt, answers, correct, why, task] = entry;
  function record(action: 'pass' | 'miss' | 'star') {
    setWarning('');
    void progress.review(lessonId, action).catch(() => setWarning('本次记录未保存，请检查浏览器存储权限。'));
  }
  const section = LESSON_SECTIONS.practice;
  return <section aria-labelledby={section.id} className="mt-14 text-ink">
    <SectionHeading id={section.id}>{section.title}</SectionHeading>
    <div className="mb-5 rounded-lg bg-subtle/65 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs text-ink-muted">本课词卡</span>
        <strong>{lang !== 'zh' && <span lang="en">{term}</span>}{lang === 'both' && ' · '}{lang !== 'en' && meaning}</strong>
        <button type="button" aria-label={'朗读 ' + term} title="朗读英文单词和例句" className="p-1 text-accent"
          onClick={() => { setWarning(''); speak(term + '. ' + example, () => setWarning('当前设备无法朗读，请检查系统英文语音包。')); }}>
          <Volume2 size={17} aria-hidden />
        </button>
        <button type="button" aria-label="收藏词卡" aria-pressed={!!review?.starred} title={review?.starred ? '取消收藏' : '收藏到学习记录'}
          className="p-1 text-accent" onClick={() => record('star')}><Bookmark size={16} fill={review?.starred ? 'currentColor' : 'none'} aria-hidden /></button>
        <select aria-label="词卡语言" value={lang} onChange={e => setLang(e.target.value)}
          className="ml-auto rounded border border-line bg-surface px-2 py-1 text-xs text-ink-muted">
          <option value="zh">中文</option><option value="both">中英对照</option><option value="en">English</option>
        </select>
      </div>
      {lang !== 'zh' && <p lang="en" className="mt-1 text-ink-muted">{example}</p>}
    </div>
    {warning && <p role="alert" className="mb-3 text-sm text-danger">{warning}</p>}
    <fieldset className="min-w-0">
      <legend className="mb-3 w-full whitespace-pre-wrap break-words text-[15px] font-medium leading-7">{prompt}</legend>
      <div className="grid gap-2">
        {answers.map((answer, i) => {
          const active = chosen === i;
          const tone = !active ? 'border-line hover:border-accent' : chosen === correct ? 'border-mvp bg-subtle text-mvp' : 'border-danger text-danger';
          return <button key={answer} type="button" aria-pressed={active} disabled={chosen !== undefined}
            className={'flex gap-3 rounded-lg border px-4 py-3 text-left text-sm ' + tone}
            onClick={() => { setChosen(i); record(i === correct ? 'pass' : 'miss'); }}>
            <span className="text-ink-muted">{'ABC'[i]}</span><span className="min-w-0 break-words">{answer}</span>
          </button>;
        })}
      </div>
    </fieldset>
    <div aria-live="polite" className="mt-3 text-sm leading-6">
      {chosen !== undefined && <div className="rounded-lg border border-line px-4 py-3">
        <strong className={chosen === correct ? 'text-mvp' : 'text-danger'}>{chosen === correct ? '答对了。' : '再想一步。'}</strong> {why}
        {!challenges[lessonId] && <p className="mt-2"><b>动手练习　</b>{task}</p>}
        <button type="button" onClick={() => setChosen(undefined)} className="mt-2 text-accent hover:underline">再答一次</button>
      </div>}
      {review?.due && <p className="mt-2 text-xs text-ink-muted">
        {Date.parse(review.due) <= Date.now() ? '待复习 · 请独立答一次' : '下次复习 · ' + new Date(review.due).toLocaleString('zh-CN', {month:'long', day:'numeric', hour:'2-digit', minute:'2-digit'})}
        {' · '}可在<AppLink className="text-accent hover:underline" to={{ pathname:'/progress', hash:'practice-review' }}>学习记录</AppLink>里查看。
      </p>}
      {review?.stage === 4 && <p className="text-mvp">已完成三轮间隔复习。</p>}
    </div>
    <PracticeLab lessonId={lessonId} />
  </section>;
}

export function ReviewList() {
  const index = useCatalog();
  const { reviews } = useProgressSnapshot();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const rows = Object.entries(reviews).flatMap(([id, record]) => {
    const lesson = index.lessonById.get(id);
    const entry = checks[id];
    if (!entry || !lesson || (!record.due && !record.starred && !record.mistakes)) return [];
    const date = record.due ? Date.parse(record.due) : Infinity;
    return [{ lesson, record, date, entry }];
  }).sort((a, b) => a.date - b.date);
  const [filter, setFilter] = useState('all');
  const visible = rows.filter(({ date, record }) =>
    filter === 'all' || (filter === 'due' ? date <= now : filter === 'wrong' ? record.mistakes > 0 : record.starred));
  return <section id="practice-review" className="scroll-mt-24">
    <h2 className="text-lg font-semibold text-ink">随堂复习</h2>
    <p className="mt-1 text-sm text-ink-muted">答错后可立即重练。答对后，依次间隔 1 天、3 天、7 天再复习。练习结果不改变课程完成状态。</p>
    <div className="my-4 flex flex-wrap gap-2 text-sm">
      {Object.entries({ all:'全部', due:'待复习', wrong:'错题', saved:'收藏词卡' }).map(([key, label]) => {
        const count = rows.filter(r => key === 'due' ? r.date <= now : key === 'wrong' ? r.record.mistakes : key === 'saved' ? r.record.starred : true).length;
        return <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}
          className={'rounded-md px-3 py-2 ' + (filter === key ? 'bg-accent-soft text-accent' : 'bg-subtle text-ink-muted hover:text-accent')}>{label} {count}</button>;
      })}
    </div>
    {!visible.length && <p className="text-sm text-ink-muted">{rows.length ? '这个分类目前没有记录。' : '打开已发布课程的「随堂练习」，答题或收藏词卡后就会显示在这里。'}</p>}
    <ul className="divide-y divide-line">
      {visible.map(({ lesson, record, date, entry }) => <li key={lesson.id}>
        <AppLink to={{ pathname: lessonPath(lesson.subjectId,lesson.slug), hash: LESSON_SECTIONS.practice.id }}
          className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:text-accent">
          <span>{lesson.title}<span className="ml-2 text-ink-muted">{record.starred && '★ '}{entry[0]} · {entry[1]}</span></span>
          <span className="text-xs text-ink-muted">{record.mistakes > 0 && '答错 ' + record.mistakes + ' 次 · '}
            {date <= now ? '现在复习' : record.due ? new Date(date).toLocaleDateString('zh-CN') + ' 复习' : record.stage === 4 ? '已复习' : '看词卡'} →</span>
        </AppLink>
      </li>)}
    </ul>
  </section>;
}
