declare const require: any;
jest.mock('../correxit/commands', () => ({ CommandIDs: {} }));
jest.mock('../correxit/icons', () => ({ Icons: {} }));
jest.mock('../correxit/input', () => ({ text: jest.fn() }));
jest.mock('../correxit/security', () => require('./mocks/security'));
jest.mock('../correxit/workbook', () => ({
  Workbook: {
    headed: (workbook: { content?: unknown } | null) => !!workbook?.content,
    headless: (workbook: { content?: unknown } | null) =>
      !!workbook && workbook.content === null,
    open: jest.fn()
  }
}));

import { Rubric } from '../correxit/rubric';
import { Workbook } from '../correxit/workbook';
import * as state from '../correxit/state';

const mock = Workbook.open as unknown as jest.Mock;

describe('state', () => {
  const dummy: any = { context: { path: 'dummy.ipynb' } };
  const score: Rubric.Score = {
    ...Rubric.Score.CORRECT,
    code: '',
    points: 10,
    possible: 10
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // We can't easily reset the module-level 'report' Map without reloading the
    // module, but we can ensure test isolation by using unique rubric IDs.
  });

  describe('cache & report', () => {
    it('does not cache if workbook cannot be opened', () => {
      mock.mockReturnValue(null);
      state.cache(dummy, 'cell-1', score);
      expect(state.report(dummy, 'cell-1')).toBeNull();
    });

    it('returns null if workbook is not openable', () => {
      mock.mockReturnValue(null);
      expect(state.report(dummy, 'cell-1')).toBeNull();
    });

    it('returns null if cell is not scored in rubric and not in cache', () => {
      const start = Rubric.create();
      mock.mockReturnValue(start);
      expect(state.report(dummy, 'cell-1')).toBeNull();
    });

    it('returns persisted score from rubric if not in cache', () => {
      const assignment = {
        ...Rubric.create().assignment,
        report: { scores: { 'cell-1': score } } as any
      };
      const rubric = { ...Rubric.create(), assignment };
      mock.mockReturnValue(rubric);

      expect(state.report(dummy, 'cell-1')).toEqual(score);
    });

    it('caches score after reading from rubric', () => {
      const assignment = {
        ...Rubric.create().assignment,
        report: { scores: { 'cell-1': score } } as any
      };
      const rubric = { ...Rubric.create(), assignment };
      mock.mockReturnValue(rubric);
      state.report(dummy, 'cell-1');

      const altered = {
        ...rubric,
        assignment: { ...rubric.assignment, report: { scores: {} } as any }
      };
      mock.mockReturnValue(altered);
      expect(state.report(dummy, 'cell-1')).toEqual(score);
    });

    it('retrieves explicitly cached scores', () => {
      const rubric = Rubric.create();
      mock.mockReturnValue(rubric);

      state.cache(dummy, 'cell-2', score);
      expect(state.report(dummy, 'cell-2')).toEqual(score);
    });

    it('uses composite key including assignee', () => {
      const base = Rubric.create();
      const rubric1 = {
        ...base,
        assignment: { ...base.assignment, assignee: 'alice' }
      };
      const rubric2 = {
        ...base,
        assignment: { ...base.assignment, assignee: 'bob' }
      };

      mock.mockReturnValue(rubric1);
      state.cache(dummy, 'cell-1', { ...score, points: 1 });

      mock.mockReturnValue(rubric2);
      state.cache(dummy, 'cell-1', { ...score, points: 2 });

      mock.mockReturnValue(rubric1);
      expect(state.report(dummy, 'cell-1')?.points).toBe(1);

      mock.mockReturnValue(rubric2);
      expect(state.report(dummy, 'cell-1')?.points).toBe(2);
    });
  });

  describe('eviction policy', () => {
    it('evicts oldest entries when cache exceeds footprint', () => {
      const rubric = { ...Rubric.create(), id: 'eviction-test' };
      mock.mockReturnValue(rubric);

      for (let i = 0; i < state.LIMIT; i++) {
        state.cache(dummy, `cell-${i}`, score);
      }
      expect(state.report(dummy, 'cell-0')).toEqual(score);
      state.cache(dummy, `cell-${state.LIMIT}`, score);
      expect(state.report(dummy, 'cell-0')).toBeNull();
      expect(state.report(dummy, `cell-${state.LIMIT}`)).toEqual(score);
    });
  });

  describe('workbook', () => {
    it('gets and sets the active workbook', () => {
      expect(state.workbook()).toBeNull();
      state.workbook(dummy);
      expect(state.workbook()).toBe(dummy);
      state.workbook(null);
      expect(state.workbook()).toBeNull();
    });

    it('forces showEditorForReadOnlyMarkdown to false', () => {
      const config = {
        editorStatuses: {},
        showEditorForReadOnlyMarkdown: true
      };
      const wb = { ...dummy, content: { notebookConfig: config } } as any;
      state.workbook(wb);
      expect(wb.content.notebookConfig.showEditorForReadOnlyMarkdown).toBe(
        false
      );
    });
  });

  it('retains a panel by widget ID', () => {
    const panel = { ...dummy, id: 'panel', content: { id: 'notebook' } };
    expect(state.retain(panel).target).toEqual({ widgetId: panel.id });
  });

  it('releases headless targets independently', () => {
    const workbook = { ...dummy, content: null };
    const editor = state.retain(workbook);
    const run = state.retain(workbook);
    expect(run.target).toEqual({ context: run.key });
    editor.dispose?.();
    expect(state.resolve(editor.key)).toBeNull();
    expect(state.resolve(run.key)).toBe(workbook);
    run.dispose?.();
    expect(state.resolve(run.key)).toBeNull();
  });

  describe('cell', () => {
    it('returns id if provided explicitly', () => {
      expect(state.cell(dummy, { id: 'explicit-id' })).toBe('explicit-id');
    });

    it('returns active cell id if toolbar flag is set', () => {
      const activeCell = { model: { id: 'active-id' } };
      const content = { activeCell, notebookConfig: {} };
      const wb = { ...dummy, content };
      const args = { [Rubric.Cell.TOOLBAR]: true };
      expect(state.cell(wb, args)).toBe('active-id');
    });

    it('returns empty string if toolbar set but no active cell', () => {
      const wb = { ...dummy, content: null };
      expect(state.cell(wb, { [Rubric.Cell.TOOLBAR]: true })).toBe('');
    });

    it('returns empty string if neither id nor toolbar flag provided', () => {
      expect(state.cell(dummy, {})).toBe('');
    });
  });
});
