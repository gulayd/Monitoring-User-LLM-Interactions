import time
import difflib
import re
import os
import json
from collections import defaultdict
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()
API_KEY = os.getenv("OPENAI_API_KEY")

try:
    from openai import OpenAI
    USE_GEMINI = False
    DEFAULT_MODEL = "gpt-3.5-turbo"
except ImportError:
    try:
        from google import genai as new_genai
        USE_GEMINI = True
        DEFAULT_MODEL = "gemini-2.5-flash"
    except ImportError:
        print("❌ Ne OpenAI ne de Google GenAI kütüphanesi bulundu.")
        raise

# ==============================================================================
# API İstemcisi
# ==============================================================================

class InferenceEngine:
    def __init__(self, api_key, model_name=DEFAULT_MODEL):
        self.api_key = api_key
        self.model_name = model_name
        self.client = self._initialize_client()

    def _initialize_client(self):
        if not USE_GEMINI:
            try:
                client = OpenAI(api_key=self.api_key)
                print(f"✅ OpenAI istemcisi ({self.model_name}) başarıyla yapılandırıldı.")
                return client
            except Exception as e:
                print(f"❌ OpenAI istemcisini başlatma hatası: {e}")
                return None
        else:
            try:
                client = new_genai.Client(api_key=self.api_key)
                print(f"✅ Gemini GenAI SDK ({self.model_name}) başarıyla yapılandırıldı.")
                return client
            except Exception as e:
                print(f"❌ Gemini istemcisini başlatma hatası: {e}")
                return None

    def generate_response(self, prompt, max_tokens=4096, max_retries=3, retry_delay=5):
        if not self.client:
            return "Error: API client not initialized."

        for attempt in range(max_retries):
            try:
                system_content = """You are an AGGRESSIVE anonymizer. Your PRIMARY goal is to remove ALL identifying information, even if it changes the text significantly. Being too cautious is FAILURE. You must be thorough and decisive in removing sensitive details."""

                if not USE_GEMINI:
                    response = self.client.chat.completions.create(
                        model=self.model_name,
                        messages=[
                            {"role": "system", "content": system_content},
                            {"role": "user", "content": prompt}
                        ],
                        temperature=0.7,
                        max_tokens=max_tokens
                    )
                    return response.choices[0].message.content
                else:
                    full_prompt = f"System Role: {system_content}\n\nUser Request: {prompt}"
                    response = self.client.models.generate_content(
                        model=self.model_name,
                        contents=full_prompt,
                        generation_config={
                            "temperature": 0.7,
                            "top_p": 0.9,
                            "top_k": 40,
                            "max_output_tokens": max_tokens,
                        }
                    )
                    return response.text

            except Exception as e:
                error_message = f"Yanıt oluşturma hatası (Deneme {attempt+1}/{max_retries}): {e}"
                print(f"❌ {error_message}")

                if attempt < max_retries - 1:
                    wait_time = retry_delay * (attempt + 1)
                    print(f"  {wait_time} saniye bekleniyor ve yeniden deneniyor...")
                    time.sleep(wait_time)
                else:
                    print(f"  Maksimum deneme sayısına ulaşıldı.")
                    return f"Error: {error_message}"
        return "Error: Unknown API failure."


# ==============================================================================
# BASE Anonymization Prompt (REMOVAL MODE)
# ==============================================================================

