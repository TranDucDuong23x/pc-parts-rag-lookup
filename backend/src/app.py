import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRoute
import uvicorn

import database as db
from middleware.HeaderSecurity import SecurityHeader
from routes.router import router

load_dotenv(Path(__file__).resolve().parent / ".env")

cors_origins_env = os.getenv("CORS_ORIGINS", "")
allow_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()] or ["*"]


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SecurityHeader)
app.include_router(router)

db.init_db()

if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "5000"))
    uvicorn.run("app:app", host=host, port=port, reload=True)
