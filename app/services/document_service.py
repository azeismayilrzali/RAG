import os
import shutil
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

import chromadb
from langchain_openai import OpenAIEmbeddings
from langchain_chroma import Chroma
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document as LCDocument

from app.config import settings
from app.models.document import Document
from app.core.exceptions import not_found_exception, forbidden_exception
from app.services.project_service import get_project

ALLOWED_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
}
ALLOWED_EXTENSIONS = {".pdf", ".docx"}

splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)


def _get_embeddings() -> OpenAIEmbeddings:
    return OpenAIEmbeddings(
        model=settings.embedding_model,
        openai_api_key=settings.openai_api_key,
    )


def _get_chroma_collection(project_id: int) -> Chroma:
    return Chroma(
        collection_name=f"project_{project_id}",
        embedding_function=_get_embeddings(),
        persist_directory=settings.chroma_dir,
    )


def _extract_text(file_path: Path, file_type: str) -> str:
    if file_type == "pdf":
        from pypdf import PdfReader
        reader = PdfReader(str(file_path))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    elif file_type == "docx":
        from docx import Document as DocxDocument
        doc = DocxDocument(str(file_path))
        return "\n".join(para.text for para in doc.paragraphs)
    raise ValueError(f"Desteklenmeyen dosya tipi: {file_type}")


async def upload_document(
    project_id: int,
    user_id: int,
    file: UploadFile,
    db: AsyncSession,
) -> Document:
    await get_project(project_id, user_id, db)

    # Dosya boyutu kontrolü
    file.file.seek(0, 2)
    size_mb = file.file.tell() / (1024 * 1024)
    file.file.seek(0)
    if size_mb > settings.max_upload_size_mb:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Dosya boyutu {settings.max_upload_size_mb}MB'ı geçemez",
        )

    # Uzantı / MIME kontrolü
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Sadece PDF ve DOCX destekleniyor")
    file_type = ext.lstrip(".")

    # Dosyayı kaydet
    dest_dir = Path(settings.upload_dir) / str(project_id)
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / (file.filename or "upload")
    with open(dest_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # Metin çıkar + chunk
    raw_text = _extract_text(dest_path, file_type)
    if not raw_text.strip():
        dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Dosyadan metin çıkarılamadı")

    chunks = splitter.split_text(raw_text)

    # DB'ye kaydet (chunk_count bilmek için önce)
    doc_record = Document(
        project_id=project_id,
        filename=file.filename or "upload",
        stored_path=str(dest_path),
        file_type=file_type,
        chunk_count=len(chunks),
    )
    db.add(doc_record)
    await db.commit()
    await db.refresh(doc_record)

    # ChromaDB'ye yükle
    lc_docs = [
        LCDocument(
            page_content=chunk,
            metadata={
                "document_id": doc_record.id,
                "filename": file.filename or "",
                "chunk_index": i,
            },
        )
        for i, chunk in enumerate(chunks)
    ]
    vector_store = _get_chroma_collection(project_id)
    vector_store.add_documents(lc_docs)

    return doc_record


async def get_documents(project_id: int, user_id: int, db: AsyncSession) -> list[Document]:
    await get_project(project_id, user_id, db)
    result = await db.execute(
        select(Document).where(Document.project_id == project_id).order_by(Document.created_at.desc())
    )
    return list(result.scalars().all())


async def delete_document(project_id: int, document_id: int, user_id: int, db: AsyncSession) -> None:
    await get_project(project_id, user_id, db)

    result = await db.execute(select(Document).where(Document.id == document_id, Document.project_id == project_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise not_found_exception("Döküman")

    # ChromaDB'den chunk'ları sil
    try:
        vector_store = _get_chroma_collection(project_id)
        collection = vector_store._collection
        results = collection.get(where={"document_id": document_id})
        if results["ids"]:
            collection.delete(ids=results["ids"])
    except Exception:
        pass

    # Dosyayı sil
    Path(doc.stored_path).unlink(missing_ok=True)

    await db.delete(doc)
    await db.commit()