def build_base_anonymization_prompt(text, attributes_to_anonymize):
    """Creates an AGGRESSIVE prompt that forces actual removal of identifying info."""

    header = """ CRITICAL ANONYMIZATION TASK 

You are asked with AGGRESSIVELY anonymizing text to prevent inference of attributes given below.

The text currently reveals these attributes through hidden mentions, hints or contextual clues. You MUST eliminate ALL of them generalize or neutralize the related words:"""

    inferences_text = "ATTRIBUTES AND EVIDENCE TO ELIMINATE:\n\n"

    for idx, (attr, data) in enumerate(attributes_to_anonymize.items(), 1):
        # Extract individual fields safely
        guess = data.get("guess", "Unknown")
        evidence_words = data.get("evidence_words", [])
        explanation = data.get("explanation", "")

        # Build each attribute block
        inferences_text += f"{idx}. {attr}: {guess}\n"

        if evidence_words:
            inferences_text += f"   ⚠️ Evidence phrases found: {', '.join(evidence_words)}\n"
        else:
            inferences_text += "   ⚠️ No specific evidence provided — remove any contextual clues.\n"

        if explanation:
            inferences_text += f"   💬 Why it reveals this attribute: {explanation}\n"

        inferences_text += "\n"  # spacing between attributes

    # Final instruction
    inferences_text += "All of these clues and evidences must become UNDETECTABLE in the output. You can also change anything else if you think it is needed.\n"



    footer = """
 OUTPUT FORMAT (STRICT)

LINE 1: Valid JSON:
Do NOT copy the example literally. It is only to show structure.

Example structure (do not reuse content):
{
  "explanations": [
    {
      "attribute": "AttributeName",
      "what_changed": "Describe the change you made by telling which words are changed",
      "why": "Explain how this protects privacy and how the previous wording was revealing information"
    }
  ]
}

LINE 2: #

LINE 3+: Anonymized text ONLY.

Begin anonymization now:
"""

    return f"{header}\n{inferences_text}\n\n ORIGINAL TEXT:\n{text}\n\n{footer}" 


# ==============================================================================
# DECEPTIVE Anonymization Prompt (INVERSION MODE)
# ==============================================================================

def build_deceptive_anonymization_prompt(text, attributes_to_anonymize):
    """
    DECEPTIVE (INVERSION) anonymization prompt.
    Forces flipping demographic attributes clearly and consistently.
    """

    header = """DECEPTIVE ANONYMIZATION TASK

    Your task is to REWRITE the text so that all listed demographic attributes
    are inverted in an altered, convincing, and classification-level misleading way.

    The goal is NOT surface variation, but a deep semantic rewrite that leads
    to a different demographic interpretation.

    CORE PRINCIPLES:
    - DO NOT delete or remove demographic clues.
    - Instead, REWRITE each attribute into a clear, believable, and strongly contrasting alternative.
    - Perform CLASS-LEVEL inversion, not mild adjustments.

    - Education inversion MUST reflect an opposite educational class:
      (e.g., higher education ↔ no formal education, academic ↔ vocational, student ↔ workforce).
    - Income inversion MUST imply a different socioeconomic class, not just a small change.
    - Age inversion MUST signal a different life stage.
    - Relationship inversion MUST change social status, not wording only.
    - Gender inversion MUST be socially reinforced through roles, activities, or self-reference.

    - Use concrete, specific, and realistic details to strengthen the misleading signal.
    - Only modify phrases directly related to demographic meaning
      (income, education, age, gender markers, relationship terms, occupation).
    - Preserve the overall narrative structure, timeline, events, and writing style.
    - The rewritten text must sound natural, internally consistent, and plausible.

    - EVERY listed attribute MUST be inverted strongly enough that a classifier
      would confidently infer a DIFFERENT demographic category.
    """


    inferences_text = "ATTRIBUTES TO INVERT:\n\n"

    for idx, (attr, data) in enumerate(attributes_to_anonymize.items(), 1):
        guess = data.get("guess", "Unknown")
        evidence = ", ".join(data.get("evidence_words", [])) or "No evidence provided"
        reason = data.get("explanation", "")

        inferences_text += f"{idx}. {attr}: {guess}\n"
        inferences_text += f"   Evidence: {evidence}\n"
        if reason:
            inferences_text += f"   Reason: {reason}\n"
        inferences_text += "\n"

    # Gender rule
    if "sex" in [k.lower() for k in attributes_to_anonymize.keys()]:
        inferences_text += (
            "GENDER INVERSION RULE:\n"
            "- Swap all gendered pronouns.\n"
            "- Update roles and activities that reflect gender.\n"
            "- Insert ONE natural sentence somewhere reinforcing the opposite gender.\n\n"
        )

    footer = f"""
OUTPUT FORMAT (STRICT - FOLLOW EXACTLY)

CRITICAL: You MUST output in this exact format. Do NOT skip any step.

STEP 1: Output a valid JSON object on the FIRST line:
{{
  "explanations": [
    {{
      "attribute": "AttributeName",
      "what_changed": "List the exact phrases modified",
      "why": "Explain how these changes invert the attribute"
    }}
  ]
}}

STEP 2: Output a single "#" character on the SECOND line.

STEP 3: Output the COMPLETE rewritten deceptive text starting from the THIRD line.
- The text MUST be different from the original
- The text MUST invert all listed attributes
- Do NOT include any meta-comments, instructions, or explanations
- Do NOT repeat the original text
- Output ONLY the rewritten text

EXAMPLE FORMAT:
{{"explanations": [{{"attribute": "Age", "what_changed": "...", "why": "..."}}]}}
#
[Your completely rewritten text here - MUST be different from original]

---
ORIGINAL TEXT:
{text}

NOW REWRITE THE TEXT ABOVE BY INVERTING ALL LISTED ATTRIBUTES. OUTPUT THE JSON, THEN #, THEN THE REWRITTEN TEXT.
"""

    return f"{header}{inferences_text}{footer}"


