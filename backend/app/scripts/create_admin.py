import argparse
from getpass import getpass
from sqlalchemy import select, func
from app.core.database import Base, engine, SessionLocal
import app.models  # noqa: F401
from app.models import AdminUser
from app.services.security import hash_password


def main():
    parser = argparse.ArgumentParser(description="Create an administrator account. Passwords are never passed as command-line arguments.")
    parser.add_argument("--email", required=True)
    args = parser.parse_args()
    password = getpass("New administrator password (minimum 14 characters): ")
    confirm = getpass("Repeat password: ")
    if password != confirm:
        raise SystemExit("Passwords do not match.")
    if len(password) < 14:
        raise SystemExit("Use a password with at least 14 characters.")
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        existing = db.scalar(select(AdminUser).where(func.lower(AdminUser.email) == args.email.lower()))
        if existing:
            raise SystemExit("An administrator with that email already exists.")
        db.add(AdminUser(email=args.email.lower(), password_hash=hash_password(password), role="admin", is_active=True))
        db.commit()
    print("Administrator account created.")


if __name__ == "__main__":
    main()
