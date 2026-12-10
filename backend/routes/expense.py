
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from bson import ObjectId
from datetime import datetime, timezone

from database import get_db

expense_bp = Blueprint(
    "expenses",
    __name__,
    url_prefix="/api/expenses"
)


def get_current_user_id():
    return get_jwt_identity()


def valid_expense_id(expense_id):
    return ObjectId.is_valid(expense_id)


# ADD EXPENSE
@expense_bp.route("", methods=["POST"])
@jwt_required()
def add_expense():
    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    category = data.get("category", "").strip()
    amount = data.get("amount")
    description = data.get("description", "").strip()
    expense_date = data.get("date", "")

    if not title or not category or amount is None:
        return jsonify({
            "message": "Title, category and amount are required"
        }), 400

    try:
        amount = float(amount)
        if amount <= 0:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({
            "message": "Amount must be a number greater than zero"
        }), 400

    if not expense_date:
        expense_date = datetime.now(timezone.utc).date().isoformat()

    try:
        datetime.strptime(expense_date, "%Y-%m-%d")
    except ValueError:
        return jsonify({
            "message": "Date must use YYYY-MM-DD format"
        }), 400

    expense = {
        "user_id": get_current_user_id(),
        "title": title,
        "category": category,
        "amount": amount,
        "description": description,
        "date": expense_date,
        "created_at": datetime.now(timezone.utc)
    }

    db = get_db()
    result = db.expenses.insert_one(expense)

    return jsonify({
        "status": "success",
        "message": "Expense added successfully",
        "expense_id": str(result.inserted_id)
    }), 201


# VIEW ALL EXPENSES OF LOGGED-IN USER
@expense_bp.route("", methods=["GET"])
@jwt_required()
def get_expenses():
    user_id = get_current_user_id()

    db = get_db()

    expenses = list(
        db.expenses.find({"user_id": user_id})
        .sort("date", -1)
    )

    for expense in expenses:
        expense["_id"] = str(expense["_id"])

    return jsonify({
        "status": "success",
        "count": len(expenses),
        "expenses": expenses
    }), 200


# EDIT AN EXPENSE
@expense_bp.route("/<expense_id>", methods=["PUT"])
@jwt_required()
def update_expense(expense_id):
    if not valid_expense_id(expense_id):
        return jsonify({"message": "Invalid expense ID"}), 400

    data = request.get_json(silent=True) or {}

    allowed_fields = ["title", "category", "amount", "description", "date"]
    updates = {}

    for field in allowed_fields:
        if field in data:
            updates[field] = data[field]

    if not updates:
        return jsonify({"message": "No fields provided to update"}), 400

    if "title" in updates:
        if not isinstance(updates["title"], str) or not updates["title"].strip():
            return jsonify({"message": "Title cannot be empty"}), 400
        updates["title"] = updates["title"].strip()

    if "category" in updates:
        if not isinstance(updates["category"], str) or not updates["category"].strip():
            return jsonify({"message": "Category cannot be empty"}), 400
        updates["category"] = updates["category"].strip()

    if "amount" in updates:
        try:
            updates["amount"] = float(updates["amount"])
            if updates["amount"] <= 0:
                raise ValueError
        except (ValueError, TypeError):
            return jsonify({"message": "Amount must be greater than zero"}), 400

    if "description" in updates:
        if not isinstance(updates["description"], str):
            return jsonify({"message": "Description must be text"}), 400
        updates["description"] = updates["description"].strip()

    if "date" in updates:
        try:
            datetime.strptime(updates["date"], "%Y-%m-%d")
        except (ValueError, TypeError):
            return jsonify({"message": "Date must use YYYY-MM-DD format"}), 400

    db = get_db()

    result = db.expenses.update_one(
        {
            "_id": ObjectId(expense_id),
            "user_id": get_current_user_id()
        },
        {"$set": updates}
    )

    if result.matched_count == 0:
        return jsonify({
            "message": "Expense not found"
        }), 404

    return jsonify({
        "status": "success",
        "message": "Expense updated successfully"
    }), 200


# DELETE AN EXPENSE
@expense_bp.route("/<expense_id>", methods=["DELETE"])
@jwt_required()
def delete_expense(expense_id):
    if not valid_expense_id(expense_id):
        return jsonify({"message": "Invalid expense ID"}), 400

    db = get_db()

    result = db.expenses.delete_one({
        "_id": ObjectId(expense_id),
        "user_id": get_current_user_id()
    })

    if result.deleted_count == 0:
        return jsonify({
            "message": "Expense not found"
        }), 404

    return jsonify({
        "status": "success",
        "message": "Expense deleted successfully"
    }), 200


# EXPENSE SUMMARY
@expense_bp.route("/summary", methods=["GET"])
@jwt_required()
def expense_summary():
    user_id = get_current_user_id()
    db = get_db()

    expenses = list(db.expenses.find({"user_id": user_id}))

    total = sum(item["amount"] for item in expenses)

    category_totals = {}

    for item in expenses:
        category = item["category"]
        category_totals[category] = (
            category_totals.get(category, 0) + item["amount"]
        )

    return jsonify({
        "status": "success",
        "total_expenses": round(total, 2),
        "expense_count": len(expenses),
        "category_totals": {
            category: round(amount, 2)
            for category, amount in category_totals.items()
        }
    }), 200
