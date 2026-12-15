from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import Settings, get_settings
from .detector import create_detector
from .routers import analyze, inspections, users


def create_app(settings: Settings | None = None, store=None, detector=...) -> FastAPI:
    s = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if store is not None:
            app.state.store = store
        elif s.store == "memory":
            from .store import MemoryStore
            app.state.store = MemoryStore()
        else:
            from .firebase import FirebaseStore
            app.state.store = FirebaseStore(s)
        app.state.detector = create_detector(s) if detector is ... else detector
        yield

    app = FastAPI(title="404 Found - 스마트폰 외관 검수 API", version="0.1.0", lifespan=lifespan)
    app.dependency_overrides[get_settings] = lambda: s
    app.add_middleware(CORSMiddleware, allow_origins=s.cors_list, allow_methods=["*"], allow_headers=["*"])

    @app.exception_handler(StarletteHTTPException)
    async def http_exc(_: Request, exc: StarletteHTTPException):
        d = exc.detail if isinstance(exc.detail, dict) else {"code": "HTTP_ERROR", "message": str(exc.detail)}
        return JSONResponse({"error": d}, status_code=exc.status_code)

    @app.exception_handler(RequestValidationError)
    async def val_exc(_: Request, exc: RequestValidationError):
        return JSONResponse({"error": {"code": "VALIDATION_ERROR", "message": "요청 형식이 올바르지 않아요.",
                                       "errors": exc.errors(include_url=False, include_context=False, include_input=False)}},
                            status_code=422)

    @app.get("/health", tags=["system"])
    def health(request: Request):
        d = request.app.state.detector
        return {"status": "ok", "modelLoaded": d is not None, "modelVersion": getattr(d, "version", None)}

    for r in (analyze.router, inspections.router, users.router):
        app.include_router(r)
    return app

