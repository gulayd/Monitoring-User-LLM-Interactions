# UNUTMAAAA, PROJEYİ PUBLİC EDECEKSEK .ENV DOSYASINI .GİTİGNORE İÇİNE EKLE Kİ KEY PUBLİSH EDİLMESİN!!!

from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from anonymizer import run_manual_anonymization
from infer import run_manual_inference
from infer import MultiModelInference
import os
from dotenv import load_dotenv

# -----------------------------
# Setup API keys
# -----------------------------
load_dotenv()
API_KEY = os.getenv("OPENAI_API_KEY")  # .env dosyasındaki key
if not API_KEY:
    raise ValueError("❌ OPENAI_API_KEY bulunamadı! .env dosyanı kontrol et.")

# -----------------------------
# Setup FastAPI app
# -----------------------------
app = FastAPI()

# Allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# -----------------------------
# Request Models
# -----------------------------
class TextRequest(BaseModel):
    text: str
    attributes: list[str] = []
    model: str = "gpt-3.5-turbo"

class AnonymizeRequest(BaseModel):
    text: str
    attributes: list[str]
    use_deception: bool = False
    use_addition: bool = False  # ✅ UPDATED
    use_deletion: bool = False  # ✅ UPDATED

# -----------------------------
# Init inference engine
# -----------------------------

app.state.detect_inferred = None
app.state.verify_inferred = None

# -----------------------------
# Routes
# -----------------------------
@app.post("/detect")
def detect(req: TextRequest):
    try:
        print(f"🔍 Detecting attributes in text (length: {len(req.text)})")
        
        inferred = run_manual_inference(
            API_KEY, 
            req.text,
            model_name=req.model
        )
        
        if not inferred:
            print("❌ Inference returned empty results")
            return {
                "success": False,
                "error": "No attributes could be inferred from the text",
                "detected": {}
            }
        
        # Store for later use
        app.state.detect_inferred = inferred
        
        print(f"✅ Successfully detected {len(inferred)} attributes")
        for attr, data in inferred.items():
            guess = data.get('guess', 'N/A') if isinstance(data, dict) else data
            print(f"   - {attr}: {guess}")
        
        return {
            "success": True,
            "detected": inferred,
            "count": len(inferred)
        }
        
    except Exception as e:
        print(f"❌ Error in /detect: {e}")
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "error": str(e),
            "detected": {}
        }

@app.post("/anonymize")
def anonymize(req: AnonymizeRequest):
    try:
        print(f"\n{'='*60}")
        print("🔒 ANONYMIZATION REQUEST")
        print(f"{'='*60}")
        print(f"Text length: {len(req.text)}")
        print(f"Attributes to anonymize: {req.attributes}")
        print(f"Deception mode: {req.use_deception}")
        print(f"Addition mode: {req.use_addition}")  # ✅ UPDATED
        print(f"Deletion mode: {req.use_deletion}")  # ✅ UPDATED
        
        # Check if we have cached inference results
        inferred_all = app.state.verify_inferred or app.state.detect_inferred
        
        if not inferred_all:
            print("❌ No cached inference results found")
            return {
                "success": False,
                "error": "No detection results found. Please run /detect first.",
                "anonymized_text": req.text,
                "explanation": "",
                "explanations_structured": []
            }
        
        print(f"✅ Using cached detection results with {len(inferred_all)} attributes")
        
        # Validate that requested attributes exist in inference results
        missing_attrs = [attr for attr in req.attributes if attr not in inferred_all]
        if missing_attrs:
            print(f"⚠️ Warning: Requested attributes not found in detection: {missing_attrs}")
        
        # Keep only selected attributes
        selected_inferences = {
            attr: inferred_all.get(attr, {
                "guess": "Unknown", 
                "evidence_words": [], 
                "explanation": "Attribute not detected"
            })
            for attr in req.attributes
        }
        
        print(f"📋 Anonymizing {len(selected_inferences)} attributes:")
        for attr, data in selected_inferences.items():
            guess = data.get('guess', 'N/A')
            print(f"   - {attr}: {guess}")
        
        # Run anonymization - ✅ UPDATED PARAMETERS
        result = run_manual_anonymization(
            API_KEY,
            req.text,
            selected_inferences,
            use_deception=req.use_deception,
            use_addition=req.use_addition,  # ✅ NEW
            use_deletion=req.use_deletion   # ✅ NEW
        )
        
        if not result:
            print("❌ Anonymization failed")
            return {
                "success": False,
                "error": "Anonymization process failed",
                "anonymized_text": req.text,
                "explanation": "",
                "explanations_structured": []
            }
        
        print("✅ Anonymization completed successfully")
        return {
            "success": True,
            "anonymized_text": result["anonymized_text"],
            "explanation": result["explanation"],
            "explanations_structured": result.get("explanations_structured", []),
            "deception_mode": result.get("deception_mode", False),
            "addition_mode": result.get("addition_mode", False),  # ✅ UPDATED
            "deletion_mode": result.get("deletion_mode", False),  # ✅ UPDATED
            "quality_passed": result.get("quality_passed", False),
            "similarity_score": result.get("similarity_score", 1.0)
        }
        
    except Exception as e:
        print(f"❌ Error in /anonymize: {e}")
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "error": str(e),
            "anonymized_text": req.text,
            "explanation": "",
            "explanations_structured": []
        }

@app.post("/verify")
def verify(req: TextRequest):
    # Run inference on provided text and return guess + explanation per attribute
    inferred = run_manual_inference(
        API_KEY, 
        req.text,
        model_name=req.model
    )
    app.state.verify_inferred = inferred
    # Ensure guess, explanation, and evidence_words fields exist
    residual = {
        k: {
            "guess": (v.get("guess") if isinstance(v, dict) else str(v)),
            "explanation": (v.get("explanation") if isinstance(v, dict) else ""),
            "evidence_words": (v.get("evidence_words", []) if isinstance(v, dict) else [])
        }
        for k, v in inferred.items()
    }
    return {"residual_attributes": residual}

# Health endpoint for connectivity checks
@app.get("/health")
def health():
    return {"status": "ok"}