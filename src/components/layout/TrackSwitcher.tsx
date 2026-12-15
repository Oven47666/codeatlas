import { useUrlState } from '@/app/url-state';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TRACK_DESCRIPTIONS, TRACK_LABELS } from '@/lib/labels';
import type { TrackId } from '@/types';

/** 双轨切换器：切换后目录树、路线页、聚合页与搜索默认筛选同步变化，状态写入 ?track=。 */
export function TrackSwitcher({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const { state, setUrlState } = useUrlState();
  return (
    <SegmentedControl<TrackId>
      label="学习轨道"
      size={size}
      value={state.track}
      onChange={(track) => setUrlState({ track })}
      options={[
        {
          value: 'mvp',
          title: TRACK_DESCRIPTIONS.mvp,
          label: (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-mvp" aria-hidden />
              {TRACK_LABELS.mvp}
            </span>
          ),
        },
        {
          value: 'full',
          title: TRACK_DESCRIPTIONS.full,
          label: (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-full" aria-hidden />
              {TRACK_LABELS.full}
            </span>
          ),
        },
      ]}
    />
  );
}
