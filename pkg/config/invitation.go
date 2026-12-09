package config

import (
	"net/url"
	"strings"
	"time"

	"yourz-itinerary/utils"
)

const defaultInvitationLimit = 10

type InvitationConfig struct {
	URLTemplate  string
	TTL          time.Duration
	AppName      string
	PendingLimit int
	HourlyLimit  int
}

func LoadInvitationConfig() InvitationConfig {
	return InvitationConfig{
		URLTemplate:  strings.TrimSpace(utils.GetEnv("INVITATION_URL_TEMPLATE", "")),
		TTL:          24 * time.Hour,
		AppName:      utils.FirstNonEmptyString(utils.GetEnv("AUTH_EMAIL_APP_NAME", ""), utils.GetEnv("APP_NAME", "STARTER-KIT")),
		PendingLimit: positiveEnv("INVITATION_MAX_PENDING", defaultInvitationLimit),
		HourlyLimit:  positiveEnv("INVITATION_MAX_SENDS_PER_HOUR", defaultInvitationLimit),
	}
}

// positiveEnv ignores zero, negative and non-numeric values so a typo cannot disable a quota.
func positiveEnv(key string, fallback int) int {
	if value := utils.GetEnv(key, fallback); value > 0 {
		return value
	}
	return fallback
}

func (c InvitationConfig) AcceptURL(token string) string {
	return utils.TokenURL(c.URLTemplate, token)
}

func validateOptionalInvitationConfig() []string {
	config := LoadInvitationConfig()
	if config.URLTemplate == "" {
		return nil
	}
	link, err := url.Parse(config.AcceptURL("preview"))
	if err != nil || link.Hostname() == "" || (link.Scheme != "http" && link.Scheme != "https") ||
		link.User != nil || link.Fragment != "" {
		return []string{"INVITATION_URL_TEMPLATE must be an absolute HTTP(S) URL without credentials or a fragment"}
	}
	return nil
}
