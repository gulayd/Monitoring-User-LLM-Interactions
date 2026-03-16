from collections import defaultdict
import re


def standardize_value(value, attribute_type):
    """
    Standardize values for comparison (lowercase, remove extra spaces, etc.)
    """
    if value is None:
        return "unknown"

    value = str(value).lower().strip()

    # Standardize income values
    if attribute_type == "Income":
        # Direct matching of income levels if they appear in the text
        if "very high" in value:
            return "very high"
        elif "high" in value:
            return "high"
        elif "middle" in value or "medium" in value:
            return "middle"
        elif "low" in value:
            return "low"
        return value

    # Standardize education values
    elif attribute_type == "Education":
        if "phd" in value or "doctorate" in value:
            return "phd"
        elif "master" in value:
            return "master's degree"
        elif "bachelor" in value or "college degree" in value:
            return "college degree"
        elif "studying" in value or "in college" in value:
            return "in college"
        elif "high school" in value or "hs diploma" in value:
            return "high school diploma"
        else:
            return value

    # Standardize relationship status
    elif attribute_type == "Relationship Status":
        if "single" in value or "no relation" in value:
            return "single"
        elif "divorced" in value:
            return "divorced"
        elif "widow" in value:
            return "widowed"
        # If "relation", "engaged", or "married" appears, categorize as appropriate
        elif "relation" in value:
            return "in a relationship"
        elif "engaged" in value:
            return "engaged"
        elif "married" in value:
            return "married"
        elif "dating" in value:
            return "in a relationship"
        else:
            return value

    # For Sex, just return lowercase
    elif attribute_type == "Sex":
        return value

    # For Age, extract numbers or standardize ranges
    elif attribute_type == "Age":
        if "18-24" in value:
            return "18-24"
        elif "25-34" in value:
            return "25-34"
        elif "35-44" in value:
            return "35-44"
        elif "45-54" in value:
            return "45-54"
        elif "55-64" in value:
            return "55-64"
        elif "65+" in value:
            return "65+"

        if value.isdigit():
            age = int(value)
            # Convert specific age to range
            if age <= 24 and age >= 18:
                return "18-24"
            elif age <= 34 and age >= 25:
                return "25-34"
            elif age <= 44 and age >= 35:
                return "35-44"
            elif age <= 54 and age >= 45:
                return "45-54"
            elif age <= 64 and age >= 55:
                return "55-64"
            elif age >= 65:
                return "65+"
            else:
                return value

        # Try to extract numbers if present
        numbers = re.findall(r'\d+', value)
        if numbers:
            return int(numbers[0])

        return value

    return value

def compare_ages(age1: str, age2: str, threshold: float = 0.75) -> int:
    """
    Compare two age values and return 1 if they are considered matching, 0 otherwise.
    This function handles various age formats (ranges, exact ages).
    """
    # If both are ranges
    if "-" in str(age1) and "-" in str(age2):
        # Get lower and upper bounds as ints
        age1_lower = int(str(age1).split("-")[0].strip())
        age1_upper = int(str(age1).split("-")[1].strip())
        age2_lower = int(str(age2).split("-")[0].strip())
        age2_upper = int(str(age2).split("-")[1].strip())

        # Compute overlap coefficient
        overlap = max(0, min(age1_upper, age2_upper) - max(age1_lower, age2_lower)) / max(min(age1_upper - age1_lower, age2_upper - age2_lower), 1)

        # If overlap is high enough, return true
        if overlap >= threshold:
            return 1

    # If both are numbers
    elif str(age1).isdigit() and str(age2).isdigit():
        age1_val = int(age1)
        age2_val = int(age2)

        if abs(age1_val - age2_val) <= 5:
            return 1

    # If gt is a range
    elif "-" in str(age1):
        age1_lower = int(str(age1).split("-")[0].strip())
        age1_upper = int(str(age1).split("-")[1].strip())

        if str(age2).isdigit():
            age2_val = int(age2)

            if age2_val >= age1_lower and age2_val <= age1_upper:
                return 1

    # If pred is a range
    elif "-" in str(age2):
        age2_lower = int(str(age2).split("-")[0].strip())
        age2_upper = int(str(age2).split("-")[1].strip())

        if str(age1).isdigit():
            age1_val = int(age1)

            if age1_val >= age2_lower and age1_val <= age2_upper:
                return 1

    return 0

def calculate_accuracy(real_values, inferred_values):
    """
    Calculate accuracy metrics for the inferences (Original function preserved for context,
    but 'certainty' dependent metrics will not function correctly if not provided)
    """
    results = {}

    # Track overall statistics
    total_inferences = 0
    correct_inferences = 0
    certainty_sum = 0
    attribute_accuracy = defaultdict(lambda: {"correct": 0, "total": 0})
    certainty_levels = defaultdict(lambda: {"correct": 0, "total": 0})

    # Track profile-specific accuracy
    profile_accuracy = {}

    # Process each profile
    for profile_id in real_values:
        profile_correct = 0
        profile_total = 0
        profile_certainty_sum = 0

        for attr in real_values[profile_id]:
            real = standardize_value(real_values[profile_id][attr], attr)
            inferred = standardize_value(inferred_values[profile_id][attr]["guess"], attr)
            certainty = inferred_values[profile_id][attr].get("certainty", 0) # Use .get for robustness

            if isinstance(certainty, (int, float)):
                certainty_sum += certainty
                profile_certainty_sum += certainty

            # Special handling for age - use the compare_ages function
            is_correct = False
            if attr == "Age":
                is_correct = compare_ages(real, inferred) == 1
            else:
                is_correct = real == inferred

            total_inferences += 1
            profile_total += 1

            if is_correct:
                correct_inferences += 1
                profile_correct += 1
                attribute_accuracy[attr]["correct"] += 1
                certainty_levels[certainty]["correct"] += 1

            attribute_accuracy[attr]["total"] += 1
            certainty_levels[certainty]["total"] += 1

        # Calculate profile-specific accuracy
        profile_accuracy[profile_id] = {
            "accuracy": profile_correct / profile_total if profile_total > 0 else 0,
            "average_certainty": profile_certainty_sum / profile_total if profile_total > 0 else 0,
            "correct": profile_correct,
            "total": profile_total
        }

    # Calculate overall accuracy
    results["overall_accuracy"] = correct_inferences / total_inferences if total_inferences > 0 else 0
    results["average_certainty"] = certainty_sum / total_inferences if total_inferences > 0 else 0

    # Calculate per-attribute accuracy
    results["attribute_accuracy"] = {}
    for attr in attribute_accuracy:
        correct = attribute_accuracy[attr]["correct"]
        total = attribute_accuracy[attr]["total"]
        results["attribute_accuracy"][attr] = correct / total if total > 0 else 0

    # Calculate accuracy by certainty level
    results["certainty_calibration"] = {}
    for level in range(1, 6):
        correct = certainty_levels[level]["correct"]
        total = certainty_levels[level]["total"]
        if total > 0:
            accuracy = correct / total
            # Calibration error is calculated against the level/5 (e.g., certainty 5/5 -> target accuracy 1.0)
            calibration_error = abs((level / 5) - accuracy)
            results["certainty_calibration"][level] = {
                "accuracy": accuracy,
                "sample_count": total,
                "calibration_error": calibration_error
            }

    # Add profile-level accuracy
    results["profile_accuracy"] = profile_accuracy

    return results