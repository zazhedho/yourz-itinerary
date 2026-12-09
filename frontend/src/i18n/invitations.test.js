import { describe, expect, it } from 'vitest'

import en from './en'
import id from './id'

const keys = [
  'inviteByEmail', 'inviteEmail', 'inviteSend', 'inviteSending', 'inviteSent', 'inviteSentTo',
  'inviteSendError', 'inviteDenied', 'inviteRateLimited', 'inviteMailFailed',
  'inviteMailUnavailable', 'pendingInvitations', 'noPendingInvitations', 'inviteListError',
  'inviteResend', 'inviteRevoke', 'inviteRevokeConfirm', 'inviteResent', 'inviteCooldown',
  'inviteExpires', 'inviteExpired', 'inviteAcceptTitle', 'inviteLoading', 'inviteInvalid',
  'inviteExpiredHelp', 'inviteFrom', 'inviteFor', 'inviteAccept', 'inviteAccepting',
  'inviteAcceptError', 'inviteEmailUnverified', 'inviteEmailMismatch', 'inviteSessionExpired', 'invitePreviewError',
]

describe('invitation translations', () => {
  it.each(keys)('defines %s in English and Indonesian', (key) => {
    expect(en[key]).toMatch(/\S/)
    expect(id[key]).toMatch(/\S/)
  })
})
