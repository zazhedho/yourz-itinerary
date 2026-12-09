package dto

type CreateInvitationRequest struct {
	Email string `json:"email" binding:"required"`
	Role  string `json:"role" binding:"required,oneof=viewer editor"`
}

type InvitationResponse struct {
	Id         string `json:"id"`
	TripId     string `json:"trip_id"`
	Email      string `json:"email"`
	Role       string `json:"role"`
	Status     string `json:"status"`
	ExpiresAt  string `json:"expires_at"`
	LastSentAt string `json:"last_sent_at"`
	Resent     bool   `json:"-"`
}

type InvitationPreview struct {
	TripTitle   string `json:"trip_title"`
	InviterName string `json:"inviter_name"`
	Role        string `json:"role"`
	EmailHint   string `json:"email_hint"`
	Expired     bool   `json:"expired"`
}

type InvitationTokenRequest struct {
	Token string `json:"token" binding:"required"`
}

type AcceptInvitationResponse struct {
	TripId       string `json:"trip_id"`
	Role         string `json:"role"`
	InvitationId string `json:"-"`
	AcceptedNow  bool   `json:"-"`
}
