package mailer

import (
	"bytes"
	"fmt"
	"html"
	"net/smtp"
	"strconv"
	"strings"
	"time"
	"yourz-itinerary/utils"
)

const defaultSMTPPort = 587
const defaultInvitationSubject = "You're invited to a trip on {appName}"

type BrevoSender struct {
	Host              string
	Port              int
	User              string
	Pass              string
	From              string
	Subject           string
	ResetSubject      string
	InvitationSubject string
	TTL               time.Duration
	AppName           string
}

func NewBrevoSenderFromEnv() (*BrevoSender, error) {
	port := defaultSMTPPort
	if value := utils.GetEnv("SMTP_PORT", ""); value != "" {
		if parsed, err := strconv.Atoi(value); err == nil {
			port = parsed
		}
	}

	host := utils.GetEnv("SMTP_HOST", "")
	user := utils.GetEnv("SMTP_USER", "")
	pass := utils.GetEnv("SMTP_PASS", "")
	from := utils.GetEnv("SMTP_FROM", "")
	if host == "" || pass == "" || from == "" {
		return nil, fmt.Errorf("smtp credentials not configured")
	}
	if user == "" {
		user = "apikey"
	}

	subject := utils.GetEnv("SMTP_SUBJECT", "")
	if subject == "" {
		subject = "Your Registration OTP"
	}

	resetSubject := utils.GetEnv("RESET_SUBJECT", "")
	if resetSubject == "" {
		resetSubject = "Reset Your Password"
	}

	appName := utils.GetEnv("AUTH_EMAIL_APP_NAME", "")
	if appName == "" {
		appName = "Account Verification"
	}

	return &BrevoSender{
		Host:              host,
		Port:              port,
		User:              user,
		Pass:              pass,
		From:              from,
		Subject:           subject,
		ResetSubject:      resetSubject,
		InvitationSubject: utils.GetEnv("INVITATION_SUBJECT", defaultInvitationSubject),
		TTL:               utils.DurationFromEnv([]string{"OTP_TTL", "OTP_TTL_SECONDS"}, 5*time.Minute),
		AppName:           appName,
	}, nil
}

func (s *BrevoSender) SendOTP(to, code, appName string) error {
	if strings.TrimSpace(appName) == "" {
		appName = s.AppName
	}
	msg := buildOTPMessage(s.From, to, s.Subject, appName, code, s.TTL)
	return s.send(to, msg)
}

func (s *BrevoSender) SendPasswordReset(to, token, appName, resetURL string, ttl time.Duration) error {
	if strings.TrimSpace(appName) == "" {
		appName = s.AppName
	}
	subject := s.ResetSubject
	if subject == "" {
		subject = "Reset Your Password"
	}
	msg := buildPasswordResetMessage(s.From, to, subject, appName, token, resetURL, ttl)
	return s.send(to, msg)
}

func (s *BrevoSender) SendTripInvitation(to, appName, inviterName, tripTitle, role, acceptURL string, ttl time.Duration) error {
	appName = utils.FirstNonEmptyString(appName, s.AppName)
	msg := buildTripInvitationMessage(s.From, to, s.InvitationSubject, appName, invitationMessage{inviterName, tripTitle, role, acceptURL, ttl})
	return s.send(to, msg)
}

func (s *BrevoSender) send(to string, msg []byte) error {
	addr := fmt.Sprintf("%s:%d", s.Host, s.Port)
	auth := smtp.PlainAuth("", s.User, s.Pass, s.Host)
	return smtp.SendMail(addr, auth, extractEmail(s.From), []string{to}, msg)
}

func buildOTPMessage(from, to, subject, appName, code string, ttl time.Duration) []byte {
	minutes := int(ttl.Minutes())
	if minutes <= 0 {
		minutes = 5
	}

	safeAppName := html.EscapeString(appName)
	textBody := fmt.Sprintf("Your registration verification code is: %s\nThis code expires in %d minutes.\nIf you did not register, ignore this email.\n", code, minutes)
	htmlBody := emailLayout(appName, fmt.Sprintf(`<p>Hello,</p><p>Use this code to complete your %s registration:</p><p style="margin:8px 0;padding-left:6px;font-size:32px;font-weight:bold;letter-spacing:6px;color:%s">%s</p><p>This code expires in %d minutes.</p><p style="font-size:13px;color:%s">If you did not register, ignore this email.</p>`, safeAppName, colorPrimary, html.EscapeString(code), minutes, colorMuted))
	return buildMultipartMessage(from, to, subject, textBody, htmlBody)
}

