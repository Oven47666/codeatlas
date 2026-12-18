import { useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { AppLink } from '@/app/AppLink';
import { useCatalog } from '@/app/catalog-context';
import { useUrlState } from '@/app/url-state';
import { HubToolbar } from '@/components/hubs/HubToolbar';
import { ResourceCard } from '@/components/resource/ResourceCard';
import { EmptyState, FilterSelect, PageContainer, PageHeader, useDocumentTitle } from '@/components/ui/Page';
import { filterResources } from '@/features/hubs/hub-filters';
import { RESOURCE_TYPE_LABELS } from '@/lib/labels';
import { lessonPath, resourceAnchorId } from '@/lib/routes';
import { RESOURCE_TYPES, type LanguageFilter, type ResourceStatus, type ResourceType } from '@/types';

export function ResourceHubPage() {
  useDocumentTitle('资源中心');
  const index = useCatalog();
  const { hash } = useLocation();
  const { state, setUrlState } = useUrlState();
  const [type, setType] = useState<ResourceType | 'all'>('all');
  const [status, setStatus] = useState<ResourceStatus | 'all'>('all');

  const resources = useMemo(
    () =>
      filterResources(index.catalog.resources, {
        subjectId: state.subject,
        lang: state.lang,
        type,
        status,
        keyword: state.q,
      }),
    [index, state.subject, state.lang, type, status, state.q],
  );
  const directCount = resources.filter(r => r.status === 'verified' || r.localVideoPath).length;
  const targetId = hash.slice(1);

  return (
    <PageContainer wide>
      <PageHeader
        title="资源中心"
        description="官方文档、精选教程与视频。标注“待核验”的条目还没有人工确认过具体链接，按钮会打开平台搜索页，并附上精准的搜索词。"
      />
      <HubToolbar placeholder="筛选标题、作者或标签" resultText={`${directCount} 份可直达 · ${resources.length - directCount} 条搜索线索`}>
        <FilterSelect<LanguageFilter>
          label="语言"
          value={state.lang}
          onChange={(lang) => setUrlState({ lang }, { replace: true })}
          options={[
            { value: 'all', label: '全部' },
            { value: 'zh', label: '中文' },
            { value: 'en', label: '英文' },
          ]}
        />
        <FilterSelect<ResourceType | 'all'>
          label="类型"
          value={type}
          onChange={setType}
          options={[{ value: 'all', label: '全部' }, ...RESOURCE_TYPES.map((value) => ({ value, label: RESOURCE_TYPE_LABELS[value] }))]}
        />
        <FilterSelect<ResourceStatus | 'all'>
          label="链接"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: '全部' },
            { value: 'verified', label: '已核验直链' },
            { value: 'needs_link', label: '搜索线索' },
          ]}
        />
      </HubToolbar>

      {resources.length === 0 ? (
        <EmptyState
          title="没有符合条件的资料"
          action={
            <button
              type="button"
              onClick={() => {
                setType('all');
                setStatus('all');
                setUrlState({ q: '', subject: null, lang: 'all' }, { replace: true });
              }}
              className="text-[13px] text-accent hover:underline"
            >
              清除全部筛选
            </button>
          }
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {resources.map((resource) => {
            const anchor = resourceAnchorId(resource.id);
            const usedBy = (index.lessonsByResource.get(resource.id) ?? [])
              .map((id) => index.lessonById.get(id))
              .filter((lesson) => lesson !== undefined);
            return (
              <li key={resource.id} className="flex flex-col">
                <ResourceCard resource={resource} id={anchor} highlighted={anchor === targetId} />
                {usedBy.length > 0 && (
                  <p className="mt-1.5 px-1 text-[12.5px] text-ink-muted">
                    出现在：
                    {usedBy.map((lesson, position) => (
                      <span key={lesson.id}>
                        {position > 0 && '、'}
                        <AppLink to={lessonPath(lesson.subjectId, lesson.slug)} className="text-accent hover:underline">
                          {lesson.title}
                        </AppLink>
                      </span>
                    ))}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </PageContainer>
  );
}
