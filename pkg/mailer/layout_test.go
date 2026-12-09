package mailer

import (
	"strings"
	"testing"
	"time"
)

func TestEmailLayoutBrandsAndEscapes(t *testing.T) {
	out := emailLayout("<Zego>", "<p>body</p>")
	for _, want := range []string{"&lt;Zego&gt;", "<p>body</p>", "#0f5c57", `role="presentation"`} {
		if !strings.Contains(out, want) {
			t.Errorf("layout missing %q", want)
		}
	}
	if strings.Contains(out, "<Zego>") {
		t.Fatal("app name must be escaped")
	}
}

func TestEmailLayoutCentersContentAndDetailsStayLeftAligned(t *testing.T) {
	out := emailLayout("Zego", "<p>x</p>")
	if strings.Count(out, "text-align:center") < 3 {
		t.Fatalf("header, body and footer cells must be centered: %s", out)
	}
	if rows := emailDetails([][2]string{{"Role", "viewer"}}); strings.Count(rows, "text-align:left") != 2 {
		t.Fatalf("detail label and value cells must stay left-aligned: %s", rows)
	}
}

func TestEmailButtonShowsVisibleURLAndEscapes(t *testing.T) {
	out := emailButton("Accept <now>", `https://example.com/a?x=1&token="t"`)
	if strings.Count(out, "x=1&amp;token=&#34;t&#34;") != 2 {
		t.Fatalf("URL must appear in the href and as visible text, escaped: %s", out)
	}
	if !strings.Contains(out, "Accept &lt;now&gt;") || strings.Contains(out, "<now>") {
		t.Fatalf("label must be escaped: %s", out)
	}
}

func TestEmailDetailsEscapesRows(t *testing.T) {
	out := emailDetails([][2]string{{"Trip", "<b>Bali</b>"}, {"Role", "viewer"}})
	if !strings.Contains(out, "&lt;b&gt;Bali&lt;/b&gt;") || !strings.Contains(out, "Role") || strings.Contains(out, "<b>") {
		t.Fatalf("unexpected details: %s", out)
	}
}

func TestAllEmailsUseTheBrandedLayout(t *testing.T) {
	otp := string(buildOTPMessage("f@example.com", "t@example.com", "S", "Zego", "123456", time.Minute))
	reset := string(buildPasswordResetMessage("f@example.com", "t@example.com", "S", "Zego", "tok", "https://example.com/reset?token=tok", time.Minute))
	invite := string(buildTripInvitationMessage("f@example.com", "t@example.com", "S", "Zego", invitationMessage{"Alice", "Bali", "editor", "https://example.com/accept?token=tok", time.Hour}))
	for name, message := range map[string]string{"otp": otp, "reset": reset, "invitation": invite} {
		if !strings.Contains(message, colorPrimary) || !strings.Contains(message, "Sent by Zego") {
			t.Errorf("%s email does not use the branded layout", name)
		}
		if !strings.Contains(message, "Content-Type: text/plain") {
			t.Errorf("%s email lost its plain-text part", name)
		}
	}
	if !strings.Contains(otp, "123456") || !strings.Contains(reset, "Reset Password") {
		t.Fatal("otp code or reset action missing")
	}
	for _, want := range []string{"Invited by", "Alice", "Bali", "editor", "Accept invitation"} {
		if !strings.Contains(invite, want) {
			t.Errorf("invitation missing %q", want)
		}
	}
	_, htmlPart, _ := strings.Cut(invite, "Content-Type: text/html")
	if strings.Contains(htmlPart, "invited you to join") || strings.Contains(htmlPart, "expires in") {
		t.Error("HTML must not repeat the details already shown in the card")
	}
	if strings.Count(htmlPart, "text-align:center") < 3 || !strings.Contains(htmlPart, `align="center"`) {
		t.Error("invitation title, card and button must be centered")
	}
}
