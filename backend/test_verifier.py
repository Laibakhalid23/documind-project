
import json
import unittest
from unittest.mock import MagicMock

from answer_service import verify_citations


def create_mock_client(response_data):
    """Create a fake Gemini client response."""

    mock_client = MagicMock()

    mock_response = MagicMock()
    mock_response.text = json.dumps(response_data)

    mock_client.models.generate_content.return_value = mock_response

    return mock_client


class TestCitationVerifier(unittest.TestCase):

    def setUp(self):
        self.citations = [
            {
                "claim": "The project uses Python.",
                "chunk_id": "chunk-1",
                "source": "report.pdf",
                "page": 1,
                "evidence": "The project was developed using Python.",
            }
        ]

    def test_supported_citation_is_kept(self):
        mock_client = create_mock_client({
            "results": [
                {
                    "citation_index": 0,
                    "supported": True,
                }
            ]
        })

        result = verify_citations(mock_client, self.citations)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["chunk_id"], "chunk-1")

    def test_unsupported_citation_is_rejected(self):
        mock_client = create_mock_client({
            "results": [
                {
                    "citation_index": 0,
                    "supported": False,
                }
            ]
        })

        result = verify_citations(mock_client, self.citations)

        self.assertEqual(result, [])

    def test_mixed_citations_keep_only_supported(self):
        citations = [
            self.citations[0],
            {
                "claim": "The project uses Java.",
                "chunk_id": "chunk-2",
                "source": "report.pdf",
                "page": 2,
                "evidence": "The project was developed using Python.",
            },
        ]

        mock_client = create_mock_client({
            "results": [
                {
                    "citation_index": 0,
                    "supported": True,
                },
                {
                    "citation_index": 1,
                    "supported": False,
                },
            ]
        })

        result = verify_citations(mock_client, citations)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["chunk_id"], "chunk-1")

    def test_invalid_verification_response_raises_error(self):
        mock_client = create_mock_client({
            "results": []
        })

        with self.assertRaises(ValueError):
            verify_citations(mock_client, self.citations)


if __name__ == "__main__":
    unittest.main()
