import { EditorialError } from './editorial.mjs';

export function createSessionEditorialService(editorial, adminAuth) {
  if (!editorial || typeof editorial.createDraftForAccount !== 'function' ||
      typeof editorial.editDraftForAccount !== 'function' ||
      typeof editorial.transitionForAccount !== 'function' ||
      !adminAuth || typeof adminAuth.authenticate !== 'function' ||
      editorial.siteId !== adminAuth.siteId) {
    throw new TypeError('Editorial and session authentication must use the same site.');
  }

  async function resolveAccount(token) {
    const account = await adminAuth.authenticate(token);
    if (!account) throw new EditorialError('FORBIDDEN', 'A valid editorial session is required.');
    return account;
  }

  return {
    async createDraft(token, article) {
      return editorial.createDraftForAccount(await resolveAccount(token), article);
    },
    async editDraft(token, slug, article, revision) {
      return editorial.editDraftForAccount(await resolveAccount(token), slug, article, revision);
    },
    async transition(token, slug, to, revision) {
      return editorial.transitionForAccount(await resolveAccount(token), slug, to, revision);
    },
  };
}
