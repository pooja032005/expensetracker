
import pandas as pd
import joblib
import os

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score

# Load dataset
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "dataset.csv")
MODEL_DIR = os.path.join(BASE_DIR, "models")

os.makedirs(MODEL_DIR, exist_ok=True)

df = pd.read_csv(DATASET_PATH)

# Input features
features = [
    "month",
    "previous_month",
    "previous_2_month",
    "previous_3_month",
    "average_3_months",
    "trend_change"
]

X = df[features]
y = df["next_month_expense"]

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42
)

# Create Random Forest model
model = RandomForestRegressor(
    n_estimators=200,
    max_depth=12,
    min_samples_split=4,
    random_state=42
)

# Train model
print("Training expense prediction model...")

model.fit(X_train, y_train)

# Evaluate model
predictions = model.predict(X_test)

mae = mean_absolute_error(y_test, predictions)
r2 = r2_score(y_test, predictions)

print("\nModel Training Completed!")
print("--------------------------------")
print("Training records:", len(X_train))
print("Testing records:", len(X_test))
print("Mean Absolute Error:", round(mae, 2))
print("R2 Score:", round(r2, 4))

# Save trained model
model_path = os.path.join(
    MODEL_DIR,
    "expense_prediction_model.pkl"
)

joblib.dump(model, model_path)

print("\nModel saved successfully!")
print("Model location:", model_path)
