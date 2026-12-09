package servicetripinvitation

import "errors"

var (
	ErrInvitationNotFound       = errors.New("invitation not found")
	ErrInvitationExpired        = errors.New("invitation expired")
	ErrInvitationNotConfigured  = errors.New("invitation email not configured")
	ErrInvitationDeliveryFailed = errors.New("invitation email delivery failed")
	ErrEmailNotVerified         = errors.New("your email address must be verified before accepting this invitation")
	ErrEmailMismatch            = errors.New("this invitation was sent to a different email")
	ErrInvalidEmail             = errors.New("invalid invitation email")
	ErrInvalidRole              = errors.New("invitation role must be viewer or editor")
	ErrSelfInvite               = errors.New("you cannot invite yourself")
	ErrMemberExists             = errors.New("user is already a member of this trip")
	ErrResendCooldown           = errors.New("wait 60 seconds before resending this invitation")
	ErrPendingLimit             = errors.New("this trip has reached its pending invitation limit")
	ErrSendLimit                = errors.New("hourly invitation send limit reached")
)
