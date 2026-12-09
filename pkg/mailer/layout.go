package mailer

import (
	"fmt"
	"html"
	"strings"
)

// Brand colors match the app (frontend/public/favicon.svg and styles).
const (
	colorPrimary = "#0f5c57"
	colorInk     = "#1d2f5a"
	colorMuted   = "#5b6b82"
	colorSurface = "#eef3f2"
)

// emailLayout wraps bodyHTML (already escaped by the caller) in the shared branded shell.
// Table layout with inline styles only: it renders the same in Gmail and other clients.
func emailLayout(appName, bodyHTML string) string {
	name := html.EscapeString(appName)
	return fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s;padding:24px 12px"><tr><td align="center">`+
		`<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%%;max-width:560px;background:#ffffff;border-radius:14px;font-family:Arial,Helvetica,sans-serif;color:%s">`+
		`<tr><td style="background:%s;border-radius:14px 14px 0 0;padding:20px 28px;text-align:center;font-size:20px;font-weight:bold;color:#f4fbf9">%s</td></tr>`+
		`<tr><td style="padding:28px;text-align:center;font-size:16px;line-height:1.55">%s</td></tr>`+
		`<tr><td style="padding:0 28px 24px;text-align:center;font-size:12px;color:%s">Sent by %s</td></tr>`+
		`</table></td></tr></table>`, colorSurface, colorInk, colorPrimary, name, bodyHTML, colorMuted, name)
}

// emailButton renders a call-to-action plus the URL as visible text: links hidden behind
// text alone were silently dropped in delivery tests, so the URL must always be readable.
func emailButton(label, url string) string {
	safeURL := html.EscapeString(url)
	return fmt.Sprintf(`<p style="text-align:center"><a href="%s" style="display:inline-block;background:%s;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px">%s</a></p>`+
		`<p style="text-align:center;font-size:13px;color:%s">If the button does not work, copy this URL:<br><span style="word-break:break-all">%s</span></p>`,
		safeURL, colorPrimary, html.EscapeString(label), colorMuted, safeURL)
}

// emailDetails renders label/value rows (both escaped) in a small card.
func emailDetails(rows [][2]string) string {
	var b strings.Builder
	b.WriteString(fmt.Sprintf(`<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="background:%s;border-radius:10px;padding:12px 16px;margin:8px auto 16px">`, colorSurface))
	for _, row := range rows {
		b.WriteString(fmt.Sprintf(`<tr><td style="padding:4px 16px 4px 0;text-align:left;font-size:13px;color:%s">%s</td><td style="padding:4px 0;text-align:left;font-size:15px;font-weight:bold">%s</td></tr>`,
			colorMuted, html.EscapeString(row[0]), html.EscapeString(row[1])))
	}
	b.WriteString(`</table>`)
	return b.String()
}
