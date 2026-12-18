import { IRenderMime } from '@jupyterlab/rendermime';

// Crypto layer
export class Decrypt extends Error {
  name = 'Decrypt' as const;
}
export class Encrypt extends Error {
  name = 'Encrypt' as const;
}
export class Seal extends Error {
  name = 'Seal' as const;
}
export class Unseal extends Error {
  name = 'Unseal' as const;
}

// Integrity layer
export class Mismatch extends Error {
  name = 'Mismatch' as const;
}
export class Invalid extends Error {
  name = 'Invalid' as const;
}

// Lifecycle layer
export class Certify extends Error {
  name = 'Certify' as const;
}
export class Lock extends Error {
  name = 'Lock' as const;
}
export class Submit extends Error {
  name = 'Submit' as const;
}
export class Revise extends Error {
  name = 'Revise' as const;
}
export class Unlock extends Error {
  name = 'Unlock' as const;
}

// IO layer (plugins, filesystem, network)
export class Save extends Error {
  name = 'Save' as const;
}
export class Fetch extends Error {
  name = 'Fetch' as const;
}
export class Plugin extends Error {
  name = 'Plugin' as const;
}

type Title = (trans: IRenderMime.TranslationBundle) => string;

const titles = new Map<string, Title>([
  ['Decrypt', trans => trans.__('Decryption failed')],
  ['Encrypt', trans => trans.__('Encryption failed')],
  ['Seal', trans => trans.__('Could not seal')],
  ['Unseal', trans => trans.__('Could not unseal')],
  ['Mismatch', trans => trans.__('Integrity mismatch')],
  ['Invalid', trans => trans.__('Invalid workbook')],
  ['Certify', trans => trans.__('Could not certify')],
  ['Lock', trans => trans.__('Could not lock')],
  ['Submit', trans => trans.__('Could not submit')],
  ['Revise', trans => trans.__('Could not revise')],
  ['Unlock', trans => trans.__('Could not unlock')],
  ['Save', trans => trans.__('Could not save')],
  ['Fetch', trans => trans.__('Could not fetch')],
  ['Plugin', trans => trans.__('Plugin error')]
]);

/** Translate an error into a localized [title, body] pair. */
export function interpret(
  error: unknown,
  trans: IRenderMime.TranslationBundle
): [string, Error] {
  const body = error instanceof Error ? error : new Error(String(error));
  const title = titles.get(body.name);
  return [title ? title(trans) : trans.__('Unexpected error'), body];
}

/** @returns a string representation of a given error object. */
export function reason(error: unknown): string {
  return error instanceof globalThis.Error ? error.message : String(error);
}
