package utils

import "strings"

func TokenURL(template, token string) string {
	template = strings.TrimSpace(template)
	if template == "" {
		return ""
	}
	if strings.Contains(template, "{token}") {
		return strings.ReplaceAll(template, "{token}", token)
	}
	if strings.Contains(template, "?") {
		return template + "&token=" + token
	}
	return template + "?token=" + token
}
