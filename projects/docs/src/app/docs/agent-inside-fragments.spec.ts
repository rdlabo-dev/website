import { movedAgentInsideFragment } from './agent-inside-fragments';

describe('Agent Inside published fragments', () => {
  it('keeps translated links to the moved preview in the same SDK and language', () => {
    for (const sdk of ['typescript', 'python']) {
      expect(
        movedAgentInsideFragment('ja', sdk, '1-つのエンドポイントでプレビューと保存を行う'),
      ).toBe('/ja/projects/agent-inside/docs/' + sdk + '-migration#migrate-direct-previews');
    }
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
