import { useState } from 'react';
import { CodeBlock } from './CodeBlock';
import { EditTrialToggleButton, LiveTrialEditor, RunButton, RunOutputPanel, useCodeRun } from './RunOutput';

export function InlinePython({code}: {code:string}) {
  const [editing, setEditing] = useState(false);
  const [draft,setDraft] = useState(code);
  const {state, run, stop, reset} = useCodeRun({language:'python',code,sourceKey:code});
  const running = state.phase === 'running';
  return <div className="overflow-hidden rounded-lg border border-line">
    <CodeBlock language="python" code={code} bare toolbar={<>
      <EditTrialToggleButton active={editing} onToggle={()=>setEditing(!editing)} />
      {!editing && <RunButton language="python" running={running} onRun={()=>run(code)} onStop={stop} live />}
    </>} />
    {editing && <LiveTrialEditor language="python" originalCode={code} draftCode={draft} running={running}
      onChangeDraft={v=>{setDraft(v);reset();}} onRunDraft={stdin=>run(draft,stdin)}
      onResetDraft={()=>{setDraft(code);reset();}} onStop={stop} />}
    {running && <p role="status" className="p-3 text-xs text-ink-muted">正在准备独立的运行环境 · 首次使用需联网加载 Python</p>}
    {state.phase==='done' && <RunOutputPanel result={state.result} onClose={reset} />}
  </div>;
}
