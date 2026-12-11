// The command line OpenSpace's WebGui module starts a backend with:
//
//   node backend.js --directories "[...]" [--redirect <endpoint>] --http-port 4680
//                   --ws-address localhost --ws-port 4682 --auto-close --local

import { parseArgs } from 'node:util';

export interface BackendArgs {
  /** [endpoint, directory] pairs to serve. */
  directories: string[];
  redirect: string;
  httpPort: number;
  wsAddress: string;
  wsPort: number;
  autoClose: boolean;
  local: boolean;
  /** Any other --name value options, such as a game's --data or --saves. */
  extra: Record<string, string>;
}

export function parseBackendArgs(argv = process.argv.slice(2)): BackendArgs {
  const { values } = parseArgs({
    args: argv,
    strict: false,
    options: {
      'directories': { type: 'string' },
      'redirect': { type: 'string' },
      'http-port': { type: 'string', default: '4680' },
      'ws-address': { type: 'string', default: 'localhost' },
      'ws-port': { type: 'string', default: '4682' },
      'auto-close': { type: 'boolean', default: false },
      'local': { type: 'boolean', default: false },
    },
  });
  const str = (name: string): string => {
    const value = values[name];
    return typeof value === 'string' ? value : '';
  };
  const extra: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'string') extra[key] = value;
  }
  return {
    directories: str('directories') ? JSON.parse(str('directories')) as string[] : [],
    redirect: str('redirect'),
    httpPort: Number(str('http-port')),
    wsAddress: str('ws-address'),
    wsPort: Number(str('ws-port')),
    autoClose: values['auto-close'] === true,
    local: values['local'] === true,
    extra,
  };
}
