
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime
from pymongo import ReturnDocument
from bson import ObjectId
import re

from database import get_db

budget_bp = Blueprint("budget", __name__, url_prefix="/api/budgets")

ALLOWED_CATEGORIES = [
    "Food",
    "Transport",
    "Shopping",
    "Education",
    "Entertainment",
    "Health",
    "Bills",
    "Travel",
    "Other"
]


def valid_month(month):
    return bool(
        isinstance(month, str)
        and re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", month)
    )


@budget_bp.route("", methods=["GET"])
@jwt_required()
def get_budgets():
    try:
        user_id = str(get_jwt_identity())
        month = request.args.get("month")

        if not valid_month(month):
            return jsonify({
                "message": "Please provide a valid month in YYYY-MM format."
            }), 400

        db = get_db()

        # Fetch this user's expenses for the selected month.
        expenses = list(db.expenses.find({
            "user_id": user_id,
            "date": {"$regex": f"^{month}"}
        }))

        overall_spending = sum(
            float(expense.get("amount", 0))
            for expense in expenses
        )

        category_spending = {}

        for expense in expenses:
            category = expense.get("category", "Other")
            category_spending[category] = (
                category_spending.get(category, 0)
                + float(expense.get("amount", 0))
            )

        budgets = list(db.budgets.find({
            "user_id": user_id,
            "month": month
        }))

        results = []

        for budget in budgets:
            category = budget["category"]

            if category == "Overall":
                spent = overall_spending
            else:
                spent = category_spending.get(category, 0)

            limit = float(budget["amount"])
            remaining = limit - spent
            percentage = (spent / limit * 100) if limit > 0 else 0

            if percentage >= 100:
                status = "exceeded"
            elif percentage >= 80:
                status = "warning"
            else:
                status = "normal"

            results.append({
                "id": str(budget["_id"]),
                "month": month,
                "category": category,
                "budget_amount": limit,
                "spent": round(spent, 2),
                "remaining": round(remaining, 2),
                "percentage_used": round(percentage, 2),
                "status": status
            })

        return jsonify({
            "status": "success",
            "month": month,
            "overall_spending": round(overall_spending, 2),
            "budgets": results
        }), 200

    except Exception as e:
        return jsonify({
            "message": "Unable to retrieve budgets.",
            "error": str(e)
        }), 500


@budget_bp.route("", methods=["POST"])
@jwt_required()
def save_budget():
    try:
        user_id = str(get_jwt_identity())
        data = request.get_json() or {}

        month = data.get("month")
        category = data.get("category")
        amount = data.get("amount")

        if not valid_month(month):
            return jsonify({
                "message": "Month must be in YYYY-MM format."
            }), 400

        if category != "Overall" and category not in ALLOWED_CATEGORIES:
            return jsonify({
                "message": "Please select a valid budget category."
            }), 400

        try:
            amount = float(amount)
        except (TypeError, ValueError):
            return jsonify({
                "message": "Please enter a valid budget amount."
            }), 400

        if amount <= 0:
            return jsonify({
                "message": "Budget amount must be greater than zero."
            }), 400

        db = get_db()

        # One budget per user, month and category.
        db.budgets.create_index(
            [
                ("user_id", 1),
                ("month", 1),
                ("category", 1)
            ],
            unique=True
        )

        db.budgets.update_one(
            {
                "user_id": user_id,
                "month": month,
                "category": category
            },
            {
                "$set": {
                    "amount": amount,
                    "updated_at": datetime.utcnow()
                },
                "$setOnInsert": {
                    "user_id": user_id,
                    "month": month,
                    "category": category,
                    "created_at": datetime.utcnow()
                }
            },
            upsert=True
        )

        return jsonify({
            "status": "success",
            "message": "Budget saved successfully."
        }), 200

    except Exception as e:
        return jsonify({
            "message": "Unable to save budget.",
            "error": str(e)
        }), 500


@budget_bp.route("/<budget_id>", methods=["DELETE"])
@jwt_required()
def delete_budget(budget_id):
    try:
        user_id = str(get_jwt_identity())

        if not ObjectId.is_valid(budget_id):
            return jsonify({
                "message": "Invalid budget ID."
            }), 400

        db = get_db()

        result = db.budgets.delete_one({
            "_id": ObjectId(budget_id),
            "user_id": user_id
        })

        if result.deleted_count == 0:
            return jsonify({
                "message": "Budget not found."
            }), 404

        return jsonify({
            "status": "success",
            "message": "Budget deleted successfully."
        }), 200

    except Exception as e:
        return jsonify({
            "message": "Unable to delete budget.",
            "error": str(e)
        }), 500
