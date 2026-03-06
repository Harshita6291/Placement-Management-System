"""
Placement Prediction Module v5.0
Strictly ML-based prediction with no hardcoded logic.
"""

import os
import joblib
import pandas as pd
import numpy as np

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "placement_model.pkl")
SCALER_PATH = os.path.join(BASE_DIR, "scaler.pkl")
FEATURE_NAMES_PATH = os.path.join(BASE_DIR, "feature_names.pkl")

# Cache
_model = None
_scaler = None
_features = None

def load_objects():
    global _model, _scaler, _features
    if _model is not None:
        return _model, _scaler, _features
    
    try:
        if not os.path.exists(MODEL_PATH):
            return None, None, None
        
        _model = joblib.load(MODEL_PATH)
        _scaler = joblib.load(SCALER_PATH)
        _features = joblib.load(FEATURE_NAMES_PATH)
        return _model, _scaler, _features
    except Exception as e:
        print(f"[res12] Load Error: {e}")
        return None, None, None

def predict_placement_probability(data_dict: dict) -> float:
    model, scaler, features = load_objects()
    if model is None:
        return None
    
    try:
        # Standardize features
        # Mapping frontend names to model names
        mapped = {
            'CGPA': float(data_dict.get('CGPA', 7.5)),
            'Experience': float(data_dict.get('Experience', data_dict.get('Internships', 1))),
            'Projects': float(data_dict.get('Projects', 2)),
            'Workshops/Certifications': float(data_dict.get('Workshops', 1)),
            'AptitudeTestScore': float(data_dict.get('AptitudeTestScore', 75))
        }
        
        # Create DataFrame with correct column order
        df = pd.DataFrame([mapped], columns=features)
        
        # Scale
        scaled_x = scaler.transform(df)
        
        # Predict
        prob = model.predict_proba(scaled_x)[0][1]
        
        # Return as percentage
        return round(float(prob * 100), 2)
        
    except Exception as e:
        print(f"[res12] Prediction Error: {e}")
        import traceback
        traceback.print_exc()
        return None

def trigger_retraining():
    return True, "Use train_placement_model.py for local training."
