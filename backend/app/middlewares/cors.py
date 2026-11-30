from fastapi.middleware.cors import CORSMiddleware


def setup_cors(app):
    """Configure permissive CORS policy for frontend-backend communication."""
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
