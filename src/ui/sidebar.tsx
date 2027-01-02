import { IRenderMime } from '@jupyterlab/rendermime';
import { CommandToolbarButtonComponent } from '@jupyterlab/ui-components';
import { CommandRegistry } from '@lumino/commands';
import React from 'react';
import { Correxit, Workbook } from '..';
import { Annotate } from './annotate';
import { Body } from './body';
import type * as drafts from './drafts';
import { Header } from './header';
import { SidebarWidget } from './widget';

type TranslationBundle = IRenderMime.TranslationBundle;

const { reset } = Correxit.CommandIDs;

export function Sidebar(props: Sidebar.Props) {
  const { annotate, commands, editor, trans, workbook } = props;
  return (
    <>
      <Annotate {...{ workbook: annotate ? workbook : null }} />
      <Header {...{ commands, editor, trans, workbook }} />
      {workbook && (
        <>
          {editor && <Body {...{ commands, editor, trans, workbook }} />}
          <section
            aria-label={trans.__('Sidebar actions')}
            className="correxit-sidebar-footer"
          >
            <CommandToolbarButtonComponent commands={commands} id={reset} />
          </section>
        </>
      )}
    </>
  );
}

export namespace Sidebar {
  export type Props = {
    annotate: boolean;
    commands: CommandRegistry;
    editor: drafts.Editor | null;
    trans: TranslationBundle;
    workbook: Workbook | null;
  };
  export type Widget = SidebarWidget;
  export const Widget = SidebarWidget;
}
