
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from datetime import timedelta
import os

from database import get_db
from routes.auth import auth_bp
from routes.expense import expense_bp
from routes.prediction import prediction_bp
from routes.budget import budget_bp
from routes.insights import insights_bp


load_dotenv()

# Create Flask application first
app = Flask(__name__)

# Application configuration
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)

# Enable CORS
frontend_url = os.getenv("FRONTEND_URL")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

if frontend_url:
    allowed_origins.append(frontend_url)

CORS(app, origins=allowed_origins)


# Initialize JWT
jwt = JWTManager(app)

# Register blueprints AFTER creating app
app.register_blueprint(auth_bp)
app.register_blueprint(expense_bp)
app.register_blueprint(prediction_bp)
app.register_blueprint(budget_bp)
app.register_blueprint(insights_bp)

@app.route("/")
def home():
    return jsonify({
        "message": "AI Expense Tracker Backend is Running!"
    })


@app.route("/api/health")
def health():
    try:
        database = get_db()
        database.command("ping")

        return jsonify({
            "status": "success",
            "backend": "Running",
            "database": "Connected"
        }), 200

    except Exception as e:
        return jsonify({
            "status": "error",
            "backend": "Running",
            "database": "Disconnected",
            "message": str(e)
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
