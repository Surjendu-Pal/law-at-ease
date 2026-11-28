from app.core.database import Base, engine, SessionLocal
import app.models  # noqa: F401
from app.data.seed import seed_database


def main():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    print("Verified public resource seed data is ready.")


if __name__ == "__main__":
    main()
