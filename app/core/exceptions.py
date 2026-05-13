from fastapi import HTTPException, status

credentials_exception = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Kimlik doğrulama başarısız",
    headers={"WWW-Authenticate": "Bearer"},
)

forbidden_exception = HTTPException(
    status_code=status.HTTP_403_FORBIDDEN,
    detail="Bu işlem için yetkiniz yok",
)

not_found_exception = lambda resource: HTTPException(
    status_code=status.HTTP_404_NOT_FOUND,
    detail=f"{resource} bulunamadı",
)
