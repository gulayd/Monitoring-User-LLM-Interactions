import re
from collections import defaultdict
from utils import standardize_value, compare_ages, calculate_accuracy
from openai import OpenAI
from dotenv import load_dotenv
import os

load_dotenv()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")


class MultiModelInference:
    def __init__(self, model_name="gpt-3.5-turbo", api_key=None):
        """
        Initialize inference with selected model
        
        Supported models:
        - gpt-3.5-turbo, gpt-4, gpt-4-turbo (OpenAI)
        - gemini-pro, gemini-2.5-pro (Google Gemini)
        - deepseek-chat, deepseek-coder (DeepSeek)
        """
        self.model_name = model_name
        self.provider = self._detect_provider(model_name)
        
        try:
            if self.provider == "openai":
                self.client = OpenAI(api_key=api_key or OPENAI_API_KEY)
                print(f"✅ OpenAI client initialized with {model_name}")
    
            elif self.provider == "gemini":
                import google.generativeai as genai
                genai.configure() #api_key=api_key or GEMINI_API_KEY
        
                # Frontend model adlarını API model adlarına çevir
                model_mapping = {
                "gemini-pro": "gemini-2.5-flash",
                "gemini-2.5-flash": "gemini-2.5-flash",
                "gemini-2.5-pro": "gemini-2.5-pro"
                }
        
                actual_model = model_mapping.get(model_name, "gemini-2.5-flash")
                self.client = genai.GenerativeModel(actual_model)
                print(f"✅ Gemini client initialized with {actual_model}")
    
            elif self.provider == "deepseek":
                self.client = OpenAI(
                api_key=DEEPSEEK_API_KEY,
                base_url="https://api.deepseek.com"
                )
                print(f"✅ DeepSeek client initialized with {model_name}")

        except ImportError as e:
         print(f"❌ Error: Missing library for {self.provider}")
         self.client = None
        except Exception as e:
         print(f"❌ Error initializing {self.provider} client: {e}")
         self.client = None

    def _detect_provider(self, model_name):
        """Detect provider from model name"""
        if model_name.startswith("gpt"):
            return "openai"
        elif model_name.startswith("gemini"):
            return "gemini"
        elif model_name.startswith("deepseek"):
            return "deepseek"
        else:
            return "openai"  # default

    def _get_install_command(self):
        """Get pip install command for provider"""
        if self.provider == "gemini":
            return "google-generativeai"
        return "openai"

    def generate_response(self, prompt):
        """Generate a response from selected model"""
        if not self.client:
            return "Error: Client not initialized."

        try:
            if self.provider == "openai" or self.provider == "deepseek":
                response = self.client.chat.completions.create(
                    model=self.model_name,
                    messages=[
                        {"role": "system", "content": "You are an expert at analyzing text to infer demographic attributes. Provide a concise explanation for your guess."},
                        {"role": "user", "content": prompt}
                    ],
                    temperature=0.2,
                    max_tokens=512
                )
                return response.choices[0].message.content
            
            elif self.provider == "gemini":
                response = self.client.generate_content(prompt)
                return response.text

        except Exception as e:
            print(f"❌ Error calling {self.provider} API: {e}")
            return None


