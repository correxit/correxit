import {
  addIcon,
  folderIcon,
  LabIcon,
  notebookIcon,
  saveIcon,
  spreadsheetIcon
} from '@jupyterlab/ui-components';
import CORREXIT from '../../style/brand/correxit-mark-jupyter.svg';
import ANSWERABLE from '../../style/monitor/icons/answerable.svg';
import ASSIGNEE from '../../style/monitor/icons/assignee.svg';
import ASSIGNMENT from '../../style/monitor/icons/assignment.svg';
import CERTIFY from '../../style/monitor/icons/certify.svg';
import COMMENT from '../../style/monitor/icons/comment.svg';
import COMPARABLE from '../../style/monitor/icons/comparable.svg';
import CONVERT from '../../style/monitor/icons/convert.svg';
import CORRECT from '../../style/monitor/icons/correct.svg';
import CORRECTABLE from '../../style/monitor/icons/correctable.svg';
import KERNEL from '../../style/monitor/icons/kernel.svg';
import KEY from '../../style/monitor/icons/key.svg';
import LOCKED from '../../style/monitor/icons/locked.svg';
import REMOVE from '../../style/monitor/icons/remove.svg';
import REVIEWABLE from '../../style/monitor/icons/reviewable.svg';
import ROSTER from '../../style/monitor/icons/roster.svg';
import SECRET from '../../style/monitor/icons/secret.svg';
import SHARED from '../../style/monitor/icons/shared.svg';
import TEMPLATE from '../../style/monitor/icons/template.svg';
import UNLOCKED from '../../style/monitor/icons/unlocked.svg';

function icon(name: string, svgstr: string) {
  return new LabIcon({ name: `correxit:${name}`, svgstr });
}

export namespace Icons {
  export const answerable = icon('answerable', ANSWERABLE);
  export const assignee = icon('assignee', ASSIGNEE);
  export const assignment = icon('assignment', ASSIGNMENT);
  export const certify = icon('certify', CERTIFY);
  export const comment = icon('comment', COMMENT);
  export const comparable = icon('comparable', COMPARABLE);
  export const correxit = icon('correxit', CORREXIT);
  export const convert = icon('convert', CONVERT);
  export const correct = icon('correct', CORRECT);
  export const correctable = icon('correctable', CORRECTABLE);
  export const csv = spreadsheetIcon;
  export const folder = folderIcon;
  export const kernel = icon('kernel', KERNEL);
  export const key = icon('key', KEY);
  export const locked = icon('locked', LOCKED);
  export const refer = addIcon;
  export const remove = icon('remove', REMOVE);
  export const reset = notebookIcon;
  export const reviewable = icon('reviewable', REVIEWABLE);
  export const roster = icon('roster', ROSTER);
  export const save = saveIcon;
  export const secret = icon('secret', SECRET);
  export const shared = icon('shared', SHARED);
  export const template = icon('template', TEMPLATE);
  export const unlocked = icon('unlocked', UNLOCKED);
}