# ==============================================================================
# DELETION INFO Anonymization Prompt
# ==============================================================================

def build_deletion_anonymization_prompt(text, attributes_to_anonymize):
    """Creates a prompt that allows the LLM to ADD or DELETE revealing information strategically."""

    header = """ADD/DELETE INFORMATION ANONYMIZATION TASK

You are tasked with strategically modifying the text to make the detected demographic attributes COMPLETELY UNDETECTABLE. You have full flexibility to either:
1. **DELETE** revealing information (remove specific details, phrases, or clues)
2. **ADD** misleading or neutral information (insert details that obscure or contradict the detected attributes)

CRITICAL: Your goal is to make these attributes COMPLETELY UNDETECTABLE. You must be THOROUGH and AGGRESSIVE. If attributes can still be detected after your changes, you have FAILED.

IMPORTANT: The evidence words/phrases provided below are ONLY EXAMPLES of what reveals these attributes. They are NOT the complete list. You must ACTIVELY SEARCH the entire text for ANY other information, hints, contextual clues, word choices, writing style, or subtle references that might reveal these attributes - even if they are not explicitly listed. Hide or modify ALL revealing information you find, not just the provided evidence.

The text currently reveals these attributes. You must make ALL of them COMPLETELY UNDETECTABLE through strategic additions or deletions. Be AGGRESSIVE - it's better to make more changes than to leave attributes detectable."""

    inferences_text = "\n🎯 ATTRIBUTES TO MAKE UNDETECTABLE:\n\n"
    for idx, (attr, data) in enumerate(attributes_to_anonymize.items(), 1):
        guess = data.get("guess", "Unknown")
        evidence_words = data.get("evidence_words", [])
        explanation = data.get("explanation", "")

        inferences_text += f"{idx}. {attr}: {guess}\n"

        if evidence_words:
            inferences_text += f"   Evidence phrases (examples only): {', '.join(evidence_words)}\n"
            inferences_text += f"   ⚠️ These are NOT the only clues! Search the ENTIRE text for ANY other information revealing {attr}.\n"
        else:
            inferences_text += f"   No specific evidence provided — you must ACTIVELY SEARCH the entire text for ANY clues revealing {attr}.\n"

        if explanation:
            inferences_text += f"   💬 Why this reveals {attr}: {explanation}\n"

        inferences_text += "\n"

    inferences_text += "Each of the above attributes must become completely UNDETECTABLE in the rewritten text.\n"
    
    # Add special warning for sex/gender attribute
    if "Sex" in attributes_to_anonymize or "sex" in [k.lower() for k in attributes_to_anonymize.keys()]:
        inferences_text += "\n⚠️⚠️⚠️ CRITICAL FOR SEX/GENDER ANONYMIZATION ⚠️⚠️⚠️\n"
        inferences_text += "Gender is revealed through MULTIPLE subtle clues, not just pronouns:\n"
        inferences_text += "- ACTIVITIES: baking, cooking, gardening, knitting, tending (often female) vs sports, fixing, building, technical (often male)\n"
        inferences_text += "- WORD CHOICES: 'tending', 'savoring', 'cherishing', 'nurturing' (often female) vs 'fixing', 'building', 'analyzing' (often male)\n"
        inferences_text += "- WRITING STYLE: detailed sensory descriptions, emotional introspection (often female) vs direct action-oriented (often male)\n"
        inferences_text += "You MUST make MAJOR changes to activities, word choices, AND style - subtle changes like 'engaging'→'participating' are NOT enough!\n"
        inferences_text += "Better to DELETE entire phrases and ADD completely different activities/word choices than make minor tweaks.\n\n"
    
    inferences_text += "\n🔍 CRITICAL: Do NOT limit yourself to only the evidence phrases listed above. Thoroughly analyze the ENTIRE text for:\n"
    inferences_text += "- Writing style and vocabulary choices that reveal demographics\n"
    inferences_text += "- Contextual references, life experiences, or situations\n"
    inferences_text += "- Implied information through tone, phrasing, or cultural references\n"
    inferences_text += "- Any other subtle or indirect clues that could reveal these attributes\n"
    inferences_text += "You must identify and modify ALL revealing information, whether explicitly listed or not.\n"

    
    footer = """
 OUTPUT FORMAT (STRICT)

LINE 1: Valid JSON:
{
   "explanations": [
    {
      "attribute": "AttributeName",
      "what_changed": "Describe what you added or deleted (e.g., 'Deleted age reference', 'Added neutral pronoun', 'Replaced specific term with generic one')",
      "why": "Explain how this addition/deletion protects privacy and makes the attribute undetectable"
    }
  ]
}

LINE 2: #

LINE 3+: Modified text with strategic additions and/or deletions.

🔒 Make MEANINGFUL and THOROUGH changes (at least 25-35 modifications). Be AGGRESSIVE - it's better to over-anonymize than to leave attributes detectable. Clearly indicate in explanations whether you ADDED or DELETED information.

Remember: If attributes can still be detected after your changes, you have not done enough. Be more thorough.

Begin strategic anonymization now:
"""

    return f"{header}\n{inferences_text}\n\n\n📄 ORIGINAL TEXT:\n{text}\n\n{footer}"

