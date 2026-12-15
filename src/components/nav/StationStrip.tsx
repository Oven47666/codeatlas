import { Fragment } from 'react';
import { PRIORITY_COLOR_VARS } from '@/components/ui/Badge';
import type { INavModule } from '@/features/nav/nav-tree';
import { LESSON_STATUS_LABELS } from '@/lib/labels';

/**
 * 横向站点条：一个学科在当前轨道下的全部知识点，按模块分段。
 * 已完成 = 实心，学习中 = 描边加粗，未开始 = 浅色空心；模块之间留出间隔。
 */
export function StationStrip({ modules }: { modules: readonly INavModule[] }) {
  return (
    <div className="flex flex-wrap items-center gap-y-2" aria-hidden>
      {modules.map((moduleItem, moduleIndex) => (
        <Fragment key={moduleItem.module.id}>
          {moduleIndex > 0 && <span className="w-3" />}
          <span className="flex items-center" title={moduleItem.module.title}>
            {moduleItem.lessons.map((item, lessonIndex) => {
              const color = PRIORITY_COLOR_VARS[item.lesson.priority];
              return (
                <Fragment key={item.lesson.id}>
                  {lessonIndex > 0 && (
                    <span
                      className="h-0.5 w-2"
                      style={{
                        background: moduleItem.lessons[lessonIndex - 1]?.status === 'completed' ? color : 'var(--ca-line)',
                      }}
                    />
                  )}
                  <span
                    title={`${item.lesson.title}（${LESSON_STATUS_LABELS[item.status]}）`}
                    className="size-2.5 rounded-full border-2"
                    style={{
                      borderColor: item.status === 'not_started' ? 'var(--ca-line-strong)' : color,
                      background: item.status === 'completed' ? color : 'var(--ca-surface)',
                    }}
                  />
                </Fragment>
              );
            })}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
