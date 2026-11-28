import pymupdf as fitz
from PIL import Image
from io import BytesIO
from app.services.documents import delete_extraction


def make_pdf(text: str) -> bytes:
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text((72, 72), text, fontsize=11)
    content = pdf.tobytes()
    pdf.close()
    return content


def test_text_pdf_extracts_page_numbered_text(client):
    content = make_pdf("FICTIONAL SAMPLE NOTICE. This sample contains made-up parties and terms for OCR testing only.")
    response = client.post("/api/v1/documents/extract", files={"file": ("fictional.pdf", content, "application/pdf")})
    assert response.status_code == 200
    body = response.json()
    assert body["page_count"] == 1
    assert "[Page 1]" in body["extracted_text"]
    assert "FICTIONAL SAMPLE NOTICE" in body["extracted_text"]
    delete_extraction(body["extraction_id"])


def test_invalid_file_signature_is_rejected(client):
    response = client.post("/api/v1/documents/extract", files={"file": ("notice.pdf", b"not a real pdf", "application/pdf")})
    assert response.status_code == 415


def test_upload_limit_is_enforced(client, monkeypatch):
    monkeypatch.setattr("app.core.config.settings.max_upload_size_mb", 1)
    content = b"%PDF-" + (b"x" * (1024 * 1024 + 1))
    response = client.post("/api/v1/documents/extract", files={"file": ("large.pdf", content, "application/pdf")})
    assert response.status_code == 413


def test_image_pixel_limit_is_enforced(client, monkeypatch):
    image = Image.new("RGB", (20, 20), "white")
    output = BytesIO()
    image.save(output, format="PNG")
    monkeypatch.setattr("app.services.documents.MAX_IMAGE_PIXELS", 100)
    response = client.post("/api/v1/documents/extract", files={"file": ("scan.png", output.getvalue(), "image/png")})
    assert response.status_code == 413


def test_document_analysis_requires_explicit_consent(client):
    response = client.post("/api/v1/documents/analyze", json={"extraction_id": "d45c4a6d-8588-40e9-b9c0-760fb35adf23", "text": "This is a long enough fictional sample document text for analysis.", "consent": False, "language": "en"})
    assert response.status_code == 422