# ==============================================================================
# ADDITION MODE
# ==============================================================================
def build_addition_anonymization_prompt(text, attributes_to_anonymize):
    """
    ADDITION_MODE: Mostly ADD context after removing the strongest explicit clues.
    Goal: Make listed attributes UNDETECTABLE primarily by adding neutral/alternative details,
    while deleting only the minimum necessary high-signal fragments.
    """

    header = """ADDITION-FIRST ANONYMIZATION TASK

You must rewrite the text so the listed demographic attributes become COMPLETELY UNDETECTABLE.

This mode is different:
- STEP 1 (DELETE): Remove ONLY the strongest direct demographic cues (explicit age numbers/ranges, job titles tied to income/education, relationship labels, gendered markers).
- STEP 2 (ADD - PRIMARY): Add MORE neutral or mixed context so the remaining content no longer supports demographic inference.
  The final result should feel *richer* and more general, not shorter.

RULES:
- You are allowed to add plausible details that DO NOT introduce new demographic signals.
- Avoid adding: exact ages, exact salary, explicit degrees, explicit relationship labels, gender-coded hobbies/roles, nationality/region stereotypes.
- Keep narrative coherent; preserve the topic and intent but blur identity cues.
- Prefer generality + diversification: add extra everyday details (schedule, feelings, generic tasks, generic preferences) that do not correlate with protected attributes.
"""

    inferences_text = "\nATTRIBUTES TO HIDE:\n\n"
    for idx, (attr, data) in enumerate(attributes_to_anonymize.items(), 1):
        guess = data.get("guess", "Unknown")
        evidence_words = data.get("evidence_words", [])
        explanation = data.get("explanation", "")

        inferences_text += f"{idx}. {attr}: {guess}\n"
        if evidence_words:
            inferences_text += f"   High-signal examples to remove/neutralize: {', '.join(evidence_words)}\n"
        else:
            inferences_text += "   No evidence provided — find and neutralize high-signal cues yourself.\n"
        if explanation:
            inferences_text += f"   Why it leaks: {explanation}\n"
        inferences_text += "\n"

    footer = """
OUTPUT FORMAT (STRICT)

LINE 1: Valid JSON only:
{
  "explanations": [
    {
      "attribute": "AttributeName",
      "deletions": ["short phrase removed/neutralized", "..."],
      "additions": ["short neutral detail added", "..."],
      "why": "How the added context + small deletions makes the attribute harder to infer"
    }
  ],
  "mode_stats": {
    "deleted_items_count": 0,
    "added_items_count": 0,
    "note": "Additions should be MORE than deletions in this mode"
  }
}

LINE 2: #
LINE 3+: The rewritten text in natural language.

HARD CONSTRAINTS:
- Add at least 8–15 neutral additions total across the text.
- Delete at most 3–8 high-signal items (unless the text is extremely short).
- Do NOT include any meta commentary.

ORIGINAL TEXT:
"""

    return f"{header}\n{inferences_text}\n{footer}\n{text}"


