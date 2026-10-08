import { createAccount } from '../src/lib/services/accounts';

let n = 0;
export async function makeUser(name?: string) {
  n++;
  const username = name ?? `user${n}`;
  return createAccount({ email: `${username}@example.test`, password: 'correct horse battery', username });
}
