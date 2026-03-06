import joblib
import pandas as pd
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
model = joblib.load(os.path.join(BASE_DIR, "placement_model.pkl"))
scaler = joblib.load(os.path.join(BASE_DIR, "scaler.pkl"))
features = joblib.load(os.path.join(BASE_DIR, "feature_names.pkl"))

# Test Profile from image: 7.8 CGPA, 1 Exp, 2 Proj, 3 Cert, 89 Aptitude
test_data = {
    'CGPA': 7.8,
    'Experience': 1,
    'Projects': 2,
    'Workshops/Certifications': 3,
    'AptitudeTestScore': 89
}

df = pd.DataFrame([test_data], columns=features)
scaled = scaler.transform(df)
probs = model.predict_proba(scaled)[0]

print(f"Features: {features}")
print(f"Probabilities: Not Placed: {probs[0]:.4f}, Placed: {probs[1]:.4f}")
print(f"Final Score: {probs[1]*100:.2f}%")
