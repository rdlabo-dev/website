import { movedAgentInsideFragment } from './agent-inside-fragments';

describe('Agent Inside published fragments', () => {
  it('routes retired model review links to the matching SDK migration guidance', () => {
    for (const sdk of ['typescript', 'python']) {
      for (const [section, id] of [
        ['agent', 'レビュアーを選ぶ'],
        ['models', 'choose-a-separate-reviewer'],
        ['model-providers', 'decision-endpoint-support'],
      ]) {
        expect(movedAgentInsideFragment('ja', sdk + '-' + section, id)).toBe(
          '/ja/projects/agent-inside/docs/' + sdk + '-models#migrate-from-model-review',
        );
      }
    }
    expect(
      movedAgentInsideFragment('fr', 'python-model-providers', 'implémenter-generate-et-review'),
    ).toBe('/fr/projects/agent-inside/docs/python-model-providers#implement-generate');
    expect(movedAgentInsideFragment('en', 'agent-loop', 'reviewing-a-tool-call')).toBe(
      '/projects/agent-inside/docs/agent-loop#checking-a-tool-call',
    );
  });

  it('keeps translated links to the moved preview in the same SDK and language', () => {
    for (const sdk of ['typescript', 'python']) {
      expect(
        movedAgentInsideFragment('ja', sdk, '1-つのエンドポイントでプレビューと保存を行う'),
      ).toBe('/ja/projects/agent-inside/docs/' + sdk + '-migration#migrate-direct-previews');
    }
  });

  it('keeps the SDK and locale when topics move to the storage and agent guides', () => {
    expect(movedAgentInsideFragment('ja', 'python-drafts', 'version-conflicts')).toBe(
      '/ja/projects/agent-inside/docs/python-storage#prevent-conflicting-updates',
    );
    for (const sdk of ['typescript', 'python']) {
      for (const section of ['models', 'inputs']) {
        expect(movedAgentInsideFragment('fr', sdk + '-' + section, 'send-an-image')).toBe(
          '/fr/projects/agent-inside/docs/' + sdk + '-agent#attach-images-and-pdfs',
        );
      }
    }
    expect(movedAgentInsideFragment('en', 'context', 'observing-calls')).toBe(
      '/projects/agent-inside/docs/logging',
    );
  });

  it('resolves the previous index without intercepting introduction or approval headings', () => {
    expect(movedAgentInsideFragment('ja', 'getting-started', '共通ガイド')).toBe(
      '/ja/projects/agent-inside/docs/context',
    );
    expect(movedAgentInsideFragment('es', 'getting-started', 'ejemplos')).toBe(
      '/es/projects/agent-inside#documentation',
    );
    expect(movedAgentInsideFragment('en', 'getting-started', 'typescript')).toBeUndefined();
    expect(
      movedAgentInsideFragment('en', 'python-drafts', 'preview-and-save-on-one-endpoint'),
    ).toBe('/projects/agent-inside/docs/python-migration#migrate-direct-previews');
  });
});
