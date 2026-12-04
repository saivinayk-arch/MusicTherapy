from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from config import settings

# Create the SQLAlchemy engine connect to MySQL database
# Using echo=settings.DEBUG logs generated SQL queries if debug is True
engine = create_engine(
    settings.database_url,
    echo=settings.DEBUG,
    pool_pre_ping=True
)

# Create a configured "Session" class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create a Base class for our classes definitions
Base = declarative_base()

# Dependency to be used in FastAPI endpoints
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
