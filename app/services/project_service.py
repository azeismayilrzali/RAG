import shutil
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate
from app.core.exceptions import not_found_exception, forbidden_exception


async def create_project(data: ProjectCreate, user_id: int, db: AsyncSession) -> Project:
    project = Project(user_id=user_id, **data.model_dump())
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return project


async def get_user_projects(user_id: int, db: AsyncSession) -> list[Project]:
    result = await db.execute(select(Project).where(Project.user_id == user_id).order_by(Project.created_at.desc()))
    return list(result.scalars().all())


async def get_project(project_id: int, user_id: int, db: AsyncSession) -> Project:
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise not_found_exception("Proje")
    if project.user_id != user_id:
        raise forbidden_exception
    return project


async def update_project(project_id: int, data: ProjectUpdate, user_id: int, db: AsyncSession) -> Project:
    project = await get_project(project_id, user_id, db)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(project, field, value)
    await db.commit()
    await db.refresh(project)
    return project


async def delete_project(project_id: int, user_id: int, db: AsyncSession) -> None:
    project = await get_project(project_id, user_id, db)

    # ChromaDB koleksiyonunu sil
    try:
        import chromadb
        client = chromadb.PersistentClient(path=settings.chroma_dir)
        collection_name = f"project_{project_id}"
        try:
            client.delete_collection(collection_name)
        except Exception:
            pass
    except Exception:
        pass

    # Yüklenen dosyaları sil
    project_storage = Path(settings.upload_dir) / str(project_id)
    if project_storage.exists():
        shutil.rmtree(project_storage)

    await db.delete(project)
    await db.commit()
