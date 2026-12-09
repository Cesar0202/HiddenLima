from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse


class AppException(HTTPException):
    def __init__(self, status_code: int, detail: str, code: str = "error"):
        super().__init__(status_code=status_code, detail=detail)
        self.code = code


async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.detail}},
    )


def not_found(detail: str = "Resource not found") -> AppException:
    return AppException(status_code=status.HTTP_404_NOT_FOUND, detail=detail, code="not_found")


def forbidden(detail: str = "Insufficient permissions") -> AppException:
    return AppException(status_code=status.HTTP_403_FORBIDDEN, detail=detail, code="forbidden")


def unauthorized(detail: str = "Invalid or expired credentials") -> AppException:
    return AppException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail, code="unauthorized")


def bad_request(detail: str = "Invalid request") -> AppException:
    return AppException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail, code="bad_request")
