"""
PDF extraction and MongoDB serialization utilities.
"""

import io

# ---------------------------------------
# SAFE OPTIONAL IMPORTS
# ---------------------------------------

try:
    import pdfplumber  # type: ignore
except ImportError:
    pdfplumber = None

try:
    from bson.objectid import ObjectId  # type: ignore
except ImportError:
    ObjectId = None  # type: ignore


# ---------------------------------------
# PDF TEXT EXTRACTION
# ---------------------------------------

def extract_text_from_pdf(pdf_bytes):
    """
    Safely extracts text from a PDF byte buffer.
    Returns empty string if pdfplumber is unavailable.
    """
    if not pdf_bytes or pdfplumber is None:
        return ""

    # Use a local reference to aid static analysis and ensure consistency
    plumber = pdfplumber
    if plumber is None:
        return ""

    text_parts = []
    try:
        # Check if the object actually has the 'open' method
        if not hasattr(plumber, "open"):
            return ""

        # Open the PDF using the context manager
        with plumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                extracted_text = ""
                
                # Strategy 1: Smart Column Detection (Vertical Gap)
                try:
                    width = page.width
                    height = page.height
                    words = page.extract_words()
                    words.sort(key=lambda w: w['x0'])
                    
                    center_start = width * 0.35
                    center_end = width * 0.65
                    occupied_x = set()
                    
                    # Fill occupied x-ranges
                    for w in words:
                        for i in range(int(w['x0']), int(w['x1']) + 1):
                            occupied_x.add(i)
                            
                    # Find max gap in center
                    max_gap = 0
                    best_gap_start = 0
                    current_gap = 0
                    
                    for x in range(int(center_start), int(center_end)):
                        if x not in occupied_x:
                            current_gap += 1
                        else:
                            if current_gap > max_gap:
                                max_gap = current_gap
                                best_gap_start = x - current_gap
                            current_gap = 0
                            
                    if current_gap > max_gap:
                        max_gap = current_gap
                        best_gap_start = int(center_end) - current_gap

                    # Lower threshold to 5pt
                    if max_gap > 5:
                        split_x = best_gap_start + (max_gap / 2)
                        left = page.crop((0, 0, split_x, height)).extract_text() or ""
                        right = page.crop((split_x, 0, width, height)).extract_text() or ""
                        extracted_text = left + "\n" + right
                    else:
                        extracted_text = page.extract_text() or ""
                        
                        # Strategy 2: Heuristic Fallback for Merged Headers
                        # This handles cases where "Projects" and "Certifications" appear on the same line
                        # like "PROJECTS                CERTIFICATIONS"
                        lines = extracted_text.split('\n')
                        keywords_left = ["experience", "projects", "education"]
                        keywords_right = ["skills", "certifications", "achievements", "interests", "languages"]
                        
                        suspect_merge = False
                        
                        # Check the first 25 lines for header candidates
                        for line in lines[:25]: 
                            lower = line.lower().strip()
                            if not lower:
                                continue
                                
                            # Check if line has (Left Keyword) ... (Right Keyword)
                            # We don't enforce length > 50 anymore, as PDF text extraction 
                            # sometimes collapses spaces.
                            found_left = any(k in lower for k in keywords_left)
                            found_right = any(k in lower for k in keywords_right)
                            
                            # If both are present, and it's not just a sentence (heuristic check)
                            if found_left and found_right:
                                # Avoid false positives like "Skills in Projects"
                                # We check if they are separated by spaces or just distinct words
                                words_in_line = lower.split()
                                if len(words_in_line) < 10: # Headers usually have few words
                                    print(f"[PDF] Suspect merged header line: '{line}'")
                                    suspect_merge = True
                                    break
                        
                        if suspect_merge:
                            print("[PDF] Detected merged headers, forcing 50% split.")
                            split_x = width * 0.5
                            left = page.crop((0, 0, split_x, height)).extract_text() or ""
                            right = page.crop((split_x, 0, width, height)).extract_text() or ""
                            # Re-construct text with a clear separator
                            extracted_text = left + "\n" + right

                except Exception as e:
                    print(f"[PDF] Smart extraction failed: {e}")
                    extracted_text = page.extract_text() or ""

                if extracted_text:
                    text_parts.append(extracted_text)
    except Exception as exc:  # pylint: disable=broad-exception-caught
        print(f"[PDF] Extraction error: {exc}")

    return "\n".join(text_parts)


# ---------------------------------------
# RECURSIVE SAFE SERIALIZATION
# ---------------------------------------

def _serialize_value(value):
    """
    Recursively serializes values for JSON compatibility.
    """
    if ObjectId and isinstance(value, ObjectId):
        return str(value)

    if isinstance(value, bytes):
        return "binary_data_hidden"

    if isinstance(value, dict):
        return {k: _serialize_value(v) for k, v in value.items()}

    if isinstance(value, list):
        return [_serialize_value(v) for v in value]

    return value


def serialize_doc(doc):
    """
    Serializes MongoDB document fields for JSON output.
    Handles ObjectId, bytes, lists, and nested dictionaries safely.
    """
    if not isinstance(doc, dict):
        return {}

    return {key: _serialize_value(val) for key, val in doc.items()}
