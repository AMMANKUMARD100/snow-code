"""KavachUPI FastAPI Application Entrypoint (Module 1: User Identity & Security Profile)."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, engine
from app.routers import alerts_recovery, auth, behaviour, profile, recipients, security, threats, transactions, tx_security

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables if they do not exist (PostgreSQL or SQLite dev)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="KavachUPI API",
    description="Module 1: User Identity & Security Profile (reusable foundation for Modules 2-5).",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(recipients.router)
app.include_router(security.router)
app.include_router(transactions.router)
app.include_router(behaviour.router)
app.include_router(tx_security.router)
app.include_router(threats.router)
app.include_router(alerts_recovery.router)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "kavachupi-module-1"}
