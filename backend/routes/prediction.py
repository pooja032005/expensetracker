
import os
import sys
from datetime import datetime

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from database import get_db

# Locate machine_learning folder
PROJECT_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

ML_FOLDER = os.path.join(PROJECT_ROOT, "machine_learning")
sys.path.insert(0, ML_FOLDER)

from predict import predict_next_month

prediction_bp = Blueprint("prediction", __name__)


@prediction_bp.route("/api/expenses/predict", methods=["GET"])
@jwt_required()
def predict_expense():

    try:
        user_id = get_jwt_identity()
        db = get_db()

        # Get logged-in user's expenses
        expenses = list(
            db.expenses.find(
                {"user_id": user_id},
                {"amount": 1, "date": 1, "_id": 0}
            )
        )

        if not expenses:
            return jsonify({
                "status": "error",
                "message": "Add expenses before requesting a prediction."
            }), 400

        # Calculate monthly totals
        monthly_totals = {}

        for expense in expenses:

            date_value = expense.get("date")

            if not date_value:
                continue

            if isinstance(date_value, datetime):
                expense_date = date_value
            else:
                expense_date = datetime.strptime(
                    str(date_value)[:10], "%Y-%m-%d"
                )

            month_key = expense_date.year * 12 + expense_date.month

            monthly_totals[month_key] = (
                monthly_totals.get(month_key, 0)
                + float(expense.get("amount", 0))
            )

        # Check three different months
        if len(monthly_totals) < 3:
            return jsonify({
                "status": "error",
                "message": (
                    "At least three different months of expense "
                    "history are required for prediction."
                ),
                "months_available": len(monthly_totals)
            }), 400

        # Latest three consecutive calendar months
        latest_key = max(monthly_totals.keys())

        history = [
            monthly_totals.get(latest_key - 2, 0),
            monthly_totals.get(latest_key - 1, 0),
            monthly_totals.get(latest_key, 0)
        ]

        # Prepare month labels
        history_months = []

        for offset, amount in enumerate(history):

            key = latest_key - 2 + offset

            year = (key - 1) // 12
            month = ((key - 1) % 12) + 1

            month_label = datetime(
                year, month, 1
            ).strftime("%b %Y")

            history_months.append({
                "label": month_label,
                "amount": amount
            })

        # Calculate next month
        next_key = latest_key + 1

        next_month = ((next_key - 1) % 12) + 1
        predicted_year = (next_key - 1) // 12

        predicted_month_label = datetime(
            predicted_year,
            next_month,
            1
        ).strftime("%B %Y")

        # Generate ML prediction
        predicted_amount = predict_next_month(
            history,
            next_month
        )

        # Successful response
        return jsonify({
            "status": "success",
            "history": history,
            "history_months": history_months,
            "predicted_month": next_month,
            "predicted_month_label": predicted_month_label,
            "predicted_expense": predicted_amount,
            "currency": "INR",
            "prediction_type": "synthetic_model_estimate",
            "message": (
                "This estimate uses a model trained on demonstration "
                "data, not exclusively on your personal spending history."
            )
        }), 200

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500
