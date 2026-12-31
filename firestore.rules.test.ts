/**
 * Verification matrix for firestore.rules against the Verdant GP security spec.
 * Run against Firebase Emulator Suite when @firebase/rules-unit-testing is available.
 */
export const SECURITY_TEST_CASES = [
  { id: 'deny_unauth_leaderboard_write', path: '/leaderboard/u1', op: 'create', auth: null, expect: 'deny' },
  { id: 'deny_cross_user_leaderboard_write', path: '/leaderboard/u2', op: 'update', auth: 'u1', expect: 'deny' },
  { id: 'deny_cross_user_profile_read', path: '/users/u2/private/profile', op: 'get', auth: 'u1', expect: 'deny' },
  { id: 'deny_profile_list', path: '/users/u1/private', op: 'list', auth: 'u1', expect: 'deny' },
  { id: 'deny_leaderboard_pii_injection', path: '/leaderboard/u1', op: 'create', auth: 'u1', extra: { email: 'x@y.z' }, expect: 'deny' },
  { id: 'deny_leaderboard_uid_spoof', path: '/leaderboard/u1', op: 'create', auth: 'u1', payloadUid: 'u2', expect: 'deny' },
  { id: 'deny_profile_createdAt_mutation', path: '/users/u1/private/profile', op: 'update', auth: 'u1', expect: 'deny' },
  { id: 'deny_negative_coins', path: '/users/u1/private/progress', op: 'create', auth: 'u1', coins: -5, expect: 'deny' },
  { id: 'deny_overflow_jets_owned', path: '/leaderboard/u1', op: 'create', auth: 'u1', jetsOwned: 999, expect: 'deny' },
  { id: 'deny_unbounded_leaderboard_list', path: '/leaderboard', op: 'list', limit: 500, expect: 'deny' },
  { id: 'allow_bounded_leaderboard_list', path: '/leaderboard', op: 'list', limit: 50, expect: 'allow' },
  { id: 'allow_owner_valid_leaderboard_create', path: '/leaderboard/u1', op: 'create', auth: 'u1', expect: 'allow' },
] as const;
