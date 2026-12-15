import { Fragment } from 'react';
import { PRIORITY_COLOR_VARS } from '@/components/ui/Badge';
import { StationDot } from '@/components/ui/StationDot';
import type { INavModule } from '@/features/nav/nav-tree';
import { describeEngagement } from '@/lib/labels';

/**
 * 横向站点条：一个学科在当前轨道下的全部知识点，按模块分段。
 * 站点样式与目录树一致：浅色空心 = 还没看，饼图 = 浏览中，浅色实心 = 已读完，实心 = 已完成。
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
                  <StationDot
                    engagement={item.engagement}
                    readPercent={item.readPercent}
                    color={color}
                    size={11}
                    label={`${item.lesson.title}（${describeEngagement(item.engagement, item.readPercent)}）`}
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
