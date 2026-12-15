import { Clock } from 'lucide-react';
import type { ReactNode } from 'react';
import { CodeBlock } from '@/components/code/CodeBlock';
import { RunButton, RunOutputPanel, useCodeRun } from '@/components/code/RunOutput';
import { DifficultyBadge, TrackBadge } from '@/components/ui/Badge';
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

function SolutionCode({ caseStudy }: { caseStudy: ICaseStudy }) {
  const source = caseStudy.expectedOutput
    ? {
        language: caseStudy.solutionCode.language,
        code: caseStudy.solutionCode.code,
        sourceKey: `case:${caseStudy.id}`,
        preset: caseStudy.expectedOutput,
      }
    : null;
  const { state, run, reset } = useCodeRun(source);
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <CodeBlock
        bare
        code={caseStudy.solutionCode.code}
        language={caseStudy.solutionCode.language}
        filename={caseStudy.solutionCode.filename}
        toolbar={source ? <RunButton running={state.phase === 'running'} onRun={run} /> : undefined}
      />
      {state.phase === 'done' && <RunOutputPanel result={state.result} onClose={reset} />}
    </div>
  );
}

/** 实战案例：业务背景、需求、起始代码；思考提示、参考答案与复盘默认折叠。 */
export function CaseStudyView({ caseStudy, headingLevel = 3 }: { caseStudy: ICaseStudy; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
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
        <CodeBlock
          code={caseStudy.starterCode.code}
          language={caseStudy.starterCode.language}
          filename={caseStudy.starterCode.filename}
        />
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
