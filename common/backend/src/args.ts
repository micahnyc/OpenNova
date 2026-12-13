// The command line OpenSpace's WebGui module starts a backend with:
//
//   node backend.js --directories "[...]" [--redirect <endpoint>] --http-port 4680
//                   --ws-address localhost --ws-port 4682 --auto-close --local
//
// A backend started by hand stays away from OpenSpace unless given --engine: two
// backends driving one scene remove each other's nodes, which can crash OpenSpace.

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
  /**
   * Whether to connect to OpenSpace and drive its scene: true when OpenSpace launched
   * this backend (it passes --auto-close), or when asked with --engine.
   */
  engine: boolean;
  /** Any other --name value options, such as a game's --data or --saves. */
  extra: Record<string, string>;
}

export function parseBackendArgs(argv = process.argv.slice(2)): BackendArgs {
  // parseArgs drops the values of options it isn't told about, so declare a game's own
  // ones, --name value, as they come.
  const own = Object.fromEntries(argv.flatMap((arg, i) => {
    const value = argv[i + 1];
    return arg.startsWith('--') && value !== undefined && !value.startsWith('--')
      ? [[arg.slice(2), { type: 'string' as const }]] : [];
  }));
  const { values } = parseArgs({
    args: argv,
    strict: false,
    options: {
      ...own,
      'directories': { type: 'string' },
      'redirect': { type: 'string' },
      'http-port': { type: 'string', default: '7720' },
      'ws-address': { type: 'string', default: 'localhost' },
      'ws-port': { type: 'string', default: '4682' },
      'auto-close': { type: 'boolean', default: false },
      'local': { type: 'boolean', default: false },
      'engine': { type: 'boolean', default: false },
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
    engine: values['engine'] === true || values['auto-close'] === true,
    extra,
  };
}
