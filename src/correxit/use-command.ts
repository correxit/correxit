import { CommandRegistry } from '@lumino/commands';
import { ReadonlyPartialJSONObject } from '@lumino/coreutils';
import { Throttler } from '@lumino/polling';
import { useEffect, useState } from 'react';

type State<T> = { idle: boolean; list: T[]; snapshot: string | null };

const FRAME_MS = 16;

/**
 * Stream command results into React state in batches.
 *
 * A change to the registry, command ID, or serialized arguments starts a
 * new stream. Each run reads its own snapshot and ignores late results
 * after cleanup.
 *
 * @returns The results so far and an `idle` flag that marks completion.
 */
export function useCommand<T>(
  commands: CommandRegistry,
  id: string,
  args?: ReadonlyPartialJSONObject
): [T[], boolean] {
  const snapshot = JSON.stringify(args) ?? null;
  const [state, setState] = useState<State<T>>({
    idle: false,
    list: [],
    snapshot
  });

  useEffect(() => {
    let interrupted = false;
    const args: ReadonlyPartialJSONObject | undefined =
      snapshot === null ? undefined : JSON.parse(snapshot);
    const stream = commands.hasCommand(id) ? commands.execute(id, args) : [];
    const buffer: T[] = [];
    const flush = () => {
      if (interrupted || !buffer.length) return;
      const chunk = buffer.splice(0);
      setState(({ list }) => ({
        idle: false,
        list: [...list, ...chunk],
        snapshot
      }));
    };

    async function consume() {
      const throttler = new Throttler(flush, { limit: FRAME_MS });
      let painted = performance.now();
      try {
        const iterable: AsyncIterable<T> | Iterable<T> = await stream;
        if (interrupted) {
          // Cleanup ran before the command returned its stream.
          if (Symbol.asyncIterator in iterable)
            await iterable[Symbol.asyncIterator]().return?.();
          return;
        }
        for await (const item of iterable) {
          if (interrupted) return;
          buffer.push(item);
          void throttler.invoke();
          if (performance.now() - painted < FRAME_MS) continue;

          // Let the browser paint before pulling another item.
          flush();
          await new Promise<void>(resolve => setTimeout(resolve, 0));
          if (interrupted) return;
          painted = performance.now();
        }
        flush();
      } catch {
        console.warn('Command stream failed', id);
      } finally {
        throttler.dispose();
        if (!interrupted)
          setState(({ list }) => ({ idle: true, list, snapshot }));
      }
    }

    setState({ idle: false, list: [], snapshot });
    void consume();
    return () => {
      interrupted = true;
    };
  }, [commands, id, snapshot]);

  return state.snapshot === snapshot ? [state.list, state.idle] : [[], false];
}
