import { createServer } from 'node:net'

// A live socket holds this fixture until the runner terminates its recorded process tree.
createServer().listen(0, '127.0.0.1', () => process.stdout.write('descendant ready\n'))
