
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import date, datetime
from statistics import median
from database import get_db

insights_bp = Blueprint(
    "insights",
    __name__,
    url_prefix="/api/insights"
)


def parse_expense_date(value):
    """Convert supported expense date formats into a date object."""
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None

    return None


@insights_bp.route("/", methods=["GET"])
@jwt_required()
def get_insights():
    try:
        db = get_db()
        user_id = get_jwt_identity()

        # Fetch only the logged-in user's expenses.
        expenses = list(db.expenses.find({"user_id": user_id}))

        records = []

        for expense in expenses:
            expense_date = parse_expense_date(expense.get("date"))
            amount = float(expense.get("amount", 0) or 0)

            if expense_date and amount > 0:
                records.append({
                    "date": expense_date,
                    "amount": amount,
                    "category": expense.get("category", "Other"),
                    "title": (
                        expense.get("title")
                        or expense.get("description")
                        or expense.get("category")
                        or "Expense"
                    )
                })

        today = date.today()
        current_month = today.strftime("%Y-%m")

        if today.month == 1:
            previous_month = f"{today.year - 1}-12"
        else:
            previous_month = f"{today.year}-{today.month - 1:02d}"

        current_expenses = [
            item for item in records
            if item["date"].strftime("%Y-%m") == current_month
        ]

        previous_expenses = [
            item for item in records
            if item["date"].strftime("%Y-%m") == previous_month
        ]

        current_total = sum(item["amount"] for item in current_expenses)
        previous_total = sum(item["amount"] for item in previous_expenses)

        # Category-wise spending.
        category_totals = {}

        for item in records:
            category = item["category"]
            category_totals[category] = (
                category_totals.get(category, 0) + item["amount"]
            )

        total_spending = sum(category_totals.values())

        if category_totals:
            highest_category = max(
                category_totals,
                key=category_totals.get
            )
            highest_amount = category_totals[highest_category]
            highest_percentage = (
                highest_amount / total_spending * 100
                if total_spending else 0
            )
        else:
            highest_category = None
            highest_amount = 0
            highest_percentage = 0

        # Detect unusually large transactions using the IQR method.
        amounts = sorted(item["amount"] for item in records)
        unusual_expenses = []

        if len(amounts) >= 4:
            midpoint = len(amounts) // 2
            lower_half = amounts[:midpoint]
            upper_half = amounts[
                midpoint + (1 if len(amounts) % 2 else 0):
            ]

            q1 = median(lower_half)
            q3 = median(upper_half)
            iqr = q3 - q1
            threshold = q3 + (1.5 * iqr)

            unusual_expenses = [
                {
                    "title": item["title"],
                    "category": item["category"],
                    "amount": round(item["amount"], 2),
                    "date": item["date"].isoformat()
                }
                for item in records
                if item["amount"] > threshold
            ]

        # Month-over-month comparison.
        if previous_total > 0:
            change_percentage = (
                (current_total - previous_total)
                / previous_total
            ) * 100

            if current_total > previous_total:
                comparison_status = "increased"
            elif current_total < previous_total:
                comparison_status = "decreased"
            else:
                comparison_status = "unchanged"

        elif current_total > 0:
            change_percentage = None
            comparison_status = "new_spending"

        else:
            change_percentage = 0
            comparison_status = "no_spending"

        # Generate personalized saving suggestions.
        suggestions = []

        if not records:
            suggestions.append(
                "Add some expenses to receive personalized spending insights."
            )
        else:
            if highest_percentage >= 30:
                suggestions.append(
                    f"{highest_category} is your highest spending category, "
                    f"accounting for {highest_percentage:.1f}% of your "
                    "recorded spending. Review non-essential purchases in "
                    "this category."
                )

            if comparison_status == "increased":
                suggestions.append(
                    "Your spending has increased compared with the previous "
                    "calendar month. Review recent purchases and set a "
                    "realistic monthly limit."
                )
            elif comparison_status == "decreased":
                suggestions.append(
                    "Your spending has decreased compared with the previous "
                    "calendar month. Continue maintaining this progress."
                )
            elif comparison_status == "new_spending":
                suggestions.append(
                    "You have spending this month but no recorded expenses "
                    "in the previous calendar month, so a percentage "
                    "comparison is not available."
                )

            if unusual_expenses:
                suggestions.append(
                    "Review the unusually large transactions identified "
                    "below before making similar purchases."
                )
            else:
                suggestions.append(
                    "Track your expenses regularly to identify spending "
                    "patterns and opportunities to save."
                )

        return jsonify({
            "status": "success",
            "total_spending": round(total_spending, 2),
            "transaction_count": len(records),
            "highest_category": highest_category,
            "highest_category_amount": round(highest_amount, 2),
            "highest_category_percentage": round(highest_percentage, 2),
            "category_totals": {
                key: round(value, 2)
                for key, value in category_totals.items()
            },
            "monthly_comparison": {
                "current_month": current_month,
                "previous_month": previous_month,
                "current_total": round(current_total, 2),
                "previous_total": round(previous_total, 2),
                "change_percentage": (
                    round(change_percentage, 2)
                    if change_percentage is not None else None
                ),
                "status": comparison_status
            },
            "unusual_expenses": unusual_expenses,
            "suggestions": suggestions
        }), 200

    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500
