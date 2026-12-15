import { describe, expect, it } from 'vitest';
import type { IRunRequest, IRunResult } from '../../types';
import { readAdapterConfig } from '../config';
import { createAdapters } from '../create-adapters';
import { MemoryProgressStore } from '../progress/base-progress-store';
import type { ICodeRunner } from '../runner/code-runner';
import { CompositeCodeRunner } from '../runner/composite-code-runner';
import { MockCodeRunner } from '../runner/mock-code-runner';
import { RemoteSandboxRunner } from '../runner/remote-sandbox-runner';

const CODE = 'nums = [1, 2, 3]\nprint(sum(nums))';
const request: IRunRequest = {
  language: 'python',
  code: CODE,
  originalCode: CODE,
  preset: { status: 'success', stdout: '6\n' },
};

describe('MockCodeRunner', () => {
  const runner = new MockCodeRunner({ latencyMs: 0, presets: { 'demo-sum#main': { status: 'success', stdout: '6\n' } } });

  it('回放预设输出并标记为模拟', async () => {
    const result = await runner.run(request);
    expect(result).toMatchObject({ status: 'success', stdout: '6\n', simulated: true, runnerId: 'mock' });
  });

  it('按 sourceKey 查找注册表', async () => {
    const { preset: _omitted, ...withoutPreset } = request;
    expect((await runner.run({ ...withoutPreset, sourceKey: 'demo-sum#main' })).stdout).toBe('6\n');
  });

  it('没有预设或代码被修改时如实返回 unsupported，绝不伪造结果', async () => {
    const { preset: _omitted, ...withoutPreset } = request;
    expect((await runner.run(withoutPreset)).status).toBe('unsupported');
    const edited = await runner.run({ ...request, code: `${CODE}\nprint("changed")` });
    expect(edited.status).toBe('unsupported');
    expect(edited.message).toContain('代码已被修改');
    // 只有换行符 / 行尾空白不同，不算修改
    expect((await runner.run({ ...request, code: `${CODE.replace('\n', '\r\n')}   \n` })).status).toBe('success');
  });

  it('支持取消', async () => {
    const slow = new MockCodeRunner({ latencyMs: 1000 });
    const controller = new AbortController();
    const pending = slow.run({ ...request, signal: controller.signal });
    controller.abort();
    expect((await pending).status).toBe('cancelled');
  });
});

describe('CompositeCodeRunner', () => {
  it('目标运行器 unsupported 时回退 Mock', async () => {
    const wasmNotLoaded: ICodeRunner = {
      id: 'wasm',
      capabilities: { languages: ['python'], realExecution: true, supportsStdin: false, requiresNetwork: false },
      supports: () => true,
      run: (): Promise<IRunResult> =>
        Promise.resolve({ status: 'unsupported', stdout: '', stderr: '', durationMs: 0, simulated: false, runnerId: 'wasm' }),
    };
    const composite = new CompositeCodeRunner([{ languages: ['python'], runner: wasmNotLoaded }], new MockCodeRunner({ latencyMs: 0 }));
    expect(composite.capabilities.realExecution).toBe(true);
    expect((await composite.run(request)).runnerId).toBe('mock');
  });
});

describe('RemoteSandboxRunner（预留实现）', () => {
  it('POST 请求体符合契约，响应经过校验', async () => {
    let body: unknown;
    const runner = new RemoteSandboxRunner({
      endpoint: 'https://judge.example.com/run',
      fetchImpl: (_url, init) => {
        body = JSON.parse(String(init?.body));
        return Promise.resolve(Response.json({ status: 'success', stdout: '6\n', stderr: '', durationMs: 12 }));
      },
    });
    const result = await runner.run({ language: 'python', code: CODE });
    expect(body).toEqual({ language: 'python', code: CODE, timeoutMs: 15000 });
    expect(result).toMatchObject({ status: 'success', stdout: '6\n', simulated: false, runnerId: 'remote-sandbox' });
  });

  it('响应不合契约或网络失败时返回 error，不抛出', async () => {
    const invalid = new RemoteSandboxRunner({
      endpoint: 'https://judge.example.com/run',
      fetchImpl: () => Promise.resolve(Response.json({ ok: true })),
    });
    expect((await invalid.run({ language: 'python', code: CODE })).status).toBe('error');

    const offline = new RemoteSandboxRunner({
      endpoint: 'https://judge.example.com/run',
      fetchImpl: () => Promise.reject(new TypeError('Failed to fetch')),
    });
    const result = await offline.run({ language: 'python', code: CODE });
    expect(result.status).toBe('error');
    expect(result.message).toContain('网络请求失败');
  });
});

describe('适配器配置与组装', () => {
  it('环境变量全部留空即为本地离线模式', () => {
    expect(readAdapterConfig({ VITE_CONTENT_SOURCE: '', VITE_CODE_RUNNER: '' })).toEqual({
      content: { source: 'local' },
      runner: { mode: 'mock' },
    });
  });

  it('远程模式缺少地址时报 CONFIG 错误', () => {
    expect(() => readAdapterConfig({ VITE_CONTENT_SOURCE: 'remote' })).toThrow('环境变量配置有误');
    expect(
      readAdapterConfig({ VITE_CODE_RUNNER: 'remote', VITE_CODE_RUNNER_ENDPOINT: 'http://localhost:8787/run' }).runner,
    ).toEqual({ mode: 'remote', endpoint: 'http://localhost:8787/run' });
  });

  it('createAdapters 按配置选择实现', () => {
    const local = createAdapters({
      config: readAdapterConfig({}),
      localContent: { packages: [], articleLoaders: {} },
      progressStore: new MemoryProgressStore(),
    });
    expect([local.content.kind, local.progress.kind, local.runner.id]).toEqual(['local-static', 'memory', 'mock']);

    const remote = createAdapters({
      config: { content: { source: 'remote', baseUrl: 'https://cdn.example.com' }, runner: { mode: 'remote', endpoint: 'https://judge.example.com' } },
      progressStore: new MemoryProgressStore(),
    });
    expect([remote.content.kind, remote.runner.id]).toEqual(['remote-api', 'composite']);

    expect(() => createAdapters({ config: readAdapterConfig({}), progressStore: new MemoryProgressStore() })).toThrow(
      'localContent',
    );
  });
});
