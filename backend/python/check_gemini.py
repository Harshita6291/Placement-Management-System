import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"), override=True)
key = os.getenv("GEMINI_API_KEY")

def check():
    genai.configure(api_key=key)
    try:
        # Try gemini-pro as a fallback
        model = genai.GenerativeModel('gemini-pro')
        response = model.generate_content("Say 'Gemini is Active'")
        print(f"SUCCESS: {response.text.strip()}")
    except Exception as e:
        print(f"FAIL: {str(e)}")

if __name__ == "__main__":
    check()
