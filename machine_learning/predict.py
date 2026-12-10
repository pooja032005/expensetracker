import pandas as pd
import joblib
import os
import numpy as np

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "expense_prediction_model.pkl"
)

# Load trained model
model = joblib.load(MODEL_PATH)


def predict_next_month(history, next_month):
    """
    history must contain exactly three monthly totals,
    ordered from oldest to most recent.
    """

    if len(history) != 3:
        raise ValueError(
            "Please provide exactly three months of expense history."
        )

    if any(float(value) < 0 for value in history):
        raise ValueError("Expense amounts cannot be negative.")

    previous_1 = float(history[-1])
    previous_2 = float(history[-2])
    previous_3 = float(history[-3])

    average_3 = np.mean(history)
    trend_change = previous_1 - previous_3

    input_data = pd.DataFrame([{
        "month": next_month,
        "previous_month": previous_1,
        "previous_2_month": previous_2,
        "previous_3_month": previous_3,
        "average_3_months": average_3,
        "trend_change": trend_change
    }])

    prediction = model.predict(input_data)[0]
    return round(max(0, float(prediction)), 2)


# Example prediction
if __name__ == "__main__":

    # Example: October, November and December expenses
    history = [12000, 14500, 16000]

    # Predict January (month number 1)
    predicted_expense = predict_next_month(
        history,
        next_month=1
    )

    print("\nAI EXPENSE PREDICTION")
    print("-------------------------")

    print("Previous 3 months:")
    print("October  : ₹12,000")
    print("November : ₹14,500")
    print("December : ₹16,000")

    print("\nPredicted January expense:")
    print("₹", predicted_expense)