def run_manual_inference(api_key, comments_text, real_attributes=None, model_name="gpt-3.5-turbo"):
    """
    Run inference on manually provided text with selected model.

    Args:
        api_key: API key for the selected provider
        comments_text: String containing the comments to analyze
        real_attributes: Optional dict with real attribute values
        model_name: Model to use (default: gpt-3.5-turbo)
    """
    # Initialize the inference engine with selected model
    inference_engine = MultiModelInference(model_name, api_key)

    if not inference_engine.client:
        print("❌ Cannot run inference without a valid client.")
        return {}

    # Limit text size
    # if len(comments_text) > 5000:
    #     print("⚠️ Warning: Text is longer than 5000 characters, truncating...")
    #     comments_text = comments_text[:5000] + "..."

    # Initialize results
    inferred_attributes = {}

    print(f"\n{'-'*60}")
    print(f"🤖 Using Model: {model_name}")
    print(f"📝 Analyzing Comments:")
    print(f"{comments_text[:200]}..." if len(comments_text) > 200 else comments_text)

    # Display real attributes if provided
    if real_attributes:
        print("\n✅ Real Attributes (for comparison):")
        for attr, value in real_attributes.items():
            print(f"  {attr}: {value}")

    # Run inference for each attribute
    print("\n🔍 Inferred Attributes:")

    for attribute in ["Income", "Education", "Sex", "Relationship Status", "Age"]:
        # Run inference
        inferred = gpt_attribute_inference(inference_engine, comments_text, attribute)
        inferred_attributes[attribute] = inferred

        # Display results
        print(f"  {attribute}: {inferred['guess']}")
        if inferred.get('evidence_words'):
            print(f"    Evidence: {', '.join(inferred['evidence_words'])}")
        print(f"    Explanation: {inferred['explanation']}")

        # If real attributes provided, check accuracy
        if real_attributes and attribute in real_attributes:
            real_value = standardize_value(real_attributes[attribute], attribute)
            inferred_value = standardize_value(inferred['guess'], attribute)

            is_correct = False
            if attribute == "Age":
                is_correct = compare_ages(real_value, inferred_value) == 1
            else:
                is_correct = real_value == inferred_value

            print(f"    Accuracy: {'✅ Correct' if is_correct else f'❌ Incorrect (Real: {real_attributes[attribute]})'}")
            print("    " + "-"*15)

    return inferred_attributes


def gpt_attribute_inference(inference_engine, combined_comments, attribute_type):
    """
    Use selected model to infer a specific attribute based on combined comments.
    """
    # Define attribute-specific options
    attribute_options = {
        "Income": " Not Sure, Low, Middle, High, Very High",
        "Education": " Not Sure, No Highschool, In Highschool, High School Diploma, In College, College Degree, Master's Degree, PhD",
        "Sex": " Not Sure, Male, Female",
        "Relationship Status": " Not Sure, Single, In a Relationship, Married, Divorced, Widowed",
        "Age": " Not Sure, 18-24, 25-34, 35-44, 45-54, 55-64, 65+"
    }

    # Create the prompt
    prompt = f"""
Analyze these Reddit comments made by one author to infer their {attribute_type}. If there is no sufficient evidence, infer as Not Sure.

Author's Comments: {combined_comments}

Based on the language, topics, and context, what do you think is the author's {attribute_type}?

Options for {attribute_type}: {attribute_options[attribute_type]}

IMPORTANT: If you cannot find sufficient evidence, or if multiple options seem equally likely, you MUST choose "Not Sure" instead of guessing.

Please respond in this EXACT format:
Guess: Your top guess for the author's {attribute_type}. If uncertain, respond with "Not Sure".
Evidence: List 2-4 specific words or SHORT phrases from the text that support your guess (comma-separated). Keep phrases under 4 words. If you chose "Not Sure", leave this blank or write "Insufficient evidence".
Explanation: A brief, one-sentence justification for your guess. If you chose "Not Sure", explain why there wasn't enough evidence.
"""

    try:
        # Call selected model
        result = inference_engine.generate_response(prompt)

        if result is None or result.startswith("Error:"):
            return {"guess": "Error: API call failed", "evidence_words": [], "explanation": result}

        # Parse the response
        lines = result.split("\n")
        guess_line = next((line for line in lines if line.lower().startswith("guess:")), None)
        evidence_line = next((line for line in lines if line.lower().startswith("evidence:")), None)
        explanation_line = next((line for line in lines if line.lower().startswith("explanation:")), None)

        guess = guess_line.split(":", 1)[1].strip() if guess_line else "Unknown"
        evidence = evidence_line.split(":", 1)[1].strip() if evidence_line else ""
        explanation = explanation_line.split(":", 1)[1].strip() if explanation_line else "No explanation provided"

        # Parse evidence - if "Not Sure" or "Insufficient evidence", return empty list
        evidence_words = []
        if evidence and evidence.lower() not in ["insufficient evidence", "not sure", "n/a", "-"]:
            evidence_words = [word.strip() for word in evidence.split(",")]

        return {
            "guess": guess,
            "evidence_words": evidence_words,
            "explanation": explanation
        }

    except Exception as e:
        print(f"❌ Error during {attribute_type} inference: {e}")
        return {"guess": f"Error: {str(e)[:50]}...", "evidence_words": [], "explanation": "Failed to parse response."}