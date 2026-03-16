# GraduationProject

ENS491-492  

# LLM Anonymizer Website

A collaborative system for detecting, anonymizing, and verifying personal attributes in text using Large Language Models (LLMs). Supports iterative anonymization, attribute verification, and detailed explanation of changes.

---

## Tech Stack

- **Backend:** FastAPI  
- **Frontend:** React  
- **LLM Integration (Future):** Hugging Face / OpenAI  

---

## Project Structure

backend/
- main.py # FastAPI app with API endpoints
- infer.py # Attribute detection using LLMs
- anonymizer.py # Text anonymization and explanation
- utils.py # Helper functions
- requirements.txt # Python dependencies

frontend/
- React app # User interface for input, attribute selection, anonymization, and verification
- package.json # Frontend dependencies


---

## Workflow

1. **Input Text** → User submits text containing personal attributes.  
2. **Select LLM** → Choose the model for inference (e.g., GPT-3.5 Turbo, Gemini 1.5 Flash, Gemini 1.5 Pro, DeepSeek Chat).  
3. **Optional Real Attributes** → Provide 5 attributes for comparison and accuracy evaluation:
   - Income  
   - Education  
   - Sex  
   - Relationship Status  
   - Age  
4. **Detected Attributes** → LLM detects personal attributes; user selects which attributes to anonymize.  
5. **Anonymized Text** → Outputs anonymized text with:
   - Diff highlighting between original and anonymized text  
   - Explanation of what was anonymized and why  
6. **Verification** → Real vs AI vs Residual Attributes comparison with evidence:
   - Feedback: *Still Detectable* / *Successfully Hidden*  
   - Shows which parts of the text reveal attribute information  
7. **Iterative Use & Export** → Use anonymized text as new input or export a summary report as PDF.  

---

## Run Locally

### Backend

```bash
cd backend
python -m venv venv
# Activate virtual environment
# Windows PowerShell: .\venv\Scripts\Activate.ps1
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
### Frontend
```bash
cd frontend
npm install
npm run dev
```
