from datetime import datetime, timedelta, timezone
from io import BytesIO
import uuid
import pymupdf as fitz
from PIL import Image, ImageOps
import pytesseract
from fastapi import HTTPException
from app.core.config import settings


DOCUMENT_SESSIONS: dict[str, dict] = {}
MAX_IMAGE_PIXELS = 35_000_000
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


def _cleanup_sessions() -> None:
    now = datetime.now(timezone.utc)
    for session_id, session in list(DOCUMENT_SESSIONS.items()):
        if session["expires_at"] < now:
            DOCUMENT_SESSIONS.pop(session_id, None)


def _ocr(image: Image.Image) -> tuple[str, str | None]:
    if settings.tesseract_cmd:
        pytesseract.pytesseract.tesseract_cmd = settings.tesseract_cmd
    try:
        text = pytesseract.image_to_string(ImageOps.autocontrast(image.convert("RGB")), lang=settings.ocr_languages)
        return text.strip(), None
    except (pytesseract.TesseractNotFoundError, pytesseract.TesseractError, RuntimeError):
        return "", "OCR is unavailable on this server. Install Tesseract and configured language data to process scanned pages."


def extract_document(filename: str, content_type: str, data: bytes) -> dict:
    _cleanup_sessions()
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(data) > settings.upload_limit_bytes:
        raise HTTPException(status_code=413, detail=f"Files must be {settings.max_upload_size_mb} MB or smaller.")
    lower_name = filename.lower()
    is_pdf = data.startswith(b"%PDF-") and lower_name.endswith(".pdf")
    is_png = data.startswith(b"\x89PNG\r\n\x1a\n") and lower_name.endswith(".png")
    is_jpeg = data.startswith(b"\xff\xd8\xff") and lower_name.endswith((".jpg", ".jpeg"))
    if not (is_pdf or is_png or is_jpeg):
        raise HTTPException(status_code=415, detail="Use a PDF, PNG, JPG or JPEG file with a matching file signature.")
    if content_type not in {"application/pdf", "image/png", "image/jpeg", "application/octet-stream"}:
        raise HTTPException(status_code=415, detail="The uploaded content type is not supported.")

    pages = []
    warnings = []
    ocr_used = False
    if is_pdf:
        try:
            document = fitz.open(stream=data, filetype="pdf")
        except Exception as exc:
            raise HTTPException(status_code=400, detail="The PDF could not be opened.") from exc
        if document.page_count > settings.max_pdf_pages:
            raise HTTPException(status_code=413, detail=f"PDFs are limited to {settings.max_pdf_pages} pages.")
        if document.is_encrypted:
            raise HTTPException(status_code=400, detail="Password-protected PDFs are not supported.")
        rendered_pixels = 0
        for index, page in enumerate(document):
            text = page.get_text("text").strip()
            method = "pdf-text"
            confidence_note = None
            if len(text) < 40:
                render_width = int(page.rect.width * 1.6)
                render_height = int(page.rect.height * 1.6)
                rendered_pixels += render_width * render_height
                if render_width <= 0 or render_height <= 0 or rendered_pixels > MAX_IMAGE_PIXELS:
                    document.close()
                    raise HTTPException(status_code=413, detail="The PDF scan exceeds the safe image-processing limit.")
                pixmap = page.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), alpha=False)
                image = Image.open(BytesIO(pixmap.tobytes("png")))
                text, warning = _ocr(image)
                method = "tesseract-ocr" if text else "ocr-unavailable"
                confidence_note = "OCR may contain errors; compare with the original page." if text else warning
                ocr_used = True
                if warning and warning not in warnings:
                    warnings.append(warning)
            pages.append({"page_number": index + 1, "text": text, "extraction_method": method, "confidence_note": confidence_note})
        document.close()
    else:
        try:
            image = Image.open(BytesIO(data))
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise HTTPException(status_code=413, detail="The image exceeds the safe image-processing limit.")
            image.verify()
            image = Image.open(BytesIO(data))
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail="The image could not be opened.") from exc
        text, warning = _ocr(image)
        if warning:
            warnings.append(warning)
        pages.append({"page_number": 1, "text": text, "extraction_method": "tesseract-ocr" if text else "ocr-unavailable", "confidence_note": "OCR may contain errors; compare with the original image." if text else warning})
        ocr_used = True

    extracted = "\n\n".join(f"[Page {page['page_number']}]\n{page['text']}" for page in pages)
    if len(extracted) > settings.max_extracted_chars:
        extracted = extracted[:settings.max_extracted_chars]
        warnings.append(f"Extracted text was limited to {settings.max_extracted_chars} characters.")
    if not extracted.strip() and not warnings:
        warnings.append("No readable text was extracted. Check the scan or install OCR language data.")
    session_id = str(uuid.uuid4())
    DOCUMENT_SESSIONS[session_id] = {
        "filename": filename[:240],
        "text": extracted,
        "expires_at": datetime.now(timezone.utc) + timedelta(seconds=settings.session_ttl_seconds)
    }
    return {
        "extraction_id": session_id,
        "filename": filename[:240],
        "page_count": len(pages),
        "pages": pages,
        "extracted_text": extracted,
        "ocr_used": ocr_used,
        "warnings": warnings,
        "expires_in_seconds": settings.session_ttl_seconds
    }


def validate_extraction(extraction_id: str, corrected_text: str) -> None:
    _cleanup_sessions()
    session = DOCUMENT_SESSIONS.get(extraction_id)
    if not session:
        raise HTTPException(status_code=404, detail="The temporary extraction expired or was deleted. Upload the document again.")
    if len(corrected_text) > settings.max_extracted_chars:
        raise HTTPException(status_code=413, detail="The reviewed text is too long.")


def delete_extraction(extraction_id: str | None) -> bool:
    if extraction_id:
        return DOCUMENT_SESSIONS.pop(extraction_id, None) is not None
    DOCUMENT_SESSIONS.clear()
    return True
