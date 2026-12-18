import { Clock, Hammer } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { CodeBlock } from '@/components/code/CodeBlock';
import { EditTrialToggleButton, LiveTrialEditor, RunButton, RunOutputPanel, useCodeRun } from '@/components/code/RunOutput';
import { useCatalog } from '@/app/catalog-context';
import { capstoneLabel } from '@/components/lesson/Pedagogy';
import { Badge, DifficultyBadge, TrackBadge } from '@/components/ui/Badge';
import { getStageNumber } from '@/features/catalog/catalog-index';
import { Disclosure } from '@/components/ui/Disclosure';
import { formatMinutes } from '@/lib/labels';
import type { ICaseStudy } from '@/types';

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h4 className="mb-2 text-[13.5px] font-semibold text-ink">{title}</h4>
      {children}
    </section>
  );
}

function CollapsedBlock({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <Disclosure
      className="mt-3 rounded-lg border border-line"
      summaryClassName="px-3.5 py-2.5 rounded-lg hover:bg-subtle/60"
      bodyClassName="border-t border-line px-3.5 py-3"
      summary={<span className="text-[13.5px] font-medium text-ink">{title}</span>}
      aside={<span className="shrink-0 text-xs text-ink-faint">{hint}</span>}
    >
      {children}
    </Disclosure>
  );
}

function StarterCode({ caseStudy }: { caseStudy: ICaseStudy }) {
  const sourceKey = `case-starter:${caseStudy.id}`;
  const source = useMemo(
    () => ({
      language: caseStudy.starterCode.language,
      code: caseStudy.starterCode.code,
      sourceKey,
      setupCode: caseStudy.setupCode?.code,
      sqlRun: caseStudy.starterCode.sqlRun,
    }),
    [caseStudy.starterCode.language, caseStudy.starterCode.code, caseStudy.starterCode.sqlRun, caseStudy.setupCode?.code, sourceKey],
  );
  const { state, isLive, run, stop, reset } = useCodeRun(source);
  const [editing, setEditing] = useState(false);
  const [draftCode, setDraftCode] = useState(caseStudy.starterCode.code);

  useEffect(() => {
    setDraftCode(caseStudy.starterCode.code);
    setEditing(false);
  }, [sourceKey, caseStudy.starterCode.code]);

  if (!isLive) {
    return (
      <CodeBlock
        code={caseStudy.starterCode.code}
        language={caseStudy.starterCode.language}
        filename={caseStudy.starterCode.filename}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <CodeBlock
        bare
        code={caseStudy.starterCode.code}
        language={caseStudy.starterCode.language}
        filename={caseStudy.starterCode.filename}
        toolbar={
          <>
            <EditTrialToggleButton active={editing} onToggle={() => setEditing((value) => !value)} />
            {!editing && <RunButton
              running={state.phase === 'running'}
              live
              language={caseStudy.starterCode.language}
              onRun={() => run(caseStudy.starterCode.code)}
              onStop={stop}
            />}
          </>
        }
      />
      {editing && (
        <LiveTrialEditor
          language={caseStudy.starterCode.language}
          originalCode={caseStudy.starterCode.code}
          draftCode={draftCode}
          running={state.phase === 'running'}
          onChangeDraft={(code) => { setDraftCode(code); reset(); }}
          onRunDraft={(input) => run(draftCode, input)}
          onResetDraft={() => {
            setDraftCode(caseStudy.starterCode.code);
            reset();
          }}
          onStop={stop}
        />
      )}
      {state.phase === 'done' && <RunOutputPanel result={state.result} onClose={reset} sqlRun={caseStudy.starterCode.sqlRun} />}
    </div>
  );
}

function SolutionCode({ caseStudy }: { caseStudy: ICaseStudy }) {
  const source = useMemo(
    () => ({
      language: caseStudy.solutionCode.language,
      code: caseStudy.solutionCode.code,
      sourceKey: `case:${caseStudy.id}`,
      preset: caseStudy.expectedOutput,
      setupCode: caseStudy.setupCode?.code,
      sqlRun: caseStudy.solutionCode.sqlRun,
    }),
    [caseStudy.id, caseStudy.solutionCode.language, caseStudy.solutionCode.code, caseStudy.solutionCode.sqlRun, caseStudy.expectedOutput, caseStudy.setupCode?.code],
  );
  const { state, isLive, canRun, run, stop, reset } = useCodeRun(source);
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <CodeBlock
        bare
        code={caseStudy.solutionCode.code}
        language={caseStudy.solutionCode.language}
        filename={caseStudy.solutionCode.filename}
        toolbar={
          canRun ? (
            <RunButton
              running={state.phase === 'running'}
              live={isLive}
              language={caseStudy.solutionCode.language}
              onRun={() => run()}
              onStop={isLive ? stop : undefined}
            />
          ) : undefined
        }
      />
      {state.phase === 'done' && <RunOutputPanel result={state.result} onClose={reset} sqlRun={caseStudy.solutionCode.sqlRun} />}
    </div>
  );
}

