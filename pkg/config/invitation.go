package config

import (
	"net/url"
	"strings"
	"time"

	"yourz-itinerary/utils"
)

type InvitationConfig struct {
	URLTemplate string
	TTL         time.Duration
	AppName     string
}

func LoadInvitationConfig() InvitationConfig {
	return InvitationConfig{
		URLTemplate: strings.TrimSpace(utils.GetEnv("INVITATION_URL_TEMPLATE", "")),
		TTL:         24 * time.Hour,
		AppName:     utils.FirstNonEmptyString(utils.GetEnv("AUTH_EMAIL_APP_NAME", ""), utils.GetEnv("APP_NAME", "STARTER-KIT")),
	}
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
