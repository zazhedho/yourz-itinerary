package domaintripinvitation

import "time"

const (
	StatusPending  = "pending"
	StatusAccepted = "accepted"
	StatusRevoked  = "revoked"
)

type TripInvitation struct {
	Id         string     `json:"id" gorm:"column:id;primaryKey"`
	TripId     string     `json:"trip_id" gorm:"column:trip_id;not null"`
	Email      string     `json:"email" gorm:"column:email;not null"`
	Role       string     `json:"role" gorm:"column:role;not null"`
	TokenHash  string     `json:"-" gorm:"column:token_hash;not null"`
	Status     string     `json:"status" gorm:"column:status;not null"`
	ExpiresAt  time.Time  `json:"expires_at" gorm:"column:expires_at;not null"`
	InvitedBy  string     `json:"invited_by" gorm:"column:invited_by;not null"`
	AcceptedBy *string    `json:"accepted_by,omitempty" gorm:"column:accepted_by"`
	AcceptedAt *time.Time `json:"accepted_at,omitempty" gorm:"column:accepted_at"`
	LastSentAt time.Time  `json:"last_sent_at" gorm:"column:last_sent_at;not null"`
	SendCount  int        `json:"send_count" gorm:"column:send_count;not null"`
	CreatedAt  time.Time  `json:"created_at,omitempty" gorm:"column:created_at"`
	UpdatedAt  *time.Time `json:"updated_at,omitempty" gorm:"column:updated_at"`
}

func (TripInvitation) TableName() string { return "trip_invitations" }
