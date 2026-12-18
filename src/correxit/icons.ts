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

export namespace Icons {
  export const answerable = new LabIcon({
    name: 'correxit:answerable',
    svgstr: ANSWERABLE
  });
  export const assignee = new LabIcon({
    name: 'correxit:assignee',
    svgstr: ASSIGNEE
  });
  export const assignment = new LabIcon({
    name: 'correxit:assignment',
    svgstr: ASSIGNMENT
  });
  export const certify = new LabIcon({
    name: 'correxit:certify',
    svgstr: CERTIFY
  });
  export const comment = new LabIcon({
    name: 'correxit:comment',
    svgstr: COMMENT
  });
  export const comparable = new LabIcon({
    name: 'correxit:comparable',
    svgstr: COMPARABLE
  });
  export const correxit = new LabIcon({
    name: 'correxit:correxit',
    svgstr: CORREXIT
  });
  export const convert = new LabIcon({
    name: 'correxit:convert',
    svgstr: CONVERT
  });
  export const correct = new LabIcon({
    name: 'correxit:correct',
    svgstr: CORRECT
  });
  export const correctable = new LabIcon({
    name: 'correxit:correctable',
    svgstr: CORRECTABLE
  });
  export const csv = spreadsheetIcon;
  export const folder = folderIcon;
  export const kernel = new LabIcon({
    name: 'correxit:kernel',
    svgstr: KERNEL
  });
  export const key = new LabIcon({ name: 'correxit:key', svgstr: KEY });
  export const locked = new LabIcon({
    name: 'correxit:locked',
    svgstr: LOCKED
  });
  export const refer = addIcon;
  export const remove = new LabIcon({
    name: 'correxit:remove',
    svgstr: REMOVE
  });
  export const reset = notebookIcon;
  export const reviewable = new LabIcon({
    name: 'correxit:reviewable',
    svgstr: REVIEWABLE
  });
  export const roster = new LabIcon({
    name: 'correxit:roster',
    svgstr: ROSTER
  });
  export const save = saveIcon;
  export const secret = new LabIcon({
    name: 'correxit:secret',
    svgstr: SECRET
  });
  export const shared = new LabIcon({
    name: 'correxit:shared',
    svgstr: SHARED
  });
  export const template = new LabIcon({
    name: 'correxit:template',
    svgstr: TEMPLATE
  });
  export const unlocked = new LabIcon({
    name: 'correxit:unlocked',
    svgstr: UNLOCKED
  });
}
