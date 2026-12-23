
from evaluation_dataset import DOCUMENT_ID, EVALUATION_QUESTIONS
from search_service import search_document
from qdrant_service import client


def run_evaluation():
    total_questions = len(EVALUATION_QUESTIONS)
    hits = 0
    total_keyword_matches = 0
    total_keywords = 0

    try:
        for index, test_case in enumerate(EVALUATION_QUESTIONS, start=1):
            question = test_case["question"]
            expected_page = test_case["expected_page"]
            expected_keywords = test_case["expected_keywords"]

            results = search_document(
                question=question,
                document_id=DOCUMENT_ID,
                limit=5,
            )

            retrieved_pages = [result["page"] for result in results]

            hit = expected_page in retrieved_pages

            retrieved_text = " ".join(
                result["text"].lower() for result in results
            )

            matched_keywords = [
                keyword
                for keyword in expected_keywords
                if keyword.lower() in retrieved_text
            ]

            if index in (1, 2):
                print("\nRetrieved text for inspection:")
                for result in results:
                    print(f"\nPage {result['page']}:")
                    print(result["text"])

            hits += int(hit)
            total_keyword_matches += len(matched_keywords)
            total_keywords += len(expected_keywords)

            print(f"\nQuestion {index}: {question}")
            print(f"Expected page: {expected_page}")
            print(f"Retrieved pages: {retrieved_pages}")
            print(f"Hit@5: {'PASS' if hit else 'FAIL'}")
            print(
                f"Keyword coverage: "
                f"{len(matched_keywords)}/{len(expected_keywords)}"
            )

            if not hit:
                print("Expected page was not retrieved.")

            if len(matched_keywords) != len(expected_keywords):
                missing = [
                    keyword
                    for keyword in expected_keywords
                    if keyword not in matched_keywords
                ]
                print("Missing keywords:", missing)

        hit_rate = hits / total_questions * 100
        keyword_coverage = (
            total_keyword_matches / total_keywords * 100
            if total_keywords else 0
        )

        print("\n" + "=" * 45)
        print("EVALUATION SUMMARY")
        print("=" * 45)
        print(f"Total questions: {total_questions}")
        print(f"Hit@5: {hits}/{total_questions} ({hit_rate:.2f}%)")
        print(f"Keyword coverage: {keyword_coverage:.2f}%")

    finally:
        client.close()


if __name__ == "__main__":
    run_evaluation()