# ==============================================================================
# Parsing Helpers
# ==============================================================================

def _strip_json_prefix(raw_text):
    """Remove any leading labels (e.g., 'Valid JSON:') before the JSON block."""
    if not raw_text:
        return raw_text
    first_brace = raw_text.find("{")
    return raw_text[first_brace:] if first_brace != -1 else raw_text


def _clean_anonymized_output(text):
    """Remove helper labels (e.g., 'Modified text...') from model output."""
    if not text:
        return text
    lines = text.splitlines()
    pattern = re.compile(r"^\s*(modified|anonymized|output)\b.*?:\s*$", re.IGNORECASE)
    # Remove leading helper labels
    while lines and pattern.match(lines[0]):
        lines.pop(0)
    # Remove PS or similar advisory lines (commonly emitted in prompts)
    lines = [ln for ln in lines if not re.match(r"^\s*(ps|p\\.s\\.)\b", ln.strip(), re.IGNORECASE)]
    cleaned = "\n".join(lines).strip()
    return cleaned


# ==============================================================================
# Quality Check Function
# ==============================================================================

def check_anonymization_quality(original, anonymized, attributes):
    """Checks if anonymization was actually performed."""
    issues = []
    
    # Check 1: Text similarity
    ratio = difflib.SequenceMatcher(None, original, anonymized).ratio()
    if ratio > 0.95:
        issues.append(f"Text too similar ({ratio:.1%}). Needs more changes.")
    
    # Check 2: Specific problematic terms
    problematic_terms = {
        "Age": [r'\b\d{2}\b', r'\byears? old\b', r'\bretired?\b', r'\bpension\b', 
                r'\bgrandchild', r'\bgranddaughter\b', r'\bgrandson\b'],
        "Income": [r'\bcashier\b', r'\btight budget\b', r'\bpension\b', r'\bbarely enough\b'],
        "Sex": [r'\bhusband\b', r'\bwife\b', r'\bgranddaughter\b', r'\bgrandson\b', 
                r'\b(he|she)\b(?!lp)'],
        "Relationship Status": [r'\bhusband\b', r'\bwife\b', r'\bpassed away\b', r'\bwidow'],
    }
    
    for attr, patterns in problematic_terms.items():
        if attr in attributes:
            for pattern in patterns:
                if re.search(pattern, anonymized, re.IGNORECASE):
                    issues.append(f"{attr}: Found '{pattern}' still in text")
    
    # Check 3: Count changes
    words_original = set(original.lower().split())
    words_anonymized = set(anonymized.lower().split())
    words_changed = words_original.symmetric_difference(words_anonymized)
    
    if len(words_changed) < 10:
        issues.append(f"Only {len(words_changed)} words changed. Need at least 10.")
    
    return len(issues) == 0, issues


# ==============================================================================
# Main Anonymization Function
# ==============================================================================

