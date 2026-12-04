from app.database import SessionLocal
from app.models import User
from app.enums import Role
from app.security import hash_password
from sqlalchemy import select


def seed_users():
    users = [
        {
            "name": "Alex Morgan",
            "email": "requester1@example.com",
            "password": "DemoRequester1!",
            "role": Role.REQUESTER
        },
        {
            "name": "Jordan Lee",
            "email": "requester2@example.com",
            "password": "DemoRequester2!",
            "role": Role.REQUESTER
        },
        {
            "name": "Taylor Smith",
            "email": "agent@example.com",
            "password": "DemoAgent1!",
            "role": Role.AGENT
        }
    ]

    with SessionLocal() as db:
        try:
            for user_data in users:
                existing_user = db.scalar(
                    select(User).where(
                        User.email == user_data["email"]
                    )
                )

                if existing_user:
                    print(f"Already exists: {user_data['email']}")
                    continue

                user = User(
                    name=user_data["name"],
                    email=user_data["email"],
                    password_hash=hash_password(user_data["password"]),
                    role=user_data["role"]
                )

                db.add(user)
                print(f"Preparing user: {user_data['email']}")

            db.commit()
            print("User seeding completed successfully.")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    seed_users()