import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

client = None
db = None

def connect_db():
    global client, db

    mongo_uri = os.getenv("MONGO_URI")
    database_name = os.getenv("DATABASE_NAME")

    client = MongoClient(
        mongo_uri,
        serverSelectionTimeoutMS=5000
    )

    client.admin.command("ping")

    db = client[database_name]
    db.users.create_index("email", unique=True)

    print("MongoDB connected successfully!")

    return db


def get_db():
    global db

    if db is None:
        return connect_db()

    return db