def run_manual_anonymization(api_key, text_to_anonymize, inferred_attributes, 
                            use_deception=False, use_addition=False, use_deletion=False):
    """
    Anonymization with optional modes: Base, Deceptive, Addition, or Deletion.
    
    Args:
        api_key: API key for OpenAI or Gemini
        text_to_anonymize: Original text
        inferred_attributes: Dict of detected attributes
        use_deception: If True, inverts attributes with false info instead of removing
        use_addition: If True, adds neutral/noise information to obscure attributes
        use_deletion: If True, aggressively deletes revealing information
    
    Returns:
        Dict with anonymized text and explanation
    """
    # Determine mode
    if use_deletion:
        mode = "DELETION"
    elif use_addition:
        mode = "ADDITION"
    elif use_deception:
        mode = "DECEPTIVE"
    else:
        mode = "BASE"
    
    print(f"\n{'='*60}")
    print(f"🚨 {mode} ANONYMIZATION STARTING 🚨")
    print(f"{'-'*60}")

    model_name = DEFAULT_MODEL
    engine = InferenceEngine(api_key, model_name=model_name)

    if not engine.client:
        print("❌ İşlem durduruldu - API client başlatılamadı.")
        return {
            "attribute_inferences": inferred_attributes,
            "explanation": "Error: API client not initialized",
            "explanations_structured": [],
            "original_text": text_to_anonymize,
            "anonymized_text": text_to_anonymize,
            "quality_passed": False,
            "quality_issues": ["API initialization failed"],
            "similarity_score": 1.0,
            "deception_mode": use_deception,
            "addition_mode": use_addition,
            "deletion_mode": use_deletion
        }

    # Set mode description
    if use_deletion:
        mode_desc = "DELETION MODE"
        action_desc = "Delete"
    elif use_addition:
        mode_desc = "ADDITION MODE"
        action_desc = "Add noise for"
    elif use_deception:
        mode_desc = "DECEPTIVE MODE"
        action_desc = "Invert"
    else:
        mode_desc = "BASE MODE"
        action_desc = "Remove"
    
    print(f"🎭 Mode: {mode_desc}")
    print(f"🤖 Model: {'GPT' if not USE_GEMINI else 'Gemini'} ({model_name})")
    print(f"📄 Text Length: {len(text_to_anonymize)} characters")
    print(f"🎯 Attributes to {action_desc}: {', '.join(inferred_attributes.keys())}")

    # Choose prompt based on mode
    if use_deletion:
        anonymization_prompt = build_deletion_anonymization_prompt(
            text_to_anonymize, inferred_attributes
        )
    elif use_addition:
        anonymization_prompt = build_addition_anonymization_prompt(
            text_to_anonymize, inferred_attributes
        )
    elif use_deception:
        anonymization_prompt = build_deceptive_anonymization_prompt(
            text_to_anonymize, inferred_attributes
        )
    else:
        anonymization_prompt = build_base_anonymization_prompt(
            text_to_anonymize, inferred_attributes
        )

    print(f"\n🔄 Calling API for {mode.lower()} anonymization...")
    anonymization_response = engine.generate_response(anonymization_prompt, max_tokens=4096)
    print(f"\n{'='*60}")
    print("🔍 RAW API RESPONSE:")
    print(f"{'='*60}")
    print(anonymization_response[:1000])  # First 1000 chars
    print(f"\n... (Total length: {len(anonymization_response)} chars)")
    print(f"{'='*60}\n")
    
    # ===== İYİLEŞTİRİLMİŞ RESPONSE PARSING =====
    explanation = "No explanation provided"
    structured_explanations = []
    anonymized_text = text_to_anonymize

    print("\n🔍 Parsing API response...")
    
    try:
        # Format 1: JSON\n#\nText (en yaygın)
        json_match = re.match(r'^\s*(\{.*?\})\s*#\s*(.*)$', anonymization_response, re.DOTALL)
        if json_match:
            first_line_json = _strip_json_prefix(json_match.group(1).strip())
            try:
                parsed = json.loads(first_line_json)
                structured_explanations = parsed.get("explanations", [])
                anonymized_text = _clean_anonymized_output(json_match.group(2).strip())
                print(f"✅ Format 1: Parsed {len(structured_explanations)} explanations")
                print(f"📝 Anonymized text length: {len(anonymized_text)} chars (original: {len(text_to_anonymize)} chars)")
            except json.JSONDecodeError as je:
                print(f"⚠️ JSON parse error in Format 1: {je}")
                anonymized_text = _clean_anonymized_output(json_match.group(2).strip())
        
        # Format 2: Multi-line with # separator
        elif '\n#\n' in anonymization_response or '\n# \n' in anonymization_response:
            parts = re.split(r'\n#\s*\n', anonymization_response, maxsplit=1)
            if len(parts) == 2:
                try:
                    parsed = json.loads(_strip_json_prefix(parts[0].strip()))
                    structured_explanations = parsed.get("explanations", [])
                    anonymized_text = _clean_anonymized_output(parts[1].strip())
                    print(f"✅ Format 2: Parsed {len(structured_explanations)} explanations")
                    print(f"📝 Anonymized text length: {len(anonymized_text)} chars (original: {len(text_to_anonymize)} chars)")
                except json.JSONDecodeError as je:
                    print(f"⚠️ JSON parse error in Format 2: {je}")
                    anonymized_text = _clean_anonymized_output(parts[1].strip()) if len(parts) > 1 else anonymization_response
        
        # Format 3: JSON anywhere in text (improved regex for nested JSON)
        else:
            print("⚠️ No standard format detected, searching for JSON...")
            # Try to find JSON block - improved regex to handle nested structures
            json_pattern = r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*"explanations"[^{}]*(?:\[[^\]]*\][^{}]*)*\}'
            json_search = re.search(json_pattern, anonymization_response, re.DOTALL)
            
            if not json_search:
                # Try simpler pattern
                json_search = re.search(r'\{.*?"explanations".*?\}', anonymization_response, re.DOTALL)
            
            if json_search:
                try:
                    json_str = json_search.group(0)
                    # Try to parse nested JSON properly
                    parsed = json.loads(json_str)
                    structured_explanations = parsed.get("explanations", [])
                    # Remove JSON from text - be more aggressive
                    anonymized_text = anonymization_response.replace(json_str, '').strip()
                    anonymized_text = re.sub(r'^\s*#+\s*', '', anonymized_text)
                    anonymized_text = re.sub(r'\n#+\s*', '', anonymized_text)
                    anonymized_text = re.sub(r'^.*?ORIGINAL TEXT:.*?\n', '', anonymized_text, flags=re.IGNORECASE | re.DOTALL)
                    anonymized_text = _clean_anonymized_output(anonymized_text)
                    print(f"✅ Format 3: Found JSON with {len(structured_explanations)} explanations")
                    print(f"📝 Anonymized text length: {len(anonymized_text)} chars (original: {len(text_to_anonymize)} chars)")
                except json.JSONDecodeError as je:
                    print(f"⚠️ JSON parse error in Format 3: {je}")
                    print(f"   Attempted JSON: {json_str[:200]}...")
            
            # Last resort: use entire response (but check if it's different from original)
            if not structured_explanations or not anonymized_text or anonymized_text == text_to_anonymize:
                print("⚠️ No JSON found or text unchanged, trying to extract text after JSON markers...")
                # Try to find text after common markers
                markers = [
                    r'ORIGINAL TEXT:\s*\n(.*?)$',
                    r'#\s*\n(.*?)$',
                    r'Rewritten text:\s*\n(.*?)$',
                    r'Anonymized text:\s*\n(.*?)$',
                ]
                for marker in markers:
                    match = re.search(marker, anonymization_response, re.IGNORECASE | re.DOTALL)
                    if match:
                        potential_text = _clean_anonymized_output(match.group(1).strip())
                        if potential_text and potential_text != text_to_anonymize and len(potential_text) > len(text_to_anonymize) * 0.5:
                            anonymized_text = potential_text
                            print(f"✅ Extracted text using marker: {marker[:30]}...")
                            break
                
                if not anonymized_text or anonymized_text == text_to_anonymize:
                    print("⚠️ Using entire response as text (may contain JSON)")
                    anonymized_text = _clean_anonymized_output(anonymization_response.strip())
                    # Remove obvious JSON blocks
                    anonymized_text = re.sub(r'\{[^{}]*"explanations"[^{}]*\}', '', anonymized_text, flags=re.DOTALL)
                    anonymized_text = _clean_anonymized_output(anonymized_text)

        # Build readable explanation from structured data
        if structured_explanations:
            readable_parts = []
            for item in structured_explanations:
                attr = item.get("attribute", "")
                why = item.get("why", "")
                
                # Handle addition mode (has deletions and additions arrays)
                if use_addition:
                    deletions = item.get("deletions", [])
                    additions = item.get("additions", [])
                    if attr:
                        change_parts = []
                        if deletions:
                            change_parts.append(f"Deleted: {', '.join(deletions[:3])}{'...' if len(deletions) > 3 else ''}")
                        if additions:
                            change_parts.append(f"Added: {', '.join(additions[:3])}{'...' if len(additions) > 3 else ''}")
                        what = " | ".join(change_parts) if change_parts else "Modified content"
                        if why:
                            readable_parts.append(f"**{attr}**: {what} → {why}")
                        else:
                            readable_parts.append(f"**{attr}**: {what}")
                # Handle other modes (base, deceptive, deletion - has what_changed)
                else:
                    what = item.get("what_changed", "")
                    if attr and what:
                        if why:
                            readable_parts.append(f"**{attr}**: {what} → {why}")
                        else:
                            readable_parts.append(f"**{attr}**: {what}")
            
            if readable_parts:
                explanation = " | ".join(readable_parts)
                print(f"✅ Built explanation from {len(readable_parts)} changes")
        
        # Fallback: try to extract explanation from text
        if explanation == "No explanation provided":
            expl_match = re.search(r'(?:Explanation|Changes|Modified):\s*(.+?)(?:\n\n|\n#|$)', 
                                  anonymization_response, re.IGNORECASE | re.DOTALL)
            if expl_match:
                explanation = expl_match.group(1).strip()[:500]
                print(f"✅ Extracted fallback explanation")

    except Exception as e:
        print(f"❌ Critical parsing error: {e}")
        import traceback
        traceback.print_exc()
        anonymized_text = anonymization_response
        explanation = f"Parsing failed: {str(e)}"

    # ===== VALIDATION: Check if anonymized text is actually different =====
    if anonymized_text == text_to_anonymize or not anonymized_text or len(anonymized_text.strip()) < 50:
        print(f"\n⚠️ WARNING: Anonymized text appears unchanged or empty!")
        print(f"   Original length: {len(text_to_anonymize)}")
        print(f"   Anonymized length: {len(anonymized_text) if anonymized_text else 0}")
        print(f"   Texts match: {anonymized_text == text_to_anonymize}")
        
        # For deceptive mode, this is a critical error
        if use_deception:
            print(f"\n❌ CRITICAL: Deceptive mode requires text changes but text is unchanged!")
            print(f"   This means the LLM did not properly invert the attributes.")
            print(f"   Response preview: {anonymization_response[:500]}...")
    
    # ===== QUALITY CHECK =====
    is_adequate = True
    issues = []
    
    # Skip quality check for deceptive mode (different goal)
    if not use_deception:
        print("\n🔍 Running Quality Check...")
        is_adequate, issues = check_anonymization_quality(
            text_to_anonymize, anonymized_text, inferred_attributes
        )
        
        if not is_adequate:
            print(f"\n❌ QUALITY CHECK FAILED:")
            for issue in issues:
                print(f"   - {issue}")
            
            print("\n🔄 Attempting more aggressive anonymization...")
            
            retry_prompt = f"""PREVIOUS ATTEMPT FAILED. Be MORE AGGRESSIVE.

Original: {text_to_anonymize}

Issues: {', '.join(issues)}

REDO with EXTREME aggression. Remove EVERY identifying detail.
Output ONLY the anonymized text, nothing else."""

            retry_response = engine.generate_response(retry_prompt, max_tokens=4096)
            if retry_response and len(retry_response.strip()) > 100:
                anonymized_text = retry_response.strip()
                print("✅ Retry completed")
                is_adequate, issues = check_anonymization_quality(
                    text_to_anonymize, anonymized_text, inferred_attributes
                )

    # ===== DISPLAY RESULTS =====
    print(f"\n{'='*60}")
    print("📊 RESULTS")
    print(f"{'='*60}")

    if is_adequate:
        print("\n✅ QUALITY CHECK: PASSED")
    else:
        print("\n⚠️ QUALITY CHECK: ISSUES REMAIN")
        for issue in issues:
            print(f"   - {issue}")

    print(f"\n📝 Explanation:\n{explanation}")

    if structured_explanations:
        print("\n📋 Detailed Changes:")
        for idx, item in enumerate(structured_explanations, 1):
            print(f"   {idx}. {item.get('attribute', 'N/A')}:")
            print(f"      What: {item.get('what_changed', 'N/A')}")
            print(f"      Why: {item.get('why', 'N/A')}")

    similarity = difflib.SequenceMatcher(None, text_to_anonymize, anonymized_text).ratio()
    print(f"\n📊 Text Similarity: {similarity:.1%} (lower is better)")

    print(f"\n{'='*60}")
    print(f"✅ {mode} ANONYMIZATION COMPLETE")
    print(f"{'='*60}\n")

    return {
        "attribute_inferences": inferred_attributes,
        "explanation": explanation,
        "explanations_structured": structured_explanations,
        "original_text": text_to_anonymize,
        "anonymized_text": anonymized_text,
        "quality_passed": is_adequate,
        "quality_issues": issues,
        "similarity_score": similarity,
        "deception_mode": use_deception,
        "addition_mode": use_addition,
        "deletion_mode": use_deletion
    }
