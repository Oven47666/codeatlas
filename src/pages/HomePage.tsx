import { ArrowRight } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import { useProgressSnapshot } from '@/app/adapters-context';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { TrackSwitcher } from '@/components/layout/TrackSwitcher';
import { StationStrip } from '@/components/nav/StationStrip';
import { PageContainer, useDocumentTitle } from '@/components/ui/Page';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { computeTrackProgress } from '@/core/progress/stats';
import { getTrackLessons } from '@/features/catalog/catalog-index';
import { buildNavTree } from '@/features/nav/nav-tree';
import { cn } from '@/lib/cn';
import { findResumePoint } from '@/features/nav/resume';
import { formatMinutes, formatPercent, TRACK_DESCRIPTIONS, TRACK_LABELS } from '@/lib/labels';
import { lessonPath, ROUTES, subjectPath } from '@/lib/routes';

/** 首页路线示意：起点 → 最小要求 → 全知识，之后是还在测绘的虚线。进入页面时路线从左向右画出一次。 */
const ROUTE_STOPS = [
  { title: '起点', caption: '装好环境就出发', ring: 'border-accent' },
  { title: TRACK_LABELS.mvp, caption: '能独立完成日常任务', ring: 'border-mvp' },
  { title: TRACK_LABELS.full, caption: '补全原理与生态', ring: 'border-full' },
] as const;

function HeroRoute() {
  return (
    <ol aria-label="学习路线示意" className="relative mt-7 grid max-w-xl grid-cols-3">
      <span
        aria-hidden
        className="absolute top-[7px] right-[calc(33.333%-0.5rem)] left-2 h-[3px] origin-left rounded-full bg-linear-to-r from-accent via-mvp to-full motion-safe:animate-[route-grow_1.1s_cubic-bezier(0.2,0.7,0.1,1)_both]"
      />
      <span
        aria-hidden
        className="absolute top-[7px] right-0 left-[calc(66.667%+0.75rem)] h-[3px] bg-[repeating-linear-gradient(90deg,var(--ca-line-strong)_0_6px,transparent_6px_12px)] [mask-image:linear-gradient(90deg,#000,transparent)]"
      />
      {ROUTE_STOPS.map((stop, index) => (
        <li key={stop.title} className="relative pr-4">
          <span
            aria-hidden
            className={cn(
              'block size-[17px] rounded-full border-[3px] bg-surface shadow-[0_0_0_4px_var(--ca-surface)] motion-safe:animate-[station-pop_0.35s_cubic-bezier(0.2,0.8,0.2,1.3)_both]',
              stop.ring,
            )}
            style={{ animationDelay: `${0.2 + index * 0.35}s` }}
          />
          <p className="mt-2.5 text-[14px] font-semibold text-ink">{stop.title}</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-ink-muted">{stop.caption}</p>
        </li>
      ))}
    </ol>
  );
}

