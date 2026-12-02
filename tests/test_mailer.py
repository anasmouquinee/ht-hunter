"""Unit tests for CoverLetterGenerator and EmailSender for Houda Tazi."""

from src.models.offer import JobOffer
from src.mailer.cover_letter_generator import CoverLetterGenerator
from src.mailer.email_sender import EmailSender


def test_cover_letter_generator():
    offer = JobOffer(
        title="Ingénieur Amélioration Continue & Lean Manufacturing",
        company="LEONI Wiring Systems",
        url="https://example.com/leoni-pfe",
        source="rekrute",
        contact_email="recrutement@leoni.com",
        matched_skills=["Lean Manufacturing", "SMED", "5S"]
    )

    subject = CoverLetterGenerator.generate_subject(offer)
    body = CoverLetterGenerator.generate_body(offer)

    assert "Houda Tazi" in subject or "Houda TAZI" in subject
    assert "LEONI" in body
    assert "ENSA El Jadida" in body
    assert "Curriculum Vitae" in body


def test_email_sender_dry_run():
    offer = JobOffer(
        title="Ingénieur Supply Chain",
        company="SEWS CABIND Maroc",
        url="https://example.com/sews",
        source="rekrute",
        contact_email="rh@sews-cabind.ma"
    )

    sender = EmailSender()
    sender.dry_run = True  # Ensure dry-run
    success = sender.send_application(offer)

    assert success is True


def test_cover_letter_html_generation():
    offer = JobOffer(
        title="Ingénieur Méthodes & Industrialisation",
        company="Valeo Maroc",
        url="https://example.com/valeo",
        source="linkedin_guest",
        matched_skills=["Lean Manufacturing", "5S", "SMED", "VSM"]
    )

    html_body = CoverLetterGenerator.generate_html_body(offer)
    assert "<!DOCTYPE html>" in html_body
    assert "Valeo" in html_body
    assert "ENSA El Jadida" in html_body
    assert "LEONI" in html_body
    assert "SEWS" in html_body
    assert "tazihouda124@gmail.com" in html_body or "tazihouda1108@gmail.com" in html_body


def test_formal_cover_letter_custom_offer(tmp_path):
    offer = JobOffer(
        title="Ingénieur Organisation & Excellence Opérationnelle",
        company="Renault Tanger",
        location="Tanger, Maroc",
        url="https://example.com/renault-lean",
        source="rekrute",
        description="Amélioration continue des flux, standardisation 5S et réduction des gaspillages.",
        matched_skills=["Lean Manufacturing", "5S", "Kaizen"]
    )

    text_letter = CoverLetterGenerator.generate_formal_letter_text(offer)
    html_letter = CoverLetterGenerator.generate_formal_letter_html(offer)

    assert "Houda Tazi" in text_letter or "Houda TAZI" in text_letter
    assert "Renault Tanger" in text_letter
    assert "ENSA El Jadida" in text_letter
    assert "LEONI" in text_letter

    assert "<!DOCTYPE html>" in html_letter
    assert "Renault Tanger" in html_letter
    assert "window.print()" in html_letter
    assert "copyLetterText()" in html_letter

    # Test saving to disk
    paths = CoverLetterGenerator.save_letter_for_offer(
        offer,
        output_dir=tmp_path,
        custom_slug="Lettre_Motivation_Renault_Houda_Tazi"
    )
    assert paths["txt"].exists()
    assert paths["html"].exists()


def test_tracking_pixel_injection():
    offer = JobOffer(
        id="offer123",
        title="Ingénieur Production",
        company="LEONI Maroc",
        url="https://example.com/leoni",
        source="rekrute",
        contact_email="recrutement@leoni.com",
    )

    sender = EmailSender()
    html = "<html><body><p>Bonjour</p></body></html>"

    # Without tracking_pixel_url configured, HTML is unchanged
    sender.tracking_pixel_url = ""
    assert sender._inject_tracking_pixel(html, offer, "recrutement@leoni.com") == html

    # With tracking_pixel_url configured, 1x1 img pixel is injected before </body>
    sender.tracking_pixel_url = "https://script.google.com/macros/s/abc/exec"
    tracked = sender._inject_tracking_pixel(html, offer, "recrutement@leoni.com")
    assert '<img src="https://script.google.com/macros/s/abc/exec?' in tracked
    assert "company=LEONI+Maroc" in tracked
    assert "offer_id=offer123" in tracked
    assert 'width="1" height="1"' in tracked
    assert tracked.endswith("</body></html>")


def test_digest_tracking_pixel_injection(monkeypatch):
    from src.config import config
    from src.notifier.anonymous_digest import AnonymousDigestNotifier
    from src.utils.text_extractor import inject_tracking_pixel

    monkeypatch.setattr(config, "tracking_pixel_url", "https://script.google.com/macros/s/xyz/exec")
    digest = AnonymousDigestNotifier()
    offer = JobOffer(
        id="o1",
        title="Ingénieur Qualité",
        company="SEWS",
        url="https://example.com/sews",
        source="rekrute",
    )
    html = digest.build_digest_html([offer])
    tracked = inject_tracking_pixel(
        html_body=html,
        tracking_pixel_url=config.tracking_pixel_url,
        offer_id="digest",
        company="Digest Houda Tazi",
        title="Veille Emploi (1 offres)",
        recipient=digest.recipient,
    )
    assert '<img src="https://script.google.com/macros/s/xyz/exec?' in tracked
    assert "offer_id=digest" in tracked
    assert "company=Digest+Houda+Tazi" in tracked


def test_digest_darija_assistant_section(monkeypatch):
    from src.config import config
    from src.notifier.anonymous_digest import AnonymousDigestNotifier

    monkeypatch.setattr(config, "assistant_url", "")
    monkeypatch.setattr(config, "tracking_pixel_url", "https://script.google.com/macros/s/xyz/exec")
    digest = AnonymousDigestNotifier()
    offer = JobOffer(
        id="o1",
        title="Ingénieur Qualité",
        company="SEWS",
        url="https://example.com/sews",
        source="rekrute",
    )
    html = digest.build_digest_html([offer])
    assert "Chno hiya had l-blassa?" in html
    assert "https://script.google.com/macros/s/xyz/exec?action=assistant" in html