func buildPasswordResetMessage(from, to, subject, appName, token, resetURL string, ttl time.Duration) []byte {
	minutes := int(ttl.Minutes())
	if minutes <= 0 {
		minutes = 15
	}

	safeAppName := html.EscapeString(appName)
	textBody := fmt.Sprintf("We received a password reset request for %s.\n", safeAppName)
	actionHTML := fmt.Sprintf(`<p>Use this reset token:</p><p style="word-break:break-all">%s</p>`, html.EscapeString(token))
	if strings.TrimSpace(resetURL) != "" {
		textBody += fmt.Sprintf("Reset link: %s\n", resetURL)
		actionHTML = emailButton("Reset Password", resetURL)
	} else {
		textBody += fmt.Sprintf("Reset token: %s\n", token)
	}
	textBody += fmt.Sprintf("This request expires in %d minutes.\nIf you did not request this, ignore this email.\n", minutes)
	htmlBody := emailLayout(appName, fmt.Sprintf(`<p>We received a password reset request for %s.</p>%s<p>This request expires in %d minutes.</p><p style="font-size:13px;color:%s">If you did not request this, ignore this email.</p>`, safeAppName, actionHTML, minutes, colorMuted))
	return buildMultipartMessage(from, to, subject, textBody, htmlBody)
}

type invitationMessage struct {
	inviterName, tripTitle, role, acceptURL string
	ttl                                     time.Duration
}

func buildTripInvitationMessage(from, to, subject, appName string, invitation invitationMessage) []byte {
	subject = utils.FirstNonEmptyString(subject, defaultInvitationSubject)
	subject = strings.ReplaceAll(subject, "{appName}", appName)
	stripHeaderBreaks := strings.NewReplacer("\r", "", "\n", "").Replace
	flattenBody := strings.NewReplacer("\r\n", " ", "\r", " ", "\n", " ").Replace
	intro := fmt.Sprintf("%s invited you to join %s as %s.", flattenBody(invitation.inviterName), flattenBody(invitation.tripTitle), flattenBody(invitation.role))
	expiry := fmt.Sprintf("This invitation expires in %d hours.", int(invitation.ttl.Hours()))
	const ignoreNote = "If you did not expect this invitation, ignore this email."
	textBody := fmt.Sprintf("%s\nAccept invitation: %s\n%s\n%s\n", intro, flattenBody(invitation.acceptURL), expiry, ignoreNote)
	details := emailDetails([][2]string{
		{"Trip", flattenBody(invitation.tripTitle)},
		{"Invited by", flattenBody(invitation.inviterName)},
		{"Role", flattenBody(invitation.role)},
		{"Valid for", fmt.Sprintf("%d hours", int(invitation.ttl.Hours()))},
	})
	htmlBody := emailLayout(appName, fmt.Sprintf(`<p style="margin:0 0 8px;text-align:center;font-size:22px;font-weight:bold">You're invited to a trip</p><p style="margin:0 0 16px;text-align:center">Review the details below, then accept to join.</p>%s%s<p style="text-align:center;font-size:13px;color:%s">%s</p>`,
		details, emailButton("Accept invitation", invitation.acceptURL), colorMuted, ignoreNote))
	return buildMultipartMessage(stripHeaderBreaks(from), stripHeaderBreaks(to), stripHeaderBreaks(subject), textBody, htmlBody)
}

func buildMultipartMessage(from, to, subject, textBody, htmlBody string) []byte {
	boundary := "starter-kit-mail-boundary"

	var buf bytes.Buffer
	buf.WriteString("From: " + from + "\r\n")
	buf.WriteString("To: " + to + "\r\n")
	buf.WriteString("Subject: " + subject + "\r\n")
	buf.WriteString("MIME-Version: 1.0\r\n")
	buf.WriteString("Content-Type: multipart/alternative; boundary=" + boundary + "\r\n\r\n")
	buf.WriteString("--" + boundary + "\r\n")
	buf.WriteString("Content-Type: text/plain; charset=UTF-8\r\n\r\n")
	buf.WriteString(textBody + "\r\n")
	buf.WriteString("--" + boundary + "\r\n")
	buf.WriteString("Content-Type: text/html; charset=UTF-8\r\n\r\n")
	buf.WriteString(htmlBody + "\r\n")
	buf.WriteString("--" + boundary + "--")
	return buf.Bytes()
}

func extractEmail(from string) string {
	start := strings.IndexByte(from, '<')
	end := strings.IndexByte(from, '>')
	if start >= 0 && end > start {
		return from[start+1 : end]
	}
	return from
}
