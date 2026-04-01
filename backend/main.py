# Fix for Windows async event loop issues - MUST BE IMPORTED FIRST

import asyncio
import sys
from fastapi import FastAPI, status, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from core.config import settings
from core.limiter import limiter
from core.logger import logger
from routers.v1 import auth_router, events_router, bookings_router, admin_router, ws_router


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.APP_VERSION,
    description=settings.APP_DESCRIPTION,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5177", "http://localhost:5173", "http://127.0.0.1:5177", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Rate Limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Health Check
@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "healthy", "project": settings.PROJECT_NAME}

# Global Error Handler for Development
@app.middleware("http")
async def log_errors(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as e:
        logger.error(f"=== UNHANDLED ERROR ===", exc_info=True)
        logger.error(f"Method: {request.method}")
        logger.error(f"URL: {request.url}")
        logger.error(f"Headers: {dict(request.headers)}")
        try:
            logger.error(f"Body: {await request.json()}")
        except:
            logger.error(f"Body: Could not parse JSON")
        logger.error(f"Error: {str(e)}")
        logger.error(f"=== END UNHANDLED ERROR ===")
        return JSONResponse(
            status_code=500,
            content={"detail": f"Internal server error: {str(e)}", "error_type": type(e).__name__}
        )

# CORS preflight handler
@app.options("/{path:path}")
async def preflight_handler():
    return {"status": "ok"}

# Include Routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(events_router, prefix=settings.API_V1_STR)
app.include_router(bookings_router, prefix=settings.API_V1_STR)
app.include_router(admin_router, prefix=settings.API_V1_STR)
app.include_router(ws_router, prefix=settings.API_V1_STR)


if __name__ == "__main__":
    import uvicorn
    logger.info(f"Starting {settings.PROJECT_NAME} on {settings.SERVER_HOST}:{settings.SERVER_PORT}")
    uvicorn.run(
        "main:app",
        host=settings.SERVER_HOST,
        port=settings.SERVER_PORT,
        reload=settings.IS_DEV,
    )
