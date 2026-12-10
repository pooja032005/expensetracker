
import numpy as np
import pandas as pd
import os

np.random.seed(42)

records = []

number_of_users = 120
months_per_user = 30

for user in range(number_of_users):

    # Each user has a different normal monthly spending level
    base_spending = np.random.randint(5000, 30000)

    monthly_expenses = []

    for month in range(months_per_user):

        # Small seasonal changes
        seasonal_factor = 1 + 0.12 * np.sin(2 * np.pi * month / 12)

        # Gradual increase or decrease in spending
        trend = 1 + (month * np.random.uniform(-0.002, 0.004))

        # Random variation
        noise = np.random.normal(1, 0.10)

        amount = base_spending * seasonal_factor * trend * noise
        amount = max(1000, amount)

        monthly_expenses.append(round(amount, 2))

    # Create ML rows using the previous three months
    for month in range(3, months_per_user):

        previous_1 = monthly_expenses[month - 1]
        previous_2 = monthly_expenses[month - 2]
        previous_3 = monthly_expenses[month - 3]

        average_3 = np.mean([
            previous_1,
            previous_2,
            previous_3
        ])

        trend_change = previous_1 - previous_3

        records.append({
            "month": (month % 12) + 1,
            "previous_month": previous_1,
            "previous_2_month": previous_2,
            "previous_3_month": previous_3,
            "average_3_months": average_3,
            "trend_change": trend_change,
            "next_month_expense": monthly_expenses[month]
        })


df = pd.DataFrame(records)

output_path = os.path.join(
    os.path.dirname(__file__),
    "dataset.csv"
)

df.to_csv(output_path, index=False)

print("Dataset generated successfully!")
print("Total records:", len(df))
print("\nFirst five records:")
print(df.head())

print("\nDataset saved at:", output_path)