/** 实战案例：业务背景、需求、起始代码；思考提示、参考答案与复盘默认折叠。 */
export function CaseStudyView({ caseStudy, headingLevel = 3 }: { caseStudy: ICaseStudy; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const index = useCatalog();
  const stageModule = index.capstoneModuleByCase.get(caseStudy.id);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {stageModule && (
          <Badge tone="mvp" title={`学完「${stageModule.title}」阶段后独立完成的综合项目`}>
            <Hammer size={11} aria-hidden />
            {capstoneLabel(getStageNumber(index, stageModule))}
          </Badge>
        )}
        <TrackBadge track={caseStudy.track} />
        <DifficultyBadge difficulty={caseStudy.difficulty} />
        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
          <Clock size={13} aria-hidden />
          {formatMinutes(caseStudy.estimatedMinutes)}
        </span>
      </div>
      <Heading className={headingLevel === 2 ? 'mt-2 text-2xl font-semibold text-ink' : 'mt-2 text-[17px] font-semibold text-ink'}>
        {caseStudy.title}
      </Heading>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted">{caseStudy.businessContext}</p>

      <Block title="需求">
        <ol className="list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-ink marker:text-ink-faint">
          {caseStudy.requirements.map((requirement) => (
            <li key={requirement}>{requirement}</li>
          ))}
        </ol>
      </Block>

      <Block title="技术栈">
        <div className="flex flex-wrap gap-1.5">
          {caseStudy.techStack.map((tech) => (
            <span key={tech} className="rounded border border-line px-1.5 py-px font-mono text-[12px] text-ink-muted">
              {tech}
            </span>
          ))}
        </div>
      </Block>

      {caseStudy.dirtyDataScenarios && caseStudy.dirtyDataScenarios.length > 0 && (
        <Block title="脏数据与边界验收清单">
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {caseStudy.dirtyDataScenarios.map((scenario) => (
              <li key={scenario.name} className="rounded-lg border border-line bg-surface p-3">
                <p className="text-[13.5px] font-semibold text-ink">{scenario.name}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                  <span className="font-medium text-eco">异常输入：</span>
                  {scenario.description}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink">
                  <span className="font-medium text-mvp">期望处理：</span>
                  {scenario.expectedBehavior}
                </p>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {caseStudy.evaluationMetrics && caseStudy.evaluationMetrics.length > 0 && (
        <Block title="量化对比与验收指标">
          <div className="scrollbar-thin overflow-x-auto rounded-lg border border-line bg-surface">
            <table className="w-full border-collapse text-[13.5px]">
              <thead className="bg-subtle/60 text-left text-[12.5px] text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">验收指标</th>
                  <th className="px-3 py-2 font-medium">脆弱基线 / 常见反模式</th>
                  <th className="px-3 py-2 font-medium">目标达标线</th>
                </tr>
              </thead>
              <tbody>
                {caseStudy.evaluationMetrics.map((item) => (
                  <tr key={item.metric} className="border-t border-line align-top">
                    <td className="px-3 py-2 font-medium text-ink">{item.metric}</td>
                    <td className="px-3 py-2 text-ink-muted">{item.baseline ?? '—'}</td>
                    <td className="px-3 py-2 font-medium text-mvp">{item.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Block>
      )}

      {caseStudy.setupCode && (
        <Block title="准备数据">
          <CodeBlock
            code={caseStudy.setupCode.code}
            language={caseStudy.setupCode.language}
            filename={caseStudy.setupCode.filename}
          />
        </Block>
      )}

      <Block title="起始代码">
        <StarterCode caseStudy={caseStudy} />
      </Block>

      <div className="mt-5">
        <CollapsedBlock title="思考提示" hint={`${caseStudy.hints.length} 条，先自己试试`}>
          <ol className="list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink marker:text-ink-faint">
            {caseStudy.hints.map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ol>
        </CollapsedBlock>
        <CollapsedBlock title="参考答案" hint="写完再看">
          <SolutionCode caseStudy={caseStudy} />
        </CollapsedBlock>
        <CollapsedBlock title="解析与复盘" hint={`${caseStudy.reviewNotes.length} 个要点`}>
          <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink marker:text-ink-faint">
            {caseStudy.reviewNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </CollapsedBlock>
      </div>
    </div>
  );
}