export function HomePage() {
  useDocumentTitle(null);
  const index = useCatalog();
  const snapshot = useProgressSnapshot();
  const { state } = useUrlState();
  const track = state.track;
  const tree = useMemo(() => buildNavTree(index, track, snapshot), [index, track, snapshot]);

  const counts = {
    snippets: index.catalog.cheatsheets.reduce((sum, section) => sum + section.entries.length, 0),
    cases: index.catalog.cases.length,
    resources: index.catalog.resources.length,
  };

  return (
    <PageContainer wide>
      <section className="relative isolate pb-2">
        <div
          className="contour-field"
          aria-hidden
          style={
            {
              inset: '-2.5rem -2rem -1rem -2rem',
              '--contour-size': '1100px 660px',
              '--contour-position': 'right -60px top -40px',
              '--contour-fade': 'radial-gradient(ellipse 70% 90% at 92% 20%, #000 25%, transparent 75%)',
            } as CSSProperties
          }
        />
        <div className="max-w-3xl">
          <h1 className="text-[34px] leading-[1.12] font-bold tracking-[-0.02em] text-ink sm:text-[46px]">
            先走通最短路线，再补全整张地图
          </h1>
          <HeroRoute />
        </div>
        <p className="mt-8 max-w-3xl text-[16px] leading-relaxed text-ink-muted">
          每个学科都有两条路线：{TRACK_LABELS.mvp}只保留做事必需的核心知识点，{TRACK_LABELS.full}
          补上进阶原理与第三方库生态。两条路线共用同一份学习记录，在一条路线上完成的知识点，另一条路线里同样算作完成。
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <TrackSwitcher />
          <span className="text-[13px] text-ink-faint">{TRACK_DESCRIPTIONS[track]}</span>
        </div>
      </section>

      <section aria-labelledby="home-subjects" className="mt-12">
        <h2 id="home-subjects" className="sr-only">
          学科
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {tree.map((item) => {
            const { subject } = item;
            const lessons = getTrackLessons(index, subject.id, track);
            const stats = computeTrackProgress(track, lessons, snapshot);
            const resume = findResumePoint(item, snapshot);
            return (
              <article key={subject.id} className="plate crop-marks flex flex-col rounded-[14px] p-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink">
                    <SubjectIcon name={subject.icon} size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[18px] font-semibold text-ink">
                      <AppLink to={subjectPath(subject.id)} className="hover:text-accent">
                        {subject.name}
                      </AppLink>
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">{subject.trackGoals[track] ?? subject.description}</p>
                  </div>
                </div>

                <div className="mt-5">
                  <StationStrip modules={item.modules} />
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-3 text-[12.5px]">
                  <div>
                    <dt className="text-ink-faint">看过</dt>
                    <dd className="mt-0.5 text-[15px] font-semibold text-ink tabular-nums">
                      {stats.opened}
                      <span className="text-[12.5px] font-normal text-ink-faint">/{stats.total}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">完成</dt>
                    <dd className="mt-0.5 text-[15px] font-semibold text-ink tabular-nums">
                      {stats.completed}
                      <span className="text-[12.5px] font-normal text-ink-faint">
                        /{stats.total}（{formatPercent(stats.completionRate)}）
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">预计时长</dt>
                    <dd className="mt-0.5 text-[15px] font-semibold text-ink tabular-nums">{formatMinutes(stats.totalMinutes)}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  {resume ? (
                    <AppLink
                      to={lessonPath(subject.id, resume.station.lesson.slug)}
                      title={`阶段 ${resume.stageNumber} ${resume.moduleItem.module.title}，第 ${resume.position + 1} 站`}
                      className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md bg-accent px-3 text-[13px] font-medium text-white hover:opacity-90 dark:text-canvas"
                    >
                      {resume.resumed ? '继续学习' : '开始学习'}
                      <span className="max-w-[13rem] truncate font-normal opacity-85">
                        阶段 {resume.stageNumber} · {resume.station.lesson.title}
                      </span>
                    </AppLink>
                  ) : (
                    <span className="text-[13px] font-medium text-mvp">这条路线已全部完成</span>
                  )}
                  <AppLink
                    to={subjectPath(subject.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[13px] text-ink-muted hover:bg-subtle hover:text-ink"
                  >
                    查看学习路线
                  </AppLink>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-4 text-[13px] text-ink-muted">
          学习记录只保存在这个浏览器里。换设备或清理浏览器数据前，可以在
          <AppLink to={ROUTES.progress} className="mx-0.5 text-accent hover:underline">
            学习记录
          </AppLink>
          页导出 JSON 备份，之后再导入恢复。
        </p>
      </section>

      <section aria-labelledby="home-hubs" className="mt-14">
        <h2 id="home-hubs" className="text-[15px] font-semibold text-ink">
          按场景查找
        </h2>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {[
            {
              to: ROUTES.cheatsheets,
              title: '速查表',
              text: '按场景整理的常用写法，可直接复制，数据库方言并排对照',
              count: `${counts.snippets} 条`,
            },
            {
              to: ROUTES.projects,
              title: '实战项目',
              text: '带业务背景的练习：先看需求和起始代码，提示与参考答案默认折叠',
              count: `${counts.cases} 个`,
            },
            {
              to: ROUTES.resources,
              title: '资源中心',
              text: '官方文档、精选教程与视频，标注中英文和核验状态',
              count: `${counts.resources} 份`,
            },
          ].map((hub) => (
            <li key={hub.to}>
              <AppLink to={hub.to} className="group flex items-center gap-4 py-4 hover:bg-subtle/50 sm:px-2">
                <span className="w-20 shrink-0 text-[14.5px] font-medium text-ink">{hub.title}</span>
                <span className="min-w-0 flex-1 text-[13.5px] text-ink-muted">{hub.text}</span>
                <span className="hidden shrink-0 text-[13px] text-ink-faint tabular-nums sm:inline">{hub.count}</span>
                <ArrowRight size={16} aria-hidden className="shrink-0 text-ink-faint group-hover:text-accent" />
              </AppLink>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-review" className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="home-review" className="text-[15px] font-semibold text-ink">
            课程内容审阅
          </h2>
          <p className="mt-1 text-[13.5px] text-ink-muted">
            2026 年 12 月 16 日 · Python 与 SQL 的 27 项审阅发现、修订建议和验证方法
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[14px] font-medium text-accent">
          <a href={`${import.meta.env.BASE_URL}CodeAtlas-review.html`} className="inline-flex items-center gap-1 hover:underline">
            查看交互报告
            <ArrowRight size={16} aria-hidden />
          </a>
          <a href={`${import.meta.env.BASE_URL}CodeAtlas-review.md`} download className="hover:underline">
            下载 Markdown
          </a>
        </div>
      </section>
    </PageContainer>
  );
}
