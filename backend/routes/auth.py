
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)
from werkzeug.security import generate_password_hash, check_password_hash
from pymongo.errors import DuplicateKeyError
from bson import ObjectId
from datetime import datetime, timezone

from database import get_db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({
            "message": "Name, email and password are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    db = get_db()

    # Store a password hash, never the original password.
    password_hash = generate_password_hash(password)

    user = {
        "name": name,
        "email": email,
        "password": password_hash,
        "created_at": datetime.now(timezone.utc)
    }

    try:
        result = db.users.insert_one(user)

        return jsonify({
            "status": "success",
            "message": "Registration successful",
            "user_id": str(result.inserted_id)
        }), 201

    except DuplicateKeyError:
        return jsonify({
            "message": "An account with this email already exists"
        }), 409


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    db = get_db()
    user = db.users.find_one({"email": email})

    if user is None or not check_password_hash(
        user["password"], password
    ):
        return jsonify({
            "message": "Invalid email or password"
        }), 401

    access_token = create_access_token(
        identity=str(user["_id"])
    )

    return jsonify({
        "status": "success",
        "message": "Login successful",
        "access_token": access_token,
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"]
        }
    }), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_profile():
    user_id = get_jwt_identity()

    db = get_db()
    user = db.users.find_one({
        "_id": ObjectId(user_id)
    })

    if user is None:
        return jsonify({
            "message": "User not found"
        }), 404

    return jsonify({
        "status": "success",
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"]
        }
    }), 200
