import json
import requests
import time
import os
from typing import List, Dict

API_URL = "http://localhost:8000/ask"
# Fix path for relative vs absolute
TEST_CASES_FILE = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/scripts/test_cases.json"

def run_tests():
    if not os.path.exists(TEST_CASES_FILE):
        print(f"Error: {TEST_CASES_FILE} not found.")
        return

    try:
        with open(TEST_CASES_FILE, "r", encoding="utf-8") as f:
            test_cases = json.load(f)
    except Exception as e:
        print(f"Error loading test cases: {e}")
        return

    print(f"\n--- Running {len(test_cases)} RAG Evaluation Tests ---\n")
    
    total_score = 0
    results = []

    for case in test_cases:
        query = case["query"]
        print(f"Testing Query: '{query}'...")
        
        start_time = time.time()
        try:
            response = requests.post(API_URL, json={"query": query}, timeout=30)
            elapsed = time.time() - start_time
            
            if response.status_code != 200:
                print(f"  [ERROR] API returned {response.status_code}")
                continue
                
            data = response.json()
            answer = data.get("answer", "")
            sources = data.get("sources", [])
            
            # 1. Проверка источников (Accuracy: Source)
            source_ok = case["expected_source"] in sources
            source_score = 30 if source_ok else 0
            
            # 2. Проверка ключевых слов (Accuracy: Keywords)
            found_keywords = [kw for kw in case["required_keywords"] if kw.lower() in answer.lower()]
            keyword_score = (len(found_keywords) / len(case["required_keywords"])) * 40
            
            # 3. Проверка количества шагов (Accuracy: Format/Length)
            lines = [l for l in answer.strip().split('\n') if l.strip()]
            steps_count = 0
            for l in lines:
                l_clean = l.strip()
                if l_clean and (l_clean[0].isdigit() or l_clean.startswith(('-', '*'))):
                    steps_count += 1
            
            steps_score = 30 if steps_count >= case["min_steps"] else (steps_count / case["min_steps"]) * 30
            
            case_score = source_score + keyword_score + steps_score
            total_score += case_score
            
            results.append({
                "id": case["id"],
                "query": query,
                "score": round(case_score, 1),
                "time": round(elapsed, 2),
                "source_ok": source_ok,
                "keywords_found": f"{len(found_keywords)}/{len(case['required_keywords'])}",
                "steps_found": steps_count,
            })
            
            print(f"  [DONE] Score: {round(case_score, 1)} | Time: {round(elapsed, 2)}s")
            if not source_ok:
                print(f"  [WARN] Expected source '{case['expected_source']}' not found in {sources}")
            if len(found_keywords) < len(case["required_keywords"]):
                 missing = [kw for kw in case["required_keywords"] if kw.lower() not in answer.lower()]
                 print(f"  [WARN] Missing keywords: {missing}")

        except Exception as e:
            print(f"  [CRITICAL] Request failed: {e}")

    final_accuracy = (total_score / (len(test_cases) * 100)) * 100 if test_cases else 0
    print(f"\n--- Final RAG Accuracy: {round(final_accuracy, 1)}% ---\n")
    
    # Save results to a report file
    report_path = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/scripts/eval_report_latest.json"
    try:
        with open(report_path, "w", encoding="utf-8") as f:
            json.dump({
                "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
                "accuracy": round(final_accuracy, 1),
                "results": results
            }, f, indent=2, ensure_ascii=False)
        print(f"Full report saved to {report_path}")
    except Exception as e:
        print(f"Error saving report: {e}")

if __name__ == "__main__":
    run_tests()
