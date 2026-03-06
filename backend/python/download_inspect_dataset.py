import kagglehub
import pandas as pd
import os

# Download latest version
path = kagglehub.dataset_download("ruchikakumbhar/placement-prediction-dataset")
print("Path to dataset files:", path)

# Find any CSV files to inspect what they contain
csv_files = []
for root, dirs, files in os.walk(path):
    for file in files:
        if file.endswith(".csv"):
            full_path = os.path.join(root, file)
            print(f"Found CSV: {full_path}")
            try:
                df = pd.read_csv(full_path)
                print(df.head())
                print(df.columns)
                csv_files.append((full_path, df))
            except Exception as e:
                print(f"Failed to read {file}: {e}")
