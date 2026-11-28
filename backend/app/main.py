from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import CORS_ORIGINS
from app.services.errors import ConflictError, InvalidOrderError, NotFoundError


def create_app() -> FastAPI:
    application = FastAPI(title="Ritmo — API", version="1.0.0")

    async def domain_error(request, exc):
        code = (
            404
            if isinstance(exc, NotFoundError)
            else 422
            if isinstance(exc, InvalidOrderError)
            else 409
        )
        return JSONResponse(status_code=code, content={"detail": str(exc)})

    for error_type in (NotFoundError, ConflictError, InvalidOrderError):
        application.add_exception_handler(error_type, domain_error)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type"],
    )
    application.include_router(api_router)
    return application


app = create_app()